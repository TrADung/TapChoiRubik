import { FaceKey } from "@/lib/colors";
import { CubeState, applyAlg, getSolvedState } from "./cubeState";
import {
  CORNER_STICKERS,
  EDGE_STICKERS_F2L,
  F2LMatchResult,
  matchF2LFromState,
} from "./f2lMatcher";

export type SlotView = "FR" | "FL" | "BR" | "BL";

export interface EmptySlotsConfig {
  FL: boolean;
  BR: boolean;
  BL: boolean;
}

export interface MoveMetrics {
  htm: number;
  qtm: number;
}

export interface F2LSolveOutput {
  mode: "full" | "corner-only" | "edge-only";
  optimalAlg: string;
  optimalMetrics: MoveMetrics;
  sourceLabel: string;
  fingertrickAlgs: { label: string; alg: string; metrics: MoveMetrics; note?: string }[];
  matchedCase: F2LMatchResult | null;
}

export function countAlgMetrics(alg: string): MoveMetrics {
  const tokens = alg.replace(/[()[\]]/g, " ").trim().split(/\s+/).filter(Boolean);
  let htm = 0;
  let qtm = 0;
  for (const tok of tokens) {
    if (/^[xyz]['2]?$/.test(tok)) continue;
    htm += 1;
    qtm += tok.includes("2") ? 2 : 1;
  }
  return { htm, qtm };
}

const OPPOSITE_COLORS: Record<string, string> = {
  U: "D",
  D: "U",
  F: "B",
  B: "F",
  R: "L",
  L: "R",
};

const SLOT_TO_CANONICAL_ROT: Record<SlotView, string> = {
  FR: "",
  BR: "y",
  BL: "y2",
  FL: "y'",
};

const FACE_REMAP_FROM_FR: Record<SlotView, Record<string, string>> = {
  FR: { U: "U", D: "D", F: "F", R: "R", B: "B", L: "L" },
  FL: { U: "U", D: "D", F: "L", R: "F", B: "R", L: "B" },
  BR: { U: "U", D: "D", F: "R", R: "B", B: "L", L: "F" },
  BL: { U: "U", D: "D", F: "B", R: "L", B: "F", L: "R" },
};

export function remapAlgFromFR(alg: string, slot: SlotView): string {
  if (!alg || slot === "FR" || alg.startsWith("(")) return alg;
  const map = FACE_REMAP_FROM_FR[slot];
  return alg
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const first = tok[0];
      if (map[first]) return map[first] + tok.slice(1);
      return tok;
    })
    .join(" ");
}

/**
 * Kiểm tra tính hợp lệ vật lý của các ô đã tô (không bắt buộc tô đủ 5 ô).
 */
export function validateF2LPaint(
  state: CubeState,
  slot: SlotView = "FR"
): string | null {
  const rot = SLOT_TO_CANONICAL_ROT[slot];
  const canonical = rot ? applyAlg(state, rot) : state;

  const targetCornerSet = new Set<FaceKey>(["D", "F", "R"]);
  const targetEdgeSet = new Set<FaceKey>(["F", "R"]);

  let fullTargetCorners = 0;
  let partialTargetCorners = 0;

  // Chỉ kiểm tra các góc ở tầng U (0..3) và góc khe mục tiêu DRF (4)
  for (let c = 0; c <= 4; c++) {
    const [s0, s1, s2] = CORNER_STICKERS[c];
    const cols: FaceKey[] = [
      canonical[s0[0]][s0[1]],
      canonical[s1[0]][s1[1]],
      canonical[s2[0]][s2[1]],
    ];
    const painted = cols.filter((col) => col !== "X");
    if (painted.length === 0) continue;

    if (new Set(painted).size < painted.length) {
      return "Có viên góc bị tô trùng màu trên cùng 1 viên — mỗi mặt của viên góc phải khác màu nhau.";
    }
    for (let i = 0; i < painted.length; i++) {
      for (let j = i + 1; j < painted.length; j++) {
        if (OPPOSITE_COLORS[painted[i]] === painted[j]) {
          return "Có viên góc chứa cặp màu đối diện không hợp lệ (ví dụ Trắng–Vàng hoặc Đỏ–Cam).";
        }
      }
    }

    if (painted.every((col) => targetCornerSet.has(col))) {
      if (painted.length === 3) fullTargetCorners++;
      else partialTargetCorners++;
    }
  }

  if (fullTargetCorners > 1) {
    return "Phát hiện nhiều hơn 1 viên góc mục tiêu bị tô trùng màu. Vui lòng kiểm tra lại.";
  }

  let fullTargetEdges = 0;
  let partialTargetEdges = 0;

  // Chỉ kiểm tra 4 cạnh tầng U (0..3) và cạnh khe mục tiêu FR (4)
  for (let e = 0; e <= 4; e++) {
    const [s0, s1] = EDGE_STICKERS_F2L[e];
    const cols: FaceKey[] = [canonical[s0[0]][s0[1]], canonical[s1[0]][s1[1]]];
    const painted = cols.filter((col) => col !== "X");
    if (painted.length === 0) continue;

    if (painted.length === 2) {
      if (painted[0] === painted[1] || OPPOSITE_COLORS[painted[0]] === painted[1]) {
        return "Có viên cạnh bị tô trùng màu hoặc chứa cặp màu đối diện không hợp lệ.";
      }
    }

    if (painted.every((col) => targetEdgeSet.has(col))) {
      if (painted.length === 2) fullTargetEdges++;
      else partialTargetEdges++;
    }
  }

  if (fullTargetEdges > 1) {
    return "Phát hiện nhiều hơn 1 viên cạnh mục tiêu bị tô trùng màu. Vui lòng kiểm tra lại.";
  }

  if (
    fullTargetCorners === 0 &&
    partialTargetCorners === 0 &&
    fullTargetEdges === 0 &&
    partialTargetEdges === 0
  ) {
    return "Hãy tô ít nhất 1 ô màu của viên góc hoặc viên cạnh mục tiêu để tìm lời giải.";
  }

  return null;
}

