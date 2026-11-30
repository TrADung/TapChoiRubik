import { FaceKey } from "@/lib/colors";

export type CubeFace = "U" | "R" | "F" | "D" | "L" | "B";

export interface CubeState {
  U: FaceKey[];
  R: FaceKey[];
  F: FaceKey[];
  D: FaceKey[];
  L: FaceKey[];
  B: FaceKey[];
}

export function getSolvedState(): CubeState {
  return {
    U: Array(9).fill("U"),
    R: Array(9).fill("R"),
    F: Array(9).fill("F"),
    D: Array(9).fill("D"),
    L: Array(9).fill("L"),
    B: Array(9).fill("B"),
  };
}

export function cloneState(state: CubeState): CubeState {
  return {
    U: [...state.U],
    R: [...state.R],
    F: [...state.F],
    D: [...state.D],
    L: [...state.L],
    B: [...state.B],
  };
}

function rotateFaceCW(face: FaceKey[]): FaceKey[] {
  return [
    face[6], face[3], face[0],
    face[7], face[4], face[1],
    face[8], face[5], face[2],
  ];
}

function cycle4(
  s: CubeState,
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

function moveU(s: CubeState) {
  s.U = rotateFaceCW(s.U);
  for (let i = 0; i < 3; i++) {
    cycle4(s, ["F", i], ["L", i], ["B", i], ["R", i]);
  }
}

function moveD(s: CubeState) {
  s.D = rotateFaceCW(s.D);
  for (let i = 6; i < 9; i++) {
    cycle4(s, ["F", i], ["R", i], ["B", i], ["L", i]);
  }
}

function moveR(s: CubeState) {
  s.R = rotateFaceCW(s.R);
  cycle4(s, ["U", 2], ["B", 6], ["D", 2], ["F", 2]);
  cycle4(s, ["U", 5], ["B", 3], ["D", 5], ["F", 5]);
  cycle4(s, ["U", 8], ["B", 0], ["D", 8], ["F", 8]);
}

function moveL(s: CubeState) {
  s.L = rotateFaceCW(s.L);
  cycle4(s, ["U", 0], ["F", 0], ["D", 0], ["B", 8]);
  cycle4(s, ["U", 3], ["F", 3], ["D", 3], ["B", 5]);
  cycle4(s, ["U", 6], ["F", 6], ["D", 6], ["B", 2]);
}

function moveF(s: CubeState) {
  s.F = rotateFaceCW(s.F);
  cycle4(s, ["U", 6], ["R", 0], ["D", 2], ["L", 8]);
  cycle4(s, ["U", 7], ["R", 3], ["D", 1], ["L", 5]);
  cycle4(s, ["U", 8], ["R", 6], ["D", 0], ["L", 2]);
}

function moveB(s: CubeState) {
  s.B = rotateFaceCW(s.B);
  cycle4(s, ["U", 2], ["L", 0], ["D", 6], ["R", 8]);
  cycle4(s, ["U", 1], ["L", 3], ["D", 7], ["R", 5]);
  cycle4(s, ["U", 0], ["L", 6], ["D", 8], ["R", 2]);
}

function moveM(s: CubeState) {
  // M follows L direction
  cycle4(s, ["U", 1], ["F", 1], ["D", 1], ["B", 7]);
  cycle4(s, ["U", 4], ["F", 4], ["D", 4], ["B", 4]);
  cycle4(s, ["U", 7], ["F", 7], ["D", 7], ["B", 1]);
}

function moveE(s: CubeState) {
  // E follows D direction
  cycle4(s, ["F", 3], ["R", 3], ["B", 3], ["L", 3]);
  cycle4(s, ["F", 4], ["R", 4], ["B", 4], ["L", 4]);
  cycle4(s, ["F", 5], ["R", 5], ["B", 5], ["L", 5]);
}

function moveS(s: CubeState) {
  // S follows F direction
  cycle4(s, ["U", 3], ["R", 1], ["D", 5], ["L", 7]);
  cycle4(s, ["U", 4], ["R", 4], ["D", 4], ["L", 4]);
  cycle4(s, ["U", 5], ["R", 7], ["D", 3], ["L", 1]);
}

function applySingleBase(s: CubeState, base: string) {
  switch (base) {
    case "U": moveU(s); break;
    case "D": moveD(s); break;
    case "R": moveR(s); break;
    case "L": moveL(s); break;
    case "F": moveF(s); break;
    case "B": moveB(s); break;
    case "M": moveM(s); break;
    case "E": moveE(s); break;
    case "S": moveS(s); break;
    case "r": case "Rw": moveR(s); moveM(s); moveM(s); moveM(s); break;
    case "l": case "Lw": moveL(s); moveM(s); break;
    case "u": case "Uw": moveU(s); moveE(s); moveE(s); moveE(s); break;
    case "d": case "Dw": moveD(s); moveE(s); break;
    case "f": case "Fw": moveF(s); moveS(s); break;
    case "b": case "Bw": moveB(s); moveS(s); moveS(s); moveS(s); break;
    case "x":
      moveR(s); moveM(s); moveM(s); moveM(s); moveL(s); moveL(s); moveL(s);
      break;
    case "y":
      moveU(s); moveE(s); moveE(s); moveE(s); moveD(s); moveD(s); moveD(s);
      break;
    case "z":
      moveF(s); moveS(s); moveB(s); moveB(s); moveB(s);
      break;
  }
}

export function tokenizeAlg(alg: string): string[] {
  return alg
    .replace(/[()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function applyAlg(state: CubeState, alg: string): CubeState {
  const s = cloneState(state);
  const tokens = tokenizeAlg(alg);
  for (const tok of tokens) {
    let base = tok;
    let count = 1;
    if (tok.endsWith("2")) {
      base = tok.slice(0, -1);
      count = 2;
    } else if (tok.endsWith("'")) {
      base = tok.slice(0, -1);
      count = 3;
    }
    for (let i = 0; i < count; i++) {
      applySingleBase(s, base);
    }
  }
  return s;
}

export function invertAlg(alg: string): string {
  const tokens = tokenizeAlg(alg);
  return tokens
    .reverse()
    .map((tok) => {
      if (tok.endsWith("2")) return tok;
      if (tok.endsWith("'")) return tok.slice(0, -1);
      return `${tok}'`;
    })
    .join(" ");
}

export function toFaceletString(state: CubeState): string {
  // cubejs order: U, R, F, D, L, B
  const order: CubeFace[] = ["U", "R", "F", "D", "L", "B"];
  return order.map((f) => state[f].join("")).join("");
}
