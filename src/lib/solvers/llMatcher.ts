import { OLL_CASES } from "@/data/cfop/oll";
import { PLL_CASES } from "@/data/cfop/pll";
import { CfopCase } from "@/data/cfop/types";
import { FaceKey } from "@/lib/colors";
import { CubeState, applyAlg, getSolvedState, invertAlg } from "./cubeState";

function getOllMask(state: CubeState, topColor: FaceKey = "U"): string {
  const u = state.U.map((c) => (c === topColor ? "1" : "0")).join("");
  const f = [0, 1, 2].map((i) => (state.F[i] === topColor ? "1" : "0")).join("");
  const r = [0, 1, 2].map((i) => (state.R[i] === topColor ? "1" : "0")).join("");
  const b = [0, 1, 2].map((i) => (state.B[i] === topColor ? "1" : "0")).join("");
  const l = [0, 1, 2].map((i) => (state.L[i] === topColor ? "1" : "0")).join("");
  return `${u}|${f}${r}${b}${l}`;
}

function getPllPattern(state: CubeState): string {
  const raw = [
    ...state.F.slice(0, 3),
    ...state.R.slice(0, 3),
    ...state.B.slice(0, 3),
    ...state.L.slice(0, 3),
  ];
  // Normalize colors in order of first appearance -> A, B, C, D
  const map = new Map<FaceKey, string>();
  const labels = ["A", "B", "C", "D"];
  let idx = 0;
  return raw
    .map((c) => {
      if (c === "X") return "?";
      if (!map.has(c)) {
        map.set(c, labels[idx++] ?? "?");
      }
      return map.get(c)!;
    })
    .join("");
}

let ollTable: Map<string, CfopCase> | null = null;
let pllTable: Map<string, CfopCase> | null = null;

function ensureTables() {
  if (!ollTable) {
    ollTable = new Map();
    for (const c of OLL_CASES) {
      const setup = invertAlg(c.alg);
      const st = applyAlg(getSolvedState(), setup);
      const mask = getOllMask(st, "U");
      if (!ollTable.has(mask)) ollTable.set(mask, c);
    }
  }
  if (!pllTable) {
    pllTable = new Map();
    for (const c of PLL_CASES) {
      const setup = invertAlg(c.alg);
      const st = applyAlg(getSolvedState(), setup);
      const pat = getPllPattern(st);
      if (!pllTable.has(pat)) pllTable.set(pat, c);
    }
  }
}

export interface LLMatchResult {
  caseItem: CfopCase;
  auf: string;
}

export function matchOll(
  uFace: FaceKey[],
  sideTop12: FaceKey[], // F0,F1,F2, R0,R1,R2, B0,B1,B2, L0,L1,L2
  topColor: FaceKey = "U"
): LLMatchResult | null {
  ensureTables();
  const base = getSolvedState();
  base.U = [...uFace];
  base.F[0] = sideTop12[0]; base.F[1] = sideTop12[1]; base.F[2] = sideTop12[2];
  base.R[0] = sideTop12[3]; base.R[1] = sideTop12[4]; base.R[2] = sideTop12[5];
  base.B[0] = sideTop12[6]; base.B[1] = sideTop12[7]; base.B[2] = sideTop12[8];
  base.L[0] = sideTop12[9]; base.L[1] = sideTop12[10]; base.L[2] = sideTop12[11];

  const aufs = ["", "U", "U'", "U2"];
  for (const auf of aufs) {
    const s = auf ? applyAlg(base, auf) : base;
    const mask = getOllMask(s, topColor);
    const hit = ollTable!.get(mask);
    if (hit) return { caseItem: hit, auf };
  }
  return null;
}

export function matchPll(sideTop12: FaceKey[]): LLMatchResult | null {
  ensureTables();
  const base = getSolvedState();
  base.F[0] = sideTop12[0]; base.F[1] = sideTop12[1]; base.F[2] = sideTop12[2];
  base.R[0] = sideTop12[3]; base.R[1] = sideTop12[4]; base.R[2] = sideTop12[5];
  base.B[0] = sideTop12[6]; base.B[1] = sideTop12[7]; base.B[2] = sideTop12[8];
  base.L[0] = sideTop12[9]; base.L[1] = sideTop12[10]; base.L[2] = sideTop12[11];

  const aufs = ["", "U", "U'", "U2"];
  for (const auf of aufs) {
    const s = auf ? applyAlg(base, auf) : base;
    const pat = getPllPattern(s);
    const hit = pllTable!.get(pat);
    if (hit) return { caseItem: hit, auf };
  }
  return null;
}
