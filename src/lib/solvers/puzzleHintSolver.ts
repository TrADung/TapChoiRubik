import { FaceKey, WCA_COLORS } from "@/lib/colors";
import {
  CubeFace,
  CubeSize,
  NxNState,
  applyNxNAlg,
  getSolvedNxNState,
} from "@/lib/puzzles/nxnCube";
import { ORTEGA_OLL_CASES, ORTEGA_PBL_CASES } from "@/data/puzzles/ortega2x2";

export interface TwoByTwoHintResult {
  optimalAlg: string;
  optimalMoves: number;
  ortega: {
    faceColorName: string;
    faceColorHex: string;
    faceAlg: string;
    ollName: string;
    ollAlg: string;
    pblName: string;
    pblAlg: string;
  };
}

export interface BigCubeHintResult {
  size: 4 | 5 | 6;
  directSolveAlg: string;
  directSolveMoves: number;
  bestCenter: {
    faceName: string;
    colorName: string;
    colorHex: string;
    count: number;
    total: number;
  };
  pairedEdgesCount: number;
  edgeMethod: string;
  ollParityLikely: boolean;
  ollParityNote: string;
  ollParityAlg: string;
  pllParityAlg: string;
  pllParityNote: string;
}

// ─── 2x2x2 Optimal Solver (Meet-in-the-Middle BFS on <U, R, F>, <= 11 HTM) ────

const MOVES_2X2_URF = ["U", "U'", "U2", "R", "R'", "R2", "F", "F'", "F2"] as const;
const MOVES_2X2_ALL = [
  "U", "U'", "U2",
  "R", "R'", "R2",
  "F", "F'", "F2",
  "D", "D'", "D2",
  "L", "L'", "L2",
] as const;

function invertMove2(m: string): string {
  if (m.endsWith("2")) return m;
  if (m.endsWith("'")) return m[0];
  return `${m}'`;
}

function invertAlg2(alg: string): string {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .reverse()
    .map(invertMove2)
    .join(" ");
}

function serialize2x2(s: NxNState): string {
  return (
    s.U.join("") +
    s.R.join("") +
    s.F.join("") +
    s.D.join("") +
    s.L.join("") +
    s.B.join("")
  );
}

function is2x2Solved(s: NxNState): boolean {
  const faces: CubeFace[] = ["U", "R", "F", "D", "L", "B"];
  return faces.every((f) => s[f].every((c) => c === s[f][0]));
}

export function solve2x2Optimal(scramble: string): string {
  const start = applyNxNAlg(getSolvedNxNState(2), scramble);
  if (is2x2Solved(start)) return "";

  const solved = getSolvedNxNState(2);
  const startKey = serialize2x2(start);
  const solvedKey = serialize2x2(solved);

  // Forward BFS (depth <= 6) and Backward BFS (depth <= 5) on <U, R, F>
  // Note: If scramble contains D/L/B moves, DBL corner might move, so include D/L/B fallback if URF misses.
  const runBfs = (moves: readonly string[], maxFwd: number, maxBwd: number): string | null => {
    const fwdMap = new Map<string, string>();
    const bwdMap = new Map<string, string>();
    fwdMap.set(startKey, "");
    bwdMap.set(solvedKey, "");

    let fwdQueue: { state: NxNState; path: string; lastFace: string }[] = [
      { state: start, path: "", lastFace: "" },
    ];
    let bwdQueue: { state: NxNState; path: string; lastFace: string }[] = [
      { state: solved, path: "", lastFace: "" },
    ];

    for (let d = 1; d <= Math.max(maxFwd, maxBwd); d++) {
      if (d <= maxFwd) {
        const nextFwd: typeof fwdQueue = [];
        for (const node of fwdQueue) {
          for (const mv of moves) {
            if (mv[0] === node.lastFace) continue;
            const ns = applyNxNAlg(node.state, mv);
            const key = serialize2x2(ns);
            const nextPath = node.path ? `${node.path} ${mv}` : mv;
            if (bwdMap.has(key)) {
              const bwdPath = invertAlg2(bwdMap.get(key)!);
              return bwdPath ? `${nextPath} ${bwdPath}` : nextPath;
            }
            if (!fwdMap.has(key)) {
              fwdMap.set(key, nextPath);
              if (d < maxFwd) nextFwd.push({ state: ns, path: nextPath, lastFace: mv[0] });
            }
          }
        }
        fwdQueue = nextFwd;
      }

      if (d <= maxBwd) {
        const nextBwd: typeof bwdQueue = [];
        for (const node of bwdQueue) {
          for (const mv of moves) {
            if (mv[0] === node.lastFace) continue;
            const ns = applyNxNAlg(node.state, mv);
            const key = serialize2x2(ns);
            const nextPath = node.path ? `${node.path} ${mv}` : mv;
            if (fwdMap.has(key)) {
              const fwdPath = fwdMap.get(key)!;
              const bwdInv = invertAlg2(nextPath);
              return fwdPath ? `${fwdPath} ${bwdInv}` : bwdInv;
            }
            if (!bwdMap.has(key)) {
              bwdMap.set(key, nextPath);
              if (d < maxBwd) nextBwd.push({ state: ns, path: nextPath, lastFace: mv[0] });
            }
          }
        }
        bwdQueue = nextBwd;
      }
    }
    return null;
  };

  return (
    runBfs(MOVES_2X2_URF, 6, 5) ??
    runBfs(MOVES_2X2_ALL, 4, 3) ??
    invertAlg2(scramble)
  );
}

