import Cube from "cubejs";
import {
  CubeState,
  applyAlg,
  getSolvedState,
  toFaceletString,
} from "./cubeState";

let solverInitialized = false;

export function ensureKociembaInit() {
  if (!solverInitialized) {
    Cube.initSolver();
    solverInitialized = true;
  }
}

function isStateSolved(state: CubeState): boolean {
  return (["U", "R", "F", "D", "L", "B"] as const).every((face) =>
    state[face].every((cell) => cell === state[face][4])
  );
}

// ─── Kiểm tra tính hợp lệ của 54 ô màu ──────────────────────────────────────

const CORNER_FACELETS: [number, number, number][] = [
  [8, 9, 20],   // URF
  [6, 18, 38],  // UFL
  [0, 36, 47],  // ULB
  [2, 45, 11],  // UBR
  [29, 26, 15], // DFR
  [27, 44, 24], // DLF
  [33, 53, 42], // DBL
  [35, 17, 51], // DRB
];

const CORNER_NAMES = [
  "URF", "UFL", "ULB", "UBR",
  "DFR", "DLF", "DBL", "DRB",
];

const EDGE_FACELETS: [number, number][] = [
  [5, 10],  // UR
  [7, 19],  // UF
  [3, 37],  // UL
  [1, 46],  // UB
  [32, 16], // DR
  [28, 25], // DF
  [30, 43], // DL
  [34, 52], // DB
  [23, 12], // FR
  [21, 41], // FL
  [50, 39], // BL
  [48, 14], // BR
];

const EDGE_NAMES = [
  "UR", "UF", "UL", "UB",
  "DR", "DF", "DL", "DB",
  "FR", "FL", "BL", "BR",
];

export function validateFacelets(facelets: string): string | null {
  if (facelets.length !== 54) {
    return "Chưa đủ 54 ô màu.";
  }

  const cornerPerm: number[] = [];
  let twistSum = 0;

  for (let i = 0; i < 8; i++) {
    const [i0, i1, i2] = CORNER_FACELETS[i];
    const c0 = facelets[i0];
    const c1 = facelets[i1];
    const c2 = facelets[i2];

    let ori = -1;
    if (c0 === "U" || c0 === "D") ori = 0;
    else if (c1 === "U" || c1 === "D") ori = 1;
    else if (c2 === "U" || c2 === "D") ori = 2;

    if (ori === -1) {
      return `Viên góc ${CORNER_NAMES[i]} thiếu màu Trắng/Vàng.`;
    }

    const sorted = [c0, c1, c2].sort().join("");
    const matchIdx = CORNER_NAMES.findIndex(
      (name) => name.split("").sort().join("") === sorted
    );
    if (matchIdx === -1) {
      return `Viên góc ${CORNER_NAMES[i]} có cặp màu không tồn tại (${c0}-${c1}-${c2}).`;
    }

    cornerPerm.push(matchIdx);
    twistSum += ori;
  }

  if (new Set(cornerPerm).size !== 8) {
    return "Bị trùng viên góc — hãy kiểm tra lại màu Đỏ/Cam hoặc Trắng/Vàng.";
  }
  if (twistSum % 3 !== 0) {
    return "Có 1 viên góc bị xoắn sai hướng — hãy kiểm tra lại 8 ô góc.";
  }

  const edgePerm: number[] = [];
  let flipSum = 0;

  for (let i = 0; i < 12; i++) {
    const [i0, i1] = EDGE_FACELETS[i];
    const e0 = facelets[i0];
    const e1 = facelets[i1];

    const sorted = [e0, e1].sort().join("");
    const matchIdx = EDGE_NAMES.findIndex(
      (name) => name.split("").sort().join("") === sorted
    );
    if (matchIdx === -1) {
      return `Viên cạnh ${EDGE_NAMES[i]} có cặp màu không hợp lệ (${e0}-${e1}).`;
    }

    const ref = EDGE_NAMES[matchIdx];
    const ori = e0 === ref[0] ? 0 : 1;

    edgePerm.push(matchIdx);
    flipSum += ori;
  }

  if (new Set(edgePerm).size !== 12) {
    return "Bị trùng viên cạnh — hãy kiểm tra lại các ô màu vừa quét.";
  }
  if (flipSum % 2 !== 0) {
    return "Có 1 viên cạnh bị lật ngược màu — hãy kiểm tra lại các ô cạnh.";
  }

  let cornerInv = 0;
  for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
      if (cornerPerm[i] > cornerPerm[j]) cornerInv++;
    }
  }

  let edgeInv = 0;
  for (let i = 0; i < 12; i++) {
    for (let j = i + 1; j < 12; j++) {
      if (edgePerm[i] > edgePerm[j]) edgeInv++;
    }
  }

  if (cornerInv % 2 !== edgeInv % 2) {
    return "Bị hoán đổi 2 viên (Parity lỗi) — hãy đối chiếu lại 6 mặt đã quét.";
  }

  return null;
}