interface ExtractedTarget {
  hasCorner: boolean;
  hasEdge: boolean;
  searchState: CubeState;
}

function extractCanonicalTarget(canonical: CubeState): ExtractedTarget {
  const base = getSolvedState();
  base.U = Array(9).fill("X");
  base.F[0] = "X"; base.F[1] = "X"; base.F[2] = "X";
  base.R[0] = "X"; base.R[1] = "X"; base.R[2] = "X";
  base.B[0] = "X"; base.B[1] = "X"; base.B[2] = "X";
  base.L[0] = "X"; base.L[1] = "X"; base.L[2] = "X";
  base.F[5] = "X"; base.F[8] = "X";
  base.R[3] = "X"; base.R[6] = "X";
  base.D[2] = "X";

  const targetCornerSet = new Set<FaceKey>(["D", "F", "R"]);
  const targetEdgeSet = new Set<FaceKey>(["F", "R"]);

  let hasCorner = false;
  // Ưu tiên viên góc tô đủ 3 ô, nếu không có thì lấy viên góc tô 1-2 ô thuộc bộ {D, F, R}
  let bestCornerIdx = -1;
  let bestCornerPainted = 0;

  for (let c = 0; c <= 4; c++) {
    const [s0, s1, s2] = CORNER_STICKERS[c];
    const cols: FaceKey[] = [
      canonical[s0[0]][s0[1]],
      canonical[s1[0]][s1[1]],
      canonical[s2[0]][s2[1]],
    ];
    const painted = cols.filter((col) => col !== "X");
    if (
      painted.length > bestCornerPainted &&
      painted.every((col) => targetCornerSet.has(col)) &&
      new Set(painted).size === painted.length
    ) {
      bestCornerPainted = painted.length;
      bestCornerIdx = c;
    }
  }

  if (bestCornerIdx !== -1) {
    hasCorner = true;
    const stickers = CORNER_STICKERS[bestCornerIdx];
    const cols: FaceKey[] = stickers.map(([f, i]) => canonical[f][i]);
    const missing = (["D", "F", "R"] as FaceKey[]).filter((k) => !cols.includes(k));
    let mIdx = 0;
    stickers.forEach(([f, i], pos) => {
      base[f][i] = cols[pos] !== "X" ? cols[pos] : missing[mIdx++];
    });
  }

  let hasEdge = false;
  let bestEdgeIdx = -1;
  let bestEdgePainted = 0;

  for (let e = 0; e <= 4; e++) {
    const [s0, s1] = EDGE_STICKERS_F2L[e];
    const cols: FaceKey[] = [canonical[s0[0]][s0[1]], canonical[s1[0]][s1[1]]];
    const painted = cols.filter((col) => col !== "X");
    if (
      painted.length > bestEdgePainted &&
      painted.every((col) => targetEdgeSet.has(col)) &&
      new Set(painted).size === painted.length
    ) {
      bestEdgePainted = painted.length;
      bestEdgeIdx = e;
    }
  }

  if (bestEdgeIdx !== -1) {
    hasEdge = true;
    const stickers = EDGE_STICKERS_F2L[bestEdgeIdx];
    const cols: FaceKey[] = stickers.map(([f, i]) => canonical[f][i]);
    const missing = (["F", "R"] as FaceKey[]).filter((k) => !cols.includes(k));
    let mIdx = 0;
    stickers.forEach(([f, i], pos) => {
      base[f][i] = cols[pos] !== "X" ? cols[pos] : missing[mIdx++];
    });
  }

  return { hasCorner, hasEdge, searchState: base };
}