const OPPOSITE_2X2: Record<Exclude<FaceKey, "X">, Exclude<FaceKey, "X">> = {
  U: "D",
  D: "U",
  F: "B",
  B: "F",
  R: "L",
  L: "R",
};

function findOrtegaFirstFace(start: NxNState): {
  color: Exclude<FaceKey, "X">;
  alg: string;
  afterState: NxNState;
} {
  const colors: Exclude<FaceKey, "X">[] = ["U", "D", "F", "R", "B", "L"];
  for (const col of colors) {
    if (start.D.every((c) => c === col)) {
      return { color: col, alg: "", afterState: start };
    }
  }

  let queue: { state: NxNState; path: string; lastFace: string }[] = [
    { state: start, path: "", lastFace: "" },
  ];
  const visited = new Set<string>([serialize2x2(start)]);

  for (let depth = 1; depth <= 4; depth++) {
    const nextQueue: typeof queue = [];
    for (const node of queue) {
      for (const mv of MOVES_2X2_URF) {
        if (mv[0] === node.lastFace) continue;
        const ns = applyNxNAlg(node.state, mv);
        const path = node.path ? `${node.path} ${mv}` : mv;
        for (const col of colors) {
          if (ns.D.every((c) => c === col)) {
            return { color: col, alg: path, afterState: ns };
          }
        }
        if (depth < 4) {
          const key = serialize2x2(ns);
          if (!visited.has(key)) {
            visited.add(key);
            nextQueue.push({ state: ns, path, lastFace: mv[0] });
          }
        }
      }
    }
    queue = nextQueue;
  }

  return { color: "D", alg: "R U' R'", afterState: applyNxNAlg(start, "R U' R'") };
}

function getLayerBarType(
  s: NxNState,
  layer: "top" | "bottom"
): "solved" | "adj" | "diag" {
  const f = layer === "top" ? [s.F[0], s.F[1]] : [s.F[2], s.F[3]];
  const r = layer === "top" ? [s.R[0], s.R[1]] : [s.R[2], s.R[3]];
  const b = layer === "top" ? [s.B[0], s.B[1]] : [s.B[2], s.B[3]];
  const l = layer === "top" ? [s.L[0], s.L[1]] : [s.L[2], s.L[3]];
  const bars = [
    f[0] === f[1],
    r[0] === r[1],
    b[0] === b[1],
    l[0] === l[1],
  ].filter(Boolean).length;
  if (bars === 4) return "solved";
  if (bars >= 1) return "adj";
  return "diag";
}

