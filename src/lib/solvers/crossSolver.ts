import { CubeFace, CubeState, applyAlg, getSolvedState } from "./cubeState";
import { FaceKey } from "@/lib/colors";

// 12 edge positions:
// 0: UF, 1: UR, 2: UB, 3: UL
// 4: FR, 5: BR, 6: BL, 7: FL
// 8: DF, 9: DR, 10: DB, 11: DL
export const EDGE_STICKERS: [ [CubeFace, number], [CubeFace, number] ][] = [
  [["U", 7], ["F", 1]], // 0: UF
  [["U", 5], ["R", 1]], // 1: UR
  [["U", 1], ["B", 1]], // 2: UB
  [["U", 3], ["L", 1]], // 3: UL
  [["F", 5], ["R", 3]], // 4: FR
  [["B", 3], ["R", 5]], // 5: BR
  [["B", 5], ["L", 3]], // 6: BL
  [["F", 3], ["L", 5]], // 7: FL
  [["D", 1], ["F", 7]], // 8: DF
  [["D", 5], ["R", 7]], // 9: DR
  [["D", 7], ["B", 7]], // 10: DB
  [["D", 3], ["L", 7]], // 11: DL
];

// Cross edges are DF (F), DR (R), DB (B), DL (L)
const CROSS_SIDE_COLORS: FaceKey[] = ["F", "R", "B", "L"];
const GOAL_POS = [8, 9, 10, 11];

const HTM_MOVES = [
  "U", "U'", "U2",
  "D", "D'", "D2",
  "R", "R'", "R2",
  "L", "L'", "L2",
  "F", "F'", "F2",
  "B", "B'", "B2",
] as const;

const MOVE_FACE = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5];

// Transition table for a single edge state (0..23 = pos*2 + ori) under each of the 18 HTM moves
let edgeTrans: number[][] | null = null;
// Admissible heuristic: min moves to put edge i (0..3) at GOAL_POS[i] with ori 0
let edgeDist: number[][] | null = null;

function buildTables() {
  if (edgeTrans && edgeDist) return;

  edgeTrans = Array.from({ length: 24 }, () => Array(18).fill(0));
  const solved = getSolvedState();

  // For each of the 24 possible (pos, ori) of a marker edge, put ("D", "F") at that (pos, ori)
  // and apply each of the 18 moves to see where it lands.
  for (let pos = 0; pos < 12; pos++) {
    for (let ori = 0; ori < 2; ori++) {
      const s = getSolvedState();
      // Clear all edge stickers to X first
      for (const [a, b] of EDGE_STICKERS) {
        s[a[0]][a[1]] = "X";
        s[b[0]][b[1]] = "X";
      }
      const [sa, sb] = EDGE_STICKERS[pos];
      s[sa[0]][sa[1]] = ori === 0 ? "D" : "F";
      s[sb[0]][sb[1]] = ori === 0 ? "F" : "D";

      const idx = pos * 2 + ori;
      for (let m = 0; m < 18; m++) {
        const next = applyAlg(s, HTM_MOVES[m]);
        for (let np = 0; np < 12; np++) {
          const [na, nb] = EDGE_STICKERS[np];
          const ca = next[na[0]][na[1]];
          const cb = next[nb[0]][nb[1]];
          if (ca === "D" && cb === "F") {
            edgeTrans[idx][m] = np * 2 + 0;
            break;
          }
          if (ca === "F" && cb === "D") {
            edgeTrans[idx][m] = np * 2 + 1;
            break;
          }
        }
      }
    }
  }

  // BFS from goal state for each of the 4 cross edges
  edgeDist = Array.from({ length: 4 }, () => Array(24).fill(99));
  for (let e = 0; e < 4; e++) {
    const goalIdx = GOAL_POS[e] * 2 + 0;
    edgeDist[e][goalIdx] = 0;
    const queue = [goalIdx];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const d = edgeDist[e][cur];
      for (let m = 0; m < 18; m++) {
        const nxt = edgeTrans[cur][m];
        if (edgeDist[e][nxt] > d + 1) {
          edgeDist[e][nxt] = d + 1;
          queue.push(nxt);
        }
      }
    }
  }
  void solved;
}

