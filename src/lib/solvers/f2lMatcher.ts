import { CubeFace, CubeState, applyAlg, getSolvedState, invertAlg } from "./cubeState";
import { F2L_CASES } from "@/data/cfop/f2l";
import { CfopCase } from "@/data/cfop/types";
import { FaceKey } from "@/lib/colors";

// 8 corner positions (each has 3 stickers: U/D face, and two side faces in CW order)
export const CORNER_STICKERS: [[CubeFace, number], [CubeFace, number], [CubeFace, number]][] = [
  [["U", 8], ["F", 2], ["R", 0]], // 0: UFR
  [["U", 2], ["R", 2], ["B", 0]], // 1: URB
  [["U", 0], ["B", 2], ["L", 0]], // 2: UBL
  [["U", 6], ["L", 2], ["F", 0]], // 3: ULF
  [["D", 2], ["R", 6], ["F", 8]], // 4: DRF (FR slot)
  [["D", 8], ["B", 6], ["R", 8]], // 5: DBR
  [["D", 6], ["L", 6], ["B", 8]], // 6: DLB
  [["D", 0], ["F", 6], ["L", 8]], // 7: DFL
];

export const EDGE_STICKERS_F2L: [[CubeFace, number], [CubeFace, number]][] = [
  [["U", 7], ["F", 1]], // 0: UF
  [["U", 5], ["R", 1]], // 1: UR
  [["U", 1], ["B", 1]], // 2: UB
  [["U", 3], ["L", 1]], // 3: UL
  [["F", 5], ["R", 3]], // 4: FR (FR slot)
  [["B", 3], ["R", 5]], // 5: BR
  [["B", 5], ["L", 3]], // 6: BL
  [["F", 3], ["L", 5]], // 7: FL
];

function getFRSignature(state: CubeState, bottomColor: FaceKey = "D"): string | null {
  // Target FR corner has colors: bottomColor (D), F, R
  const targetCornerSet = new Set<FaceKey>([bottomColor, "F", "R"]);
  let cornerSig = "";
  for (let c = 0; c < CORNER_STICKERS.length; c++) {
    const [s0, s1, s2] = CORNER_STICKERS[c];
    const colors: FaceKey[] = [
      state[s0[0]][s0[1]],
      state[s1[0]][s1[1]],
      state[s2[0]][s2[1]],
    ];
    if (
      colors.every((col) => targetCornerSet.has(col)) &&
      new Set(colors).size === 3
    ) {
      const ori = colors.indexOf(bottomColor);
      cornerSig = `C${c}:${ori}`;
      break;
    }
  }

  // Target FR edge has colors: F, R
  const targetEdgeSet = new Set<FaceKey>(["F", "R"]);
  let edgeSig = "";
  for (let e = 0; e < EDGE_STICKERS_F2L.length; e++) {
    const [s0, s1] = EDGE_STICKERS_F2L[e];
    const colors: FaceKey[] = [state[s0[0]][s0[1]], state[s1[0]][s1[1]]];
    if (
      colors.every((col) => targetEdgeSet.has(col)) &&
      new Set(colors).size === 2
    ) {
      const ori = colors.indexOf("F");
      edgeSig = `E${e}:${ori}`;
      break;
    }
  }

  if (!cornerSig || !edgeSig) return null;
  return `${cornerSig}|${edgeSig}`;
}

let f2lLookup: Map<string, CfopCase> | null = null;

function buildF2LLookup() {
  if (f2lLookup) return;
  f2lLookup = new Map();
  for (const c of F2L_CASES) {
    const setup = invertAlg(c.alg);
    const state = applyAlg(getSolvedState(), setup);
    const sig = getFRSignature(state, "D");
    if (sig && !f2lLookup.has(sig)) {
      f2lLookup.set(sig, c);
    }
  }
}

export interface F2LMatchResult {
  matchedCase: CfopCase;
  aufPrefix: string; // U, U', U2 if needed to align
  basicAlg: string;
  rotationlessAlg: string;
  rotationlessReason: string;
  emptySlotAlg: string | null;
}

export function matchF2LFromState(
  state: CubeState,
  bottomColor: FaceKey = "D",
  hasEmptySlot = false
): F2LMatchResult | null {
  buildF2LLookup();
  const lookup = f2lLookup!;

  // Try direct match and U, U', U2 AUF alignments
  const aufs = ["", "U", "U'", "U2"];
  for (const auf of aufs) {
    const testState = auf ? applyAlg(state, auf) : state;
    const sig = getFRSignature(testState, bottomColor);
    if (sig && lookup.has(sig)) {
      const matched = lookup.get(sig)!;
      const prefix = auf ? `${auf} ` : "";
      const basicAlg = `${prefix}${matched.alg}`;
      const rotless = matched.rotationlessAlg
        ? `${prefix}${matched.rotationlessAlg}`
        : basicAlg;

      const reason = matched.rotationlessAlg && matched.rotationlessAlg !== matched.alg
        ? "Không dùng y/y', giữ nguyên tay cầm (home grip) giúp chuyển tiếp cặp tiếp theo nhanh hơn ~0.3s."
        : "Công thức đã tối ưu không xoay khối (rotationless) trên cụm R/U hoặc F/U.";

      const emptyAlg =
        hasEmptySlot && matched.emptySlotAlg
          ? `${prefix}${matched.emptySlotAlg}`
          : null;

      return {
        matchedCase: matched,
        aufPrefix: auf,
        basicAlg,
        rotationlessAlg: rotless,
        rotationlessReason: reason,
        emptySlotAlg: emptyAlg,
      };
    }
  }
  return null;
}