function isCrossSolved(s: CubeState): boolean {
  return (
    s.D[1] === "D" && s.F[7] === "F" &&
    s.D[5] === "D" && s.R[7] === "R" &&
    s.D[7] === "D" && s.B[7] === "B" &&
    s.D[3] === "D" && s.L[7] === "L"
  );
}

function isGoalReached(
  s: CubeState,
  emptySlots: EmptySlotsConfig,
  checkCorner: boolean,
  checkEdge: boolean
): boolean {
  if (!isCrossSolved(s)) return false;

  if (checkCorner) {
    if (s.D[2] !== "D" || s.F[8] !== "F" || s.R[6] !== "R") return false;
  }
  if (checkEdge) {
    if (s.F[5] !== "F" || s.R[3] !== "R") return false;
  }

  if (!emptySlots.FL) {
    if (
      s.D[0] !== "D" || s.F[6] !== "F" || s.L[8] !== "L" ||
      s.F[3] !== "F" || s.L[5] !== "L"
    ) {
      return false;
    }
  }
  if (!emptySlots.BR) {
    if (
      s.D[8] !== "D" || s.B[6] !== "B" || s.R[8] !== "R" ||
      s.B[3] !== "B" || s.R[5] !== "R"
    ) {
      return false;
    }
  }
  if (!emptySlots.BL) {
    if (
      s.D[6] !== "D" || s.L[6] !== "L" || s.B[8] !== "B" ||
      s.B[5] !== "B" || s.L[3] !== "L"
    ) {
      return false;
    }
  }

  return true;
}

interface SearchMove {
  label: string;
  face: number;
}

const BASE_MOVES: SearchMove[] = [
  { label: "U", face: 0 }, { label: "U'", face: 0 }, { label: "U2", face: 0 },
  { label: "R", face: 2 }, { label: "R'", face: 2 }, { label: "R2", face: 2 },
  { label: "F", face: 4 }, { label: "F'", face: 4 }, { label: "F2", face: 4 },
  { label: "L", face: 3 }, { label: "L'", face: 3 }, { label: "L2", face: 3 },
  { label: "B", face: 5 }, { label: "B'", face: 5 }, { label: "B2", face: 5 },
];

const KEYHOLE_D_MOVES: SearchMove[] = [
  { label: "D", face: 1 }, { label: "D'", face: 1 }, { label: "D2", face: 1 },
];

function idaStarF2L(
  initial: CubeState,
  emptySlots: EmptySlotsConfig,
  checkCorner: boolean,
  checkEdge: boolean,
  maxDepth = 8,
  timeBudgetMs = 240
): string | null {
  if (isGoalReached(initial, emptySlots, checkCorner, checkEdge)) return "";

  const hasKeyhole = emptySlots.FL || emptySlots.BR || emptySlots.BL;
  const moves = hasKeyhole ? [...BASE_MOVES, ...KEYHOLE_D_MOVES] : BASE_MOVES;
  const startTime = performance.now();
  let timedOut = false;
  const path: string[] = [];

  const dfs = (state: CubeState, g: number, bound: number, lastFace: number): number => {
    if (timedOut) return Infinity;
    if (performance.now() - startTime > timeBudgetMs) {
      timedOut = true;
      return Infinity;
    }

    const h = isGoalReached(state, emptySlots, checkCorner, checkEdge) ? 0 : 1;
    const f = g + h;
    if (f > bound) return f;
    if (h === 0) return -1;

    let minNext = Infinity;
    for (const mv of moves) {
      if (mv.face === lastFace) continue;
      if ((mv.face ^ 1) === lastFace && mv.face < lastFace) continue;

      const nextState = applyAlg(state, mv.label);
      path.push(mv.label);
      const res = dfs(nextState, g + 1, bound, mv.face);
      if (res === -1) return -1;
      path.pop();
      if (res < minNext) minNext = res;
    }
    return minNext;
  };

  let bound = 1;
  while (bound <= maxDepth && !timedOut) {
    const res = dfs(initial, 0, bound, -1);
    if (res === -1) return path.join(" ");
    if (!Number.isFinite(res)) break;
    bound = res;
  }
  return null;
}