export function extractCrossEdges(
  state: CubeState,
  bottomColor: FaceKey = "D"
): [number, number, number, number] | null {
  const result: number[] = [-1, -1, -1, -1];
  for (let pos = 0; pos < 12; pos++) {
    const [a, b] = EDGE_STICKERS[pos];
    const ca = state[a[0]][a[1]];
    const cb = state[b[0]][b[1]];
    if (ca === bottomColor || cb === bottomColor) {
      const other = ca === bottomColor ? cb : ca;
      const ori = ca === bottomColor ? 0 : 1;
      const edgeIdx = CROSS_SIDE_COLORS.indexOf(other);
      if (edgeIdx !== -1) {
        if (result[edgeIdx] !== -1) return null; // duplicate cross edge
        result[edgeIdx] = pos * 2 + ori;
      }
    }
  }
  if (result.some((v) => v === -1)) return null;
  return result as [number, number, number, number];
}

export interface CrossSolution {
  alg: string;
  moves: number;
}

export function solveCrossIDA(
  initialEdges: [number, number, number, number],
  maxSolutions = 3,
  maxDepth = 8
): CrossSolution[] {
  buildTables();
  const trans = edgeTrans!;
  const dist = edgeDist!;

  const goals = GOAL_POS.map((p) => p * 2);
  if (
    initialEdges[0] === goals[0] &&
    initialEdges[1] === goals[1] &&
    initialEdges[2] === goals[2] &&
    initialEdges[3] === goals[3]
  ) {
    return [{ alg: "(Cross đã giải sẵn)", moves: 0 }];
  }

  const solutions: CrossSolution[] = [];
  const seenAlgs = new Set<string>();
  const path: number[] = [];
  let nodes = 0;
  const MAX_NODES = 350000;

  function heuristic(e0: number, e1: number, e2: number, e3: number): number {
    return Math.max(dist[0][e0], dist[1][e1], dist[2][e2], dist[3][e3]);
  }

  function dfs(
    e0: number,
    e1: number,
    e2: number,
    e3: number,
    g: number,
    bound: number,
    lastFace: number
  ): boolean {
    nodes++;
    if (nodes > MAX_NODES) return true;

    const h = heuristic(e0, e1, e2, e3);
    if (g + h > bound) return false;

    if (e0 === goals[0] && e1 === goals[1] && e2 === goals[2] && e3 === goals[3]) {
      const alg = path.map((m) => HTM_MOVES[m]).join(" ");
      if (!seenAlgs.has(alg)) {
        seenAlgs.add(alg);
        solutions.push({ alg, moves: path.length });
      }
      return solutions.length >= maxSolutions;
    }

    for (let m = 0; m < 18; m++) {
      const face = MOVE_FACE[m];
      if (face === lastFace) continue;
      // Canonical order for opposite faces: U(0)/D(1), R(2)/L(3), F(4)/B(5)
      if (lastFace !== -1 && (face ^ 1) === lastFace && face < lastFace) continue;

      path.push(m);
      const stop = dfs(
        trans[e0][m],
        trans[e1][m],
        trans[e2][m],
        trans[e3][m],
        g + 1,
        bound,
        face
      );
      path.pop();
      if (stop) return true;
    }
    return false;
  }

  const startH = heuristic(
    initialEdges[0],
    initialEdges[1],
    initialEdges[2],
    initialEdges[3]
  );

  for (let bound = startH; bound <= maxDepth; bound++) {
    nodes = 0;
    const stop = dfs(
      initialEdges[0],
      initialEdges[1],
      initialEdges[2],
      initialEdges[3],
      0,
      bound,
      -1
    );
    if (solutions.length >= maxSolutions || stop) break;
  }

  return solutions;
}