function rotateFaceArrayCW(arr: string[]): string[] {
  return [
    arr[6], arr[3], arr[0],
    arr[7], arr[4], arr[1],
    arr[8], arr[5], arr[2],
  ];
}

// ─── Web Worker chạy ngầm chống đơ trang ────────────────────────────────────

let workerInstance: Worker | null = null;
let reqCounter = 0;
const pendingMap = new Map<
  number,
  { resolve: (sol: string) => void; reject: (err: Error) => void }
>();

function solveInWorker(facelets: string): Promise<string> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    ensureKociembaInit();
    const cube = Cube.fromString(facelets);
    return Promise.resolve(cube.isSolved() ? "" : cube.solve(24).trim());
  }

  if (!workerInstance) {
    workerInstance = new Worker(
      new URL("./kociemba.worker.ts", import.meta.url)
    );
    workerInstance.onmessage = (
      e: MessageEvent<{ id: number; solution?: string; error?: string }>
    ) => {
      const { id, solution, error } = e.data;
      const handlers = pendingMap.get(id);
      if (!handlers) return;
      pendingMap.delete(id);
      if (error) handlers.reject(new Error(error));
      else handlers.resolve(solution ?? "");
    };
    workerInstance.onerror = () => {
      workerInstance = null;
    };
  }

  const id = ++reqCounter;
  return new Promise<string>((resolve, reject) => {
    pendingMap.set(id, { resolve, reject });
    workerInstance!.postMessage({ id, facelets });
  });
}

export interface CameraSolveResult {
  solution: string;
  correctedFacelets: string;
}

export async function solveFromCameraFaces(faces: {
  U: string[];
  R: string[];
  F: string[];
  D: string[];
  L: string[];
  B: string[];
}): Promise<CameraSolveResult> {
  const uVariants: string[][] = [faces.U];
  for (let i = 1; i < 4; i++) uVariants.push(rotateFaceArrayCW(uVariants[i - 1]));

  const dVariants: string[][] = [faces.D];
  for (let i = 1; i < 4; i++) dVariants.push(rotateFaceArrayCW(dVariants[i - 1]));

  let firstError = "Không thể giải trạng thái khối này.";

  for (let uRot = 0; uRot < 4; uRot++) {
    for (let dRot = 0; dRot < 4; dRot++) {
      const candidate = [
        ...uVariants[uRot],
        ...faces.R,
        ...faces.F,
        ...dVariants[dRot],
        ...faces.L,
        ...faces.B,
      ].join("");

      const err = validateFacelets(candidate);
      if (err) {
        if (uRot === 0 && dRot === 0) firstError = err;
        continue;
      }

      const sol = await solveInWorker(candidate);
      return {
        solution: sol,
        correctedFacelets: candidate,
      };
    }
  }

  throw new Error(firstError);
}

export function solveKociemba(facelets: string): string {
  const err = validateFacelets(facelets);
  if (err) throw new Error(err);

  ensureKociembaInit();
  const cube = Cube.fromString(facelets);
  if (cube.isSolved()) return "";
  return cube.solve(24).trim();
}

export function solveFromScramble(scramble: string): string {
  const cleanScramble = scramble.trim().replace(/\s+/g, " ");
  if (!cleanScramble) return "";

  ensureKociembaInit();

  const scrambledState = applyAlg(getSolvedState(), cleanScramble);
  if (isStateSolved(scrambledState)) return "";

  const facelets = toFaceletString(scrambledState);
  const cube = Cube.fromString(facelets);
  const solution = cube.solve(24).trim();

  const checkState = applyAlg(scrambledState, solution);
  if (!isStateSolved(checkState)) {
    throw new Error("Lời giải không khớp trạng thái khối.");
  }

  return solution;
}