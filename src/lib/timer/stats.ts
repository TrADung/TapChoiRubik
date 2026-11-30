export type Penalty = "none" | "+2" | "DNF";

export interface SolveRecord {
  id: string;
  rawMs: number;
  penalty: Penalty;
  scramble: string;
  createdAt: number;
}

export function effectiveMs(solve: SolveRecord): number {
  if (solve.penalty === "DNF") return Infinity;
  if (solve.penalty === "+2") return solve.rawMs + 2000;
  return solve.rawMs;
}

export function formatTime(ms: number): string {
  if (!Number.isFinite(ms)) return "DNF";
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);

  const csStr = String(cs).padStart(2, "0");
  if (min > 0) {
    return `${min}:${String(sec).padStart(2, "0")}.${csStr}`;
  }
  return `${sec}.${csStr}`;
}

export function formatSolve(solve: SolveRecord): string {
  if (solve.penalty === "DNF") return "DNF";
  const str = formatTime(effectiveMs(solve));
  return solve.penalty === "+2" ? `${str}+` : str;
}

export function calcMeanOfN(solves: SolveRecord[], n: number): number | null {
  if (solves.length < n) return null;
  const slice = solves.slice(0, n);
  const vals = slice.map(effectiveMs);
  if (vals.some((v) => !Number.isFinite(v))) return Infinity;
  return vals.reduce((a, b) => a + b, 0) / n;
}

export function calcAverageOfN(solves: SolveRecord[], n: number): number | null {
  if (solves.length < n) return null;
  const slice = solves.slice(0, n);
  const vals = slice.map(effectiveMs);
  const dnfCount = vals.filter((v) => !Number.isFinite(v)).length;
  if (dnfCount >= 2) return Infinity;

  const sorted = [...vals].sort((a, b) => a - b);
  // Drop fastest and slowest
  const trimmed = sorted.slice(1, sorted.length - 1);
  return trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
}

export interface SessionStats {
  current: number | null;
  best: number | null;
  mo3: number | null;
  bestMo3: number | null;
  ao5: number | null;
  bestAo5: number | null;
  ao12: number | null;
  bestAo12: number | null;
  mean: number | null;
  validCount: number;
  totalCount: number;
}

export function computeSessionStats(solvesNewestFirst: SolveRecord[]): SessionStats {
  const totalCount = solvesNewestFirst.length;
  if (totalCount === 0) {
    return {
      current: null,
      best: null,
      mo3: null,
      bestMo3: null,
      ao5: null,
      bestAo5: null,
      ao12: null,
      bestAo12: null,
      mean: null,
      validCount: 0,
      totalCount: 0,
    };
  }

  const current = effectiveMs(solvesNewestFirst[0]);
  const validTimes = solvesNewestFirst
    .map(effectiveMs)
    .filter((v) => Number.isFinite(v));

  const best = validTimes.length > 0 ? Math.min(...validTimes) : Infinity;
  const mean =
    validTimes.length > 0
      ? validTimes.reduce((a, b) => a + b, 0) / validTimes.length
      : null;

  const mo3 = calcMeanOfN(solvesNewestFirst, 3);
  const ao5 = calcAverageOfN(solvesNewestFirst, 5);
  const ao12 = calcAverageOfN(solvesNewestFirst, 12);

  let bestMo3: number | null = null;
  let bestAo5: number | null = null;
  let bestAo12: number | null = null;

  for (let i = 0; i < solvesNewestFirst.length; i++) {
    const sub = solvesNewestFirst.slice(i);
    const m3 = calcMeanOfN(sub, 3);
    if (m3 !== null && (bestMo3 === null || m3 < bestMo3)) bestMo3 = m3;
    const a5 = calcAverageOfN(sub, 5);
    if (a5 !== null && (bestAo5 === null || a5 < bestAo5)) bestAo5 = a5;
    const a12 = calcAverageOfN(sub, 12);
    if (a12 !== null && (bestAo12 === null || a12 < bestAo12)) bestAo12 = a12;
  }

  return {
    current,
    best,
    mo3,
    bestMo3,
    ao5,
    bestAo5,
    ao12,
    bestAo12,
    mean,
    validCount: validTimes.length,
    totalCount,
  };
}