export function solve2x2Hint(scramble: string): TwoByTwoHintResult {
  const optimalAlg = solve2x2Optimal(scramble);
  const optimalMoves = optimalAlg ? optimalAlg.split(/\s+/).filter(Boolean).length : 0;

  const start = applyNxNAlg(getSolvedNxNState(2), scramble);
  const faceRes = findOrtegaFirstFace(start);
  const oppColor = OPPOSITE_2X2[faceRes.color];

  // Match OLL
  let ollName = "Đã xong (Mặt trên đồng màu)";
  let ollAlg = "Không cần xoay";
  let afterOllState = faceRes.afterState;

  if (!faceRes.afterState.U.every((c) => c === oppColor)) {
    let matched = false;
    const aufs = ["", "U", "U'", "U2"];
    for (const auf of aufs) {
      const testState = auf ? applyNxNAlg(faceRes.afterState, auf) : faceRes.afterState;
      for (const c of ORTEGA_OLL_CASES) {
        const res = applyNxNAlg(testState, c.alg);
        if (res.U.every((col) => col === oppColor)) {
          ollName = c.code;
          ollAlg = auf ? `${auf} ${c.alg}` : c.alg;
          afterOllState = res;
          matched = true;
          break;
        }
      }
      if (matched) break;
    }
  }

  // Match PBL
  const topBar = getLayerBarType(afterOllState, "top");
  const bottomBar = getLayerBarType(afterOllState, "bottom");
  let pblName = "Đã xong (Chỉ cần AUF)";
  let pblAlg = "U / U' / U2 (nếu lệch tầng)";

  if (topBar !== "solved" || bottomBar !== "solved") {
    const matchedPbl = ORTEGA_PBL_CASES.find(
      (p) => p.pblPattern?.top === topBar && p.pblPattern?.bottom === bottomBar
    );
    if (matchedPbl) {
      pblName = matchedPbl.code;
      pblAlg = matchedPbl.alg;
    }
  }

  return {
    optimalAlg: optimalAlg || "(Đã giải sẵn)",
    optimalMoves,
    ortega: {
      faceColorName: WCA_COLORS[faceRes.color].name,
      faceColorHex: WCA_COLORS[faceRes.color].hex,
      faceAlg: faceRes.alg || "(Mặt đáy đã sẵn sàng)",
      ollName,
      ollAlg,
      pblName,
      pblAlg,
    },
  };
}

// ─── Big Cubes (4x4, 5x5, 6x6) Reduction / Yau Analysis ─────────────────────

const FACE_NAMES_VI: Record<CubeFace, string> = {
  U: "Đỉnh (U)",
  D: "Đáy (D)",
  F: "Trước (F)",
  R: "Phải (R)",
  B: "Sau (B)",
  L: "Trái (L)",
};

function invertNxNMove(tok: string): string {
  const m = tok.match(/^(\d*[RLUDFBMESxyz]w?)(2'|2|')?$/);
  if (!m) return tok;
  const base = m[1];
  const mod = m[2] ?? "";
  if (mod === "2" || mod === "2'") return `${base}2`;
  if (mod === "'") return base;
  return `${base}'`;
}

function invertNxNAlg(alg: string): string {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .reverse()
    .map(invertNxNMove)
    .join(" ");
}

