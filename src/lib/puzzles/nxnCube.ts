import { FaceKey } from "@/lib/colors";

export type PuzzleType = "2x2" | "3x3" | "4x4" | "5x5" | "6x6";
export type CubeSize = 2 | 3 | 4 | 5 | 6;
export type CubeFace = "U" | "R" | "F" | "D" | "L" | "B";

export interface NxNState {
  size: CubeSize;
  U: FaceKey[];
  R: FaceKey[];
  F: FaceKey[];
  D: FaceKey[];
  L: FaceKey[];
  B: FaceKey[];
}

export const PUZZLE_META: Record<
  PuzzleType,
  {
    id: PuzzleType;
    size: CubeSize;
    label: string;
    shortLabel: string;
    wcaEvent: "222" | "333" | "444" | "555" | "666";
    methodName: string;
  }
> = {
  "2x2": {
    id: "2x2",
    size: 2,
    label: "2×2×2",
    shortLabel: "2x2",
    wcaEvent: "222",
    methodName: "Ortega",
  },
  "3x3": {
    id: "3x3",
    size: 3,
    label: "3×3×3",
    shortLabel: "3x3",
    wcaEvent: "333",
    methodName: "CFOP",
  },
  "4x4": {
    id: "4x4",
    size: 4,
    label: "4×4×4",
    shortLabel: "4x4",
    wcaEvent: "444",
    methodName: "Reduction / Yau",
  },
  "5x5": {
    id: "5x5",
    size: 5,
    label: "5×5×5",
    shortLabel: "5x5",
    wcaEvent: "555",
    methodName: "Reduction / Freeslice",
  },
  "6x6": {
    id: "6x6",
    size: 6,
    label: "6×6×6",
    shortLabel: "6x6",
    wcaEvent: "666",
    methodName: "Reduction / Freeslice",
  },
};

export const PUZZLE_LIST: PuzzleType[] = ["2x2", "3x3", "4x4", "5x5", "6x6"];

export function getSolvedNxNState(size: CubeSize): NxNState {
  const n2 = size * size;
  return {
    size,
    U: Array(n2).fill("U"),
    R: Array(n2).fill("R"),
    F: Array(n2).fill("F"),
    D: Array(n2).fill("D"),
    L: Array(n2).fill("L"),
    B: Array(n2).fill("B"),
  };
}

function rotateFaceCW(face: FaceKey[], n: number): FaceKey[] {
  const out: FaceKey[] = new Array(n * n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      out[r * n + c] = face[(n - 1 - c) * n + r];
    }
  }
  return out;
}

function rotateFaceCCW(face: FaceKey[], n: number): FaceKey[] {
  const out: FaceKey[] = new Array(n * n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      out[r * n + c] = face[c * n + (n - 1 - r)];
    }
  }
  return out;
}

function cycle4(
  s: NxNState,
  a: [CubeFace, number],
  b: [CubeFace, number],
  c: [CubeFace, number],
  d: [CubeFace, number]
) {
  const tmp = s[d[0]][d[1]];
  s[d[0]][d[1]] = s[c[0]][c[1]];
  s[c[0]][c[1]] = s[b[0]][b[1]];
  s[b[0]][b[1]] = s[a[0]][a[1]];
  s[a[0]][a[1]] = tmp;
}

/** Turn layer k (0 = U, n-1 = D) once in U-CW direction */
function turnLayerY(s: NxNState, k: number) {
  const n = s.size;
  if (k === 0) s.U = rotateFaceCW(s.U, n);
  if (k === n - 1) s.D = rotateFaceCCW(s.D, n);
  for (let c = 0; c < n; c++) {
    const idx = k * n + c;
    cycle4(s, ["F", idx], ["L", idx], ["B", idx], ["R", idx]);
  }
}

/** Turn layer k (0 = R, n-1 = L) once in R-CW direction */
function turnLayerX(s: NxNState, k: number) {
  const n = s.size;
  if (k === 0) s.R = rotateFaceCW(s.R, n);
  if (k === n - 1) s.L = rotateFaceCCW(s.L, n);
  const col = n - 1 - k;
  for (let r = 0; r < n; r++) {
    cycle4(
      s,
      ["U", r * n + col],
      ["B", (n - 1 - r) * n + k],
      ["D", r * n + col],
      ["F", r * n + col]
    );
  }
}

/** Turn layer k (0 = F, n-1 = B) once in F-CW direction */
function turnLayerZ(s: NxNState, k: number) {
  const n = s.size;
  if (k === 0) s.F = rotateFaceCW(s.F, n);
  if (k === n - 1) s.B = rotateFaceCCW(s.B, n);
  for (let i = 0; i < n; i++) {
    cycle4(
      s,
      ["U", (n - 1 - k) * n + i],
      ["R", i * n + k],
      ["D", k * n + (n - 1 - i)],
      ["L", (n - 1 - i) * n + (n - 1 - k)]
    );
  }
}