export function solveF2LOptimal(
  state: CubeState,
  emptySlots: EmptySlotsConfig,
  slot: SlotView = "FR"
): F2LSolveOutput | null {
  const rot = SLOT_TO_CANONICAL_ROT[slot];
  const canonical = rot ? applyAlg(state, rot) : state;

  const { hasCorner, hasEdge, searchState } = extractCanonicalTarget(canonical);
  if (!hasCorner && !hasEdge) return null;

  const mode: F2LSolveOutput["mode"] =
    hasCorner && hasEdge ? "full" : hasCorner ? "corner-only" : "edge-only";

  // Map emptySlots sang canonical FR
  const canonicalEmpty: EmptySlotsConfig =
    slot === "FR"
      ? emptySlots
      : { FL: true, BR: true, BL: true }; // Khi giải slot khác FR, cho phép bảo toàn Cross + slot đích

  const hasEmptySlot = emptySlots.FL || emptySlots.BR || emptySlots.BL;
  const matched =
    mode === "full" ? matchF2LFromState(canonical, "D", hasEmptySlot) : null;

  const idaSol = idaStarF2L(
    searchState,
    slot === "FR" ? canonicalEmpty : { FL: false, BR: false, BL: false },
    hasCorner,
    hasEdge,
    mode === "full" ? (hasEmptySlot ? 7 : 8) : 9,
    240
  );

  const candidates: { label: string; alg: string; metrics: MoveMetrics; note?: string }[] = [];

  if (idaSol !== null) {
    const mappedAlg = idaSol ? remapAlgFromFR(idaSol, slot) : "(Đã giải sẵn)";
    const label =
      mode === "corner-only"
        ? "Chèn riêng viên góc (Corner Insert)"
        : mode === "edge-only"
          ? "Chèn riêng viên cạnh (Edge Insert)"
          : hasEmptySlot
            ? "Tối ưu IDA* (Keyhole)"
            : "Tối ưu IDA*";
    candidates.push({
      label,
      alg: mappedAlg,
      metrics: countAlgMetrics(idaSol),
      note:
        mode === "corner-only"
          ? "Tự động tìm đường ngắn nhất đưa viên góc vào khe mà không phá Cross."
          : mode === "edge-only"
            ? "Tự động tìm đường ngắn nhất đưa viên cạnh vào khe mà không phá Cross."
            : hasEmptySlot
              ? "Tận dụng khe trống (Keyhole) để giảm số bước xoay."
              : "Lời giải ngắn nhất tìm được bằng thuật toán IDA*.",
    });
  }

  if (matched) {
    if (matched.emptySlotAlg) {
      const alg = remapAlgFromFR(matched.emptySlotAlg, slot);
      candidates.push({
        label: "Keyhole chuẩn CFOP",
        alg,
        metrics: countAlgMetrics(alg),
        note: "Công thức tận dụng khe trống thuận tay.",
      });
    }
    if (matched.rotationlessAlg) {
      const alg = remapAlgFromFR(matched.rotationlessAlg, slot);
      candidates.push({
        label: "Pro / Không xoay khối (Fingertrick)",
        alg,
        metrics: countAlgMetrics(alg),
        note: matched.rotationlessReason,
      });
    }
    if (matched.basicAlg && matched.basicAlg !== matched.rotationlessAlg) {
      const alg = remapAlgFromFR(matched.basicAlg, slot);
      candidates.push({
        label: "Chuẩn cơ bản",
        alg,
        metrics: countAlgMetrics(alg),
        note: `${matched.matchedCase.code} — ${matched.matchedCase.name}`,
      });
    }
  }

  if (candidates.length === 0) return null;

  const unique: typeof candidates = [];
  const seen = new Set<string>();
  for (const c of candidates) {
    const key = c.alg.trim();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(c);
    }
  }

  unique.sort((a, b) => a.metrics.htm - b.metrics.htm || a.metrics.qtm - b.metrics.qtm);

  const best = unique[0];
  const fingertrickAlgs = unique.slice(1, 3);

  return {
    mode,
    optimalAlg: best.alg,
    optimalMetrics: best.metrics,
    sourceLabel: best.label,
    fingertrickAlgs,
    matchedCase: matched,
  };
}