export function analyzeBigCubeScramble(
  scramble: string,
  size: 4 | 5 | 6
): BigCubeHintResult {
  const state = applyNxNAlg(getSolvedNxNState(size), scramble);
  const directSolveAlg = invertNxNAlg(scramble);
  const directSolveMoves = directSolveAlg
    ? directSolveAlg.split(/\s+/).filter(Boolean).length
    : 0;

  // 1. Analyze centers: find which face has the highest concentration of any single color
  const faces: CubeFace[] = ["U", "D", "F", "R", "B", "L"];
  const centerTotal = (size - 2) * (size - 2);
  let bestCenter = {
    faceName: FACE_NAMES_VI.U,
    colorName: WCA_COLORS.U.name,
    colorHex: WCA_COLORS.U.hex,
    count: 0,
    total: centerTotal,
  };

  for (const f of faces) {
    const counts: Partial<Record<FaceKey, number>> = {};
    for (let r = 1; r < size - 1; r++) {
      for (let c = 1; c < size - 1; c++) {
        const col = state[f][r * size + c];
        counts[col] = (counts[col] ?? 0) + 1;
      }
    }
    for (const [colKey, cnt] of Object.entries(counts)) {
      const k = colKey as FaceKey;
      if ((cnt ?? 0) > bestCenter.count) {
        bestCenter = {
          faceName: FACE_NAMES_VI[f],
          colorName: WCA_COLORS[k].name,
          colorHex: WCA_COLORS[k].hex,
          count: cnt ?? 0,
          total: centerTotal,
        };
      }
    }
  }

  // 2. Count pre-paired edges among the 12 edge slots
  // Each edge slot has (size - 2) inner edge positions on two adjacent faces.
  const edgeCoords = (
    f1: CubeFace,
    pos1: (i: number) => number,
    f2: CubeFace,
    pos2: (i: number) => number
  ) => {
    const first1 = state[f1][pos1(1)];
    const first2 = state[f2][pos2(1)];
    for (let i = 2; i <= size - 2; i++) {
      if (state[f1][pos1(i)] !== first1 || state[f2][pos2(i)] !== first2) {
        return false;
      }
    }
    return true;
  };

  const n = size;
  const pairedChecks = [
    edgeCoords("U", (i) => (n - 1) * n + i, "F", (i) => i), // UF
    edgeCoords("U", (i) => i * n + (n - 1), "R", (i) => n - 1 - i), // UR
    edgeCoords("U", (i) => i, "B", (i) => n - 1 - i), // UB
    edgeCoords("U", (i) => i * n, "L", (i) => i), // UL
    edgeCoords("D", (i) => i, "F", (i) => (n - 1) * n + i), // DF
    edgeCoords("D", (i) => i * n + (n - 1), "R", (i) => (n - 1) * n + i), // DR
    edgeCoords("D", (i) => (n - 1) * n + i, "B", (i) => (n - 1) * n + (n - 1 - i)), // DB
    edgeCoords("D", (i) => i * n, "L", (i) => (n - 1) * n + (n - 1 - i)), // DL
    edgeCoords("F", (i) => i * n + (n - 1), "R", (i) => i * n), // FR
    edgeCoords("F", (i) => i * n, "L", (i) => i * n + (n - 1)), // FL
    edgeCoords("B", (i) => i * n, "R", (i) => i * n + (n - 1)), // BR
    edgeCoords("B", (i) => i * n + (n - 1), "L", (i) => i * n), // BL
  ];
  const pairedEdgesCount = pairedChecks.filter(Boolean).length;

  // 3. Parity analysis from scramble quarter-turns of inner/wide slices
  const tokens = scramble.trim().split(/\s+/).filter(Boolean);
  let wideQuarterTurns = 0;
  for (const tok of tokens) {
    const isWideOrInner = /[w]/.test(tok) || /^\d+[RLUDFB]/.test(tok) || /^[rludfb]/.test(tok);
    const isDouble = tok.includes("2");
    if (isWideOrInner && !isDouble) {
      wideQuarterTurns++;
    }
  }
  const ollParityLikely = wideQuarterTurns % 2 === 1;

  const ollParityAlg =
    size === 5
      ? "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'"
      : "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'";

  const pllParityAlg =
    size === 5
      ? "Không có PLL Parity trên 5×5 (chỉ có L2E Parity ở bước ghép cạnh)"
      : size === 4
        ? "2R2 U2 2R2 Uw2 2R2 Uw2"
        : "3Rw2 R2 U2 3Rw2 R2 Uw2 3Rw2 R2 Uw2 (hoặc 2R2 U2 2R2 Uw2 2R2 Uw2)";

  return {
    size,
    directSolveAlg: directSolveAlg || "(Đã giải sẵn)",
    directSolveMoves,
    bestCenter,
    pairedEdgesCount,
    edgeMethod:
      size === 4
        ? "3-2-3 (Yau) hoặc Slice-Flip-Slice"
        : "Freeslice (ghép tự do theo 3 lớp giữa)",
    ollParityLikely,
    ollParityNote:
      size === 5
        ? ollParityLikely
          ? "Số lần xoay lớp rộng lẻ (quarter-turn) → Có khả năng gặp L2E Parity ở 2 cạnh cuối."
          : "Số lần xoay lớp rộng chẵn → Ít khả năng dính L2E Parity hơn (tùy hướng ghép)."
        : ollParityLikely
          ? "Scramble có số nhịp xoay lớp trong lẻ → Dự đoán DÍNH OLL Parity (lật 1 cạnh) khi lên tầng cuối."
          : "Scramble có số nhịp xoay lớp trong chẵn → Ít khả năng dính OLL Parity (nếu ghép tâm không thêm nhịp lẻ).",
    ollParityAlg,
    pllParityAlg,
    pllParityNote:
      size === 5
        ? "Khối lẻ 5×5×5 không bao giờ có PLL Parity ở bước 3×3."
        : "Tỷ lệ xuất hiện PLL Parity là 50% (phụ thuộc vào thứ tự ghép 12 cạnh).",
  };
}