export function applyNxNAlg(state: NxNState, alg: string): NxNState {
  const s: NxNState = {
    size: state.size,
    U: [...state.U],
    R: [...state.R],
    F: [...state.F],
    D: [...state.D],
    L: [...state.L],
    B: [...state.B],
  };
  const n = s.size;
  const tokens = alg.replace(/[()[\]]/g, " ").trim().split(/\s+/).filter(Boolean);

  for (const tok of tokens) {
    // Match e.g. 3Rw', 2R2, Rw, r, R, M', x2, etc.
    const m = tok.match(/^(\d+)?([RLUDFBMESxyz])(w)?(2'|2|')?$/);
    if (!m) continue;

    const prefixNum = m[1] ? parseInt(m[1], 10) : null;
    const rawFace = m[2];
    const hasW = Boolean(m[3]) || (rawFace >= "a" && rawFace <= "z" && !"xyz".includes(rawFace));
    const face = rawFace.toUpperCase();
    const mod = m[4] ?? "";

    let times = 1;
    if (mod === "'") times = 3;
    else if (mod === "2" || mod === "2'") times = 2;

    const applyLayers = (axis: "x" | "y" | "z", layers: number[], reverse = false) => {
      const count = reverse ? (4 - times) % 4 : times;
      for (let t = 0; t < count; t++) {
        for (const k of layers) {
          if (k < 0 || k >= n) continue;
          if (axis === "y") turnLayerY(s, k);
          else if (axis === "x") turnLayerX(s, k);
          else turnLayerZ(s, k);
        }
      }
    };

    const range = (start: number, count: number) =>
      Array.from({ length: count }, (_, i) => start + i);

    if (face === "X") {
      applyLayers("x", range(0, n));
    } else if (face === "Y") {
      applyLayers("y", range(0, n));
    } else if (face === "Z") {
      applyLayers("z", range(0, n));
    } else if (face === "M") {
      if (n % 2 === 1) applyLayers("x", [Math.floor(n / 2)], true);
    } else if (face === "E") {
      if (n % 2 === 1) applyLayers("y", [Math.floor(n / 2)], true);
    } else if (face === "S") {
      if (n % 2 === 1) applyLayers("z", [Math.floor(n / 2)], false);
    } else {
      const depth = prefixNum ?? (hasW ? 2 : 1);
      const isSingleInner = Boolean(prefixNum && !hasW);

      const getLayers = (fromEnd: boolean) => {
        if (isSingleInner) {
          const idx = fromEnd ? n - depth : depth - 1;
          return [idx];
        }
        return fromEnd ? range(n - depth, depth) : range(0, depth);
      };

      switch (face) {
        case "U":
          applyLayers("y", getLayers(false), false);
          break;
        case "D":
          applyLayers("y", getLayers(true), true);
          break;
        case "R":
          applyLayers("x", getLayers(false), false);
          break;
        case "L":
          applyLayers("x", getLayers(true), true);
          break;
        case "F":
          applyLayers("z", getLayers(false), false);
          break;
        case "B":
          applyLayers("z", getLayers(true), true);
          break;
      }
    }
  }

  return s;
}

export function generateFallbackPuzzleScramble(puzzle: PuzzleType): string {
  const mods = ["", "'", "2"];
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

  if (puzzle === "2x2") {
    const faces = ["U", "R", "F"];
    const len = 10;
    const res: string[] = [];
    let last = "";
    for (let i = 0; i < len; i++) {
      let f = pick(faces);
      while (f === last) f = pick(faces);
      last = f;
      res.push(f + pick(mods));
    }
    return res.join(" ");
  }

  const movePools: Record<Exclude<PuzzleType, "2x2">, { moves: { label: string; axis: number }[]; len: number }> = {
    "3x3": {
      len: 21,
      moves: [
        { label: "U", axis: 0 }, { label: "D", axis: 0 },
        { label: "R", axis: 1 }, { label: "L", axis: 1 },
        { label: "F", axis: 2 }, { label: "B", axis: 2 },
      ],
    },
    "4x4": {
      len: 44,
      moves: [
        { label: "U", axis: 0 }, { label: "D", axis: 0 }, { label: "Uw", axis: 0 },
        { label: "R", axis: 1 }, { label: "L", axis: 1 }, { label: "Rw", axis: 1 },
        { label: "F", axis: 2 }, { label: "B", axis: 2 }, { label: "Fw", axis: 2 },
      ],
    },
    "5x5": {
      len: 60,
      moves: [
        { label: "U", axis: 0 }, { label: "D", axis: 0 }, { label: "Uw", axis: 0 }, { label: "Dw", axis: 0 },
        { label: "R", axis: 1 }, { label: "L", axis: 1 }, { label: "Rw", axis: 1 }, { label: "Lw", axis: 1 },
        { label: "F", axis: 2 }, { label: "B", axis: 2 }, { label: "Fw", axis: 2 }, { label: "Bw", axis: 2 },
      ],
    },
    "6x6": {
      len: 80,
      moves: [
        { label: "U", axis: 0 }, { label: "D", axis: 0 }, { label: "Uw", axis: 0 }, { label: "Dw", axis: 0 }, { label: "3Uw", axis: 0 },
        { label: "R", axis: 1 }, { label: "L", axis: 1 }, { label: "Rw", axis: 1 }, { label: "Lw", axis: 1 }, { label: "3Rw", axis: 1 },
        { label: "F", axis: 2 }, { label: "B", axis: 2 }, { label: "Fw", axis: 2 }, { label: "Bw", axis: 2 }, { label: "3Fw", axis: 2 },
      ],
    },
  };

  const cfg = movePools[puzzle];
  const res: string[] = [];
  let lastLabel = "";
  let lastAxis = -1;
  let sameAxisCount = 0;

  for (let i = 0; i < cfg.len; i++) {
    let m = pick(cfg.moves);
    while (
      m.label === lastLabel ||
      (m.axis === lastAxis && sameAxisCount >= 2)
    ) {
      m = pick(cfg.moves);
    }
    if (m.axis === lastAxis) sameAxisCount++;
    else sameAxisCount = 1;
    lastLabel = m.label;
    lastAxis = m.axis;
    res.push(m.label + pick(mods));
  }
  return res.join(" ");
}

export async function generateWcaPuzzleScramble(puzzle: PuzzleType): Promise<string> {
  try {
    const { randomScrambleForEvent } = await import("cubing/scramble");
    const alg = await randomScrambleForEvent(PUZZLE_META[puzzle].wcaEvent);
    return alg.toString();
  } catch {
    return generateFallbackPuzzleScramble(puzzle);
  }
}
