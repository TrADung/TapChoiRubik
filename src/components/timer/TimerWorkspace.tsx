"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Penalty,
  SolveRecord,
  calcAverageOfN,
  computeSessionStats,
  effectiveMs,
  formatSolve,
  formatTime,
} from "@/lib/timer/stats";
import { solveFromScramble } from "@/lib/solvers/kociemba";
import { ScrambleNet2D } from "./ScrambleNet2D";
import { OrientationGuide } from "@/components/common/OrientationGuide";
import {
  PUZZLE_LIST,
  PUZZLE_META,
  PuzzleType,
  generateWcaPuzzleScramble,
} from "@/lib/puzzles/nxnCube";

type TimerPhase = "idle" | "inspecting" | "holding" | "ready" | "running";

const STORAGE_KEY_BASE = "tapchoirubik-timer-solves-v1";
const PUZZLE_STORAGE_KEY = "tapchoirubik-timer-puzzle-v1";

function getStorageKey(puzzle: PuzzleType): string {
  return puzzle === "3x3" ? STORAGE_KEY_BASE : `${STORAGE_KEY_BASE}-${puzzle}`;
}

async function fireConfetti() {
  try {
    const confetti = (await import("canvas-confetti")).default;
    confetti({
      particleCount: 95,
      spread: 75,
      origin: { y: 0.55 },
    });
  } catch {
    // ignore
  }
}

export function TimerWorkspace() {
  const [puzzle, setPuzzle] = useState<PuzzleType>("3x3");
  const [solves, setSolves] = useState<SolveRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [scramble, setScramble] = useState<string>("");
  const [hintOpen, setHintOpen] = useState(false);
  const [hintSolution, setHintSolution] = useState<string>("");
  const [copiedScramble, setCopiedScramble] = useState(false);
  const [copiedHint, setCopiedHint] = useState(false);

  // Modal chi tiết khi bấm vào 1 lượt giải trong lịch sử
  const [selectedSolveId, setSelectedSolveId] = useState<string | null>(null);
  const [copiedModalText, setCopiedModalText] = useState<"scramble" | "sol" | null>(null);

  const [phase, setPhase] = useState<TimerPhase>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [inspectionEnabled, setInspectionEnabled] = useState(false);
  const [inspectionLeft, setInspectionLeft] = useState(15);
  const [pbBadge, setPbBadge] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<"newest" | "fastest">("newest");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const phaseRef = useRef<TimerPhase>("idle");
  const holdTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const inspectionPenaltyRef = useRef<Penalty>("none");
  const inspectionStartRef = useRef<number>(0);
  const justStoppedRef = useRef<boolean>(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Load saved puzzle & solves on mount
  useEffect(() => {
    let active = true;
    let initialPuzzle: PuzzleType = "3x3";
    try {
      const savedPuzzle = localStorage.getItem(PUZZLE_STORAGE_KEY) as PuzzleType | null;
      if (savedPuzzle && PUZZLE_LIST.includes(savedPuzzle)) {
        initialPuzzle = savedPuzzle;
      }
    } catch {
      // ignore
    }

    queueMicrotask(() => {
      if (!active) return;
      setPuzzle(initialPuzzle);
      try {
        const raw = localStorage.getItem(getStorageKey(initialPuzzle));
        if (raw) {
          const parsed = JSON.parse(raw) as SolveRecord[];
          if (Array.isArray(parsed)) setSolves(parsed);
        }
      } catch {
        // ignore
      }
      setHydrated(true);
    });
    generateWcaPuzzleScramble(initialPuzzle).then((s) => {
      if (active) setScramble(s);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(getStorageKey(puzzle), JSON.stringify(solves));
    } catch {
      // ignore
    }
  }, [solves, hydrated, puzzle]);

  const stats = useMemo(() => computeSessionStats(solves), [solves]);

  const refreshScramble = useCallback(
    async (targetPuzzle?: PuzzleType) => {
      const activePuzzle = targetPuzzle ?? puzzle;
      setHintOpen(false);
      setHintSolution("");
      const next = await generateWcaPuzzleScramble(activePuzzle);
      setScramble(next);
    },
    [puzzle],
  );

  const switchPuzzle = useCallback(
    (nextPuzzle: PuzzleType) => {
      if (nextPuzzle === puzzle || phaseRef.current === "running") return;
      setPuzzle(nextPuzzle);
      setElapsedMs(0);
      setPbBadge(null);
      setSelectedSolveId(null);
      setHintOpen(false);
      setHintSolution("");
      try {
        localStorage.setItem(PUZZLE_STORAGE_KEY, nextPuzzle);
        const raw = localStorage.getItem(getStorageKey(nextPuzzle));
        if (raw) {
          const parsed = JSON.parse(raw) as SolveRecord[];
          setSolves(Array.isArray(parsed) ? parsed : []);
        } else {
          setSolves([]);
        }
      } catch {
        setSolves([]);
      }
      refreshScramble(nextPuzzle);
    },
    [puzzle, refreshScramble],
  );

  const toggleHint = () => {
    if (hintOpen) {
      setHintOpen(false);
      return;
    }
    try {
      const sol = solveFromScramble(scramble);
      setHintSolution(sol || "(Đã giải sẵn)");
    } catch {
      setHintSolution("Không thể tính lời giải cho scramble này.");
    }
    setHintOpen(true);
  };

  // Inspection countdown loop
  useEffect(() => {
    if (phase !== "inspecting") return;
    const id = window.setInterval(() => {
      const secElapsed =
        (performance.now() - inspectionStartRef.current) / 1000;
      const left = Math.ceil(15 - secElapsed);
      setInspectionLeft(left);
      if (secElapsed >= 17) {
        inspectionPenaltyRef.current = "DNF";
      } else if (secElapsed >= 15) {
        inspectionPenaltyRef.current = "+2";
      } else {
        inspectionPenaltyRef.current = "none";
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  const startTimer = useCallback(() => {
    setPbBadge(null);
    startTimeRef.current = performance.now();
    setPhase("running");
    phaseRef.current = "running";

    const tick = () => {
      if (phaseRef.current !== "running") return;
      setElapsedMs(performance.now() - startTimeRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopTimer = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const finalMs = performance.now() - startTimeRef.current;
    setElapsedMs(finalMs);
    setPhase("idle");
    phaseRef.current = "idle";
    justStoppedRef.current = true;
    setTimeout(() => {
      justStoppedRef.current = false;
    }, 250);

    const penalty = inspectionEnabled ? inspectionPenaltyRef.current : "none";
    inspectionPenaltyRef.current = "none";

    const newRecord: SolveRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      rawMs: Math.round(finalMs),
      penalty,
      scramble,
      createdAt: Date.now(),
    };

    setSolves((prev) => {
      const prevStats = computeSessionStats(prev);
      const next = [newRecord, ...prev];
      const nextStats = computeSessionStats(next);

      const newEff = effectiveMs(newRecord);
      let badge: string | null = null;
      if (
        Number.isFinite(newEff) &&
        (prevStats.best === null ||
          !Number.isFinite(prevStats.best) ||
          newEff < prevStats.best)
      ) {
        badge = "NEW PB SINGLE!";
      } else if (
        nextStats.ao5 !== null &&
        Number.isFinite(nextStats.ao5) &&
        (prevStats.bestAo5 === null || nextStats.ao5 < prevStats.bestAo5)
      ) {
        badge = "NEW PB AO5!";
      } else if (
        nextStats.ao12 !== null &&
        Number.isFinite(nextStats.ao12) &&
        (prevStats.bestAo12 === null || nextStats.ao12 < prevStats.bestAo12)
      ) {
        badge = "NEW PB AO12!";
      }

      if (badge && prev.length > 0) {
        setPbBadge(badge);
        fireConfetti();
      }
      return next;
    });

    refreshScramble();
  }, [inspectionEnabled, scramble, refreshScramble]);

  const beginHold = useCallback(() => {
    const cur = phaseRef.current;
    if (cur === "running") {
      stopTimer();
      return;
    }
    if (justStoppedRef.current) return;

    if (inspectionEnabled && cur === "idle") {
      inspectionStartRef.current = performance.now();
      inspectionPenaltyRef.current = "none";
      setInspectionLeft(15);
      setPhase("inspecting");
      phaseRef.current = "inspecting";
      return;
    }

    if (cur === "idle" || cur === "inspecting") {
      setPhase("holding");
      phaseRef.current = "holding";
      holdTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === "holding") {
          setPhase("ready");
          phaseRef.current = "ready";
        }
      }, 300);
    }
  }, [inspectionEnabled, stopTimer]);

  const endHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const cur = phaseRef.current;
    if (cur === "ready") {
      startTimer();
    } else if (cur === "holding") {
      const backTo =
        inspectionEnabled && inspectionStartRef.current > 0
          ? "inspecting"
          : "idle";
      setPhase(backTo);
      phaseRef.current = backTo;
    }
  }, [startTimer, inspectionEnabled]);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    const cur = phaseRef.current;
    if (cur === "holding" || cur === "ready") {
      const backTo =
        inspectionEnabled && inspectionStartRef.current > 0
          ? "inspecting"
          : "idle";
      setPhase(backTo);
      phaseRef.current = backTo;
    }
  }, [inspectionEnabled]);

  // Keyboard listeners (Spacebar hold + any key stop + Esc close modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedSolveId) {
        setSelectedSolveId(null);
        return;
      }

      // Không kích hoạt đồng hồ khi đang mở modal chi tiết hoặc đang gõ ô input
      if (
        selectedSolveId ||
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (phaseRef.current === "running") {
        e.preventDefault();
        stopTimer();
        return;
      }

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        beginHold();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (selectedSolveId) return;
      if (e.code === "Space") {
        e.preventDefault();
        endHold();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [beginHold, endHold, stopTimer, selectedSolveId]);

  const toggleSolvePenalty = (id: string, p: Penalty) => {
    setSolves((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, penalty: s.penalty === p ? "none" : p } : s,
      ),
    );
  };

  const setLatestPenalty = (p: Penalty) => {
    if (solves.length === 0) return;
    toggleSolvePenalty(solves[0].id, p);
  };

  const deleteSolve = (id: string) => {
    if (selectedSolveId === id) setSelectedSolveId(null);
    setSolves((prev) => prev.filter((s) => s.id !== id));
  };

  const clearSession = () => {
    setSolves([]);
    setElapsedMs(0);
    setPbBadge(null);
    setSelectedSolveId(null);
  };

  const displayedSolves = useMemo(() => {
    const indexed = solves.map((s, idx) => ({
      solve: s,
      num: solves.length - idx,
      ao5: calcAverageOfN(solves.slice(idx), 5),
      ao12: calcAverageOfN(solves.slice(idx), 12),
    }));
    if (sortMode === "fastest") {
      return [...indexed].sort(
        (a, b) => effectiveMs(a.solve) - effectiveMs(b.solve),
      );
    }
    return indexed;
  }, [solves, sortMode]);

  // Dữ liệu chi tiết cho solve đang được chọn xem trong Modal
  const selectedSolveDetail = useMemo(() => {
    if (!selectedSolveId) return null;
    const idx = solves.findIndex((s) => s.id === selectedSolveId);
    if (idx === -1) return null;
    const record = solves[idx];
    let optimalSol = "";
    if (puzzle === "3x3") {
      try {
        optimalSol = record.scramble
          ? solveFromScramble(record.scramble) || "(Đã giải sẵn)"
          : "";
      } catch {
        optimalSol = "Không thể tính lời giải cho scramble này.";
      }
    }
    return {
      record,
      num: solves.length - idx,
      optimalSol,
    };
  }, [selectedSolveId, solves, puzzle]);

  const timerColorClass =
    phase === "holding"
      ? "text-red-500"
      : phase === "ready"
        ? "text-emerald-500"
        : phase === "inspecting"
          ? inspectionLeft <= 3
            ? "text-amber-500"
            : "text-sky-400"
          : "text-[var(--text-primary)]";

  const mainDisplay =
    phase === "inspecting"
      ? inspectionLeft > 0
        ? String(inspectionLeft)
        : inspectionLeft >= -1
          ? "+2"
          : "DNF"
      : solves.length > 0 && phase === "idle" && elapsedMs === 0
        ? formatSolve(solves[0])
        : phase === "idle" && solves.length > 0
          ? formatSolve(solves[0])
          : formatTime(elapsedMs);

  const hintMoveCount = hintSolution
    ? hintSolution.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const puzzleSize = PUZZLE_META[puzzle].size;
  const scrambleTextClass =
    puzzle === "6x6" || puzzle === "5x5"
      ? "mt-1.5 max-h-[84px] overflow-y-auto font-mono text-xs font-semibold leading-snug tracking-wide text-[var(--text-primary)] sm:max-h-none sm:text-sm"
      : puzzle === "4x4"
        ? "mt-1.5 max-h-[84px] overflow-y-auto font-mono text-xs font-semibold leading-snug tracking-wide text-[var(--text-primary)] sm:max-h-none sm:text-base"
        : "mt-1.5 font-mono text-sm font-bold tracking-wide text-[var(--text-primary)] sm:text-xl";

  return (
    <div className="relative flex h-[calc(100dvh-56px)] flex-col overflow-hidden lg:flex-row">
      {/* Left Sidebar (Desktop) / Drawer (Mobile) */}
      <aside
        className={`${
          mobileDrawerOpen
            ? "fixed inset-0 z-40 flex bg-black/60 backdrop-blur-xs lg:static lg:bg-transparent"
            : "hidden lg:flex"
        } lg:w-80 lg:shrink-0 lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-card)]`}
        onClick={() => setMobileDrawerOpen(false)}
      >
        <div
          className="flex h-full w-80 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Thống kê Session · {PUZZLE_META[puzzle].shortLabel}
              </h2>
              <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                Solves: {stats.validCount}/{stats.totalCount} · Mean:{" "}
                {stats.mean !== null ? formatTime(stats.mean) : "-"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={clearSession}
                title="Xóa toàn bộ session"
                className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-xs text-red-400 hover:bg-red-500/10"
              >
                <i className="fa-solid fa-trash-can" />
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-xs lg:hidden"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
          </div>

          {/* Summary Table (csTimer style) */}
          <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 font-mono text-xs tabular-nums">
            <div className="grid grid-cols-3 border-b border-[var(--border-subtle)] pb-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
              <span>Chỉ số</span>
              <span className="text-right">Hiện tại</span>
              <span className="text-right">Tốt nhất</span>
            </div>
            {[
              { label: "time", cur: stats.current, best: stats.best },
              { label: "mo3", cur: stats.mo3, best: stats.bestMo3 },
              { label: "ao5", cur: stats.ao5, best: stats.bestAo5 },
              { label: "ao12", cur: stats.ao12, best: stats.bestAo12 },
            ].map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-3 py-1 text-[var(--text-primary)]"
              >
                <span className="font-semibold text-[var(--text-secondary)]">
                  {row.label}
                </span>
                <span className="text-right">
                  {row.cur !== null ? formatTime(row.cur) : "-"}
                </span>
                <span className="text-right font-bold text-emerald-500">
                  {row.best !== null ? formatTime(row.best) : "-"}
                </span>
              </div>
            ))}
          </div>

          {/* Sort Controls */}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Lịch sử ({solves.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setSortMode((m) => (m === "newest" ? "fastest" : "newest"))
              }
              className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <i className="fa-solid fa-arrow-down-short-wide mr-1" />
              {sortMode === "newest" ? "Mới nhất" : "Nhanh nhất"}
            </button>
          </div>

          {/* Solve List – internal scroll so it doesn't push the page */}
          <div className="mt-2 min-h-0 flex-1 overflow-y-auto pr-1">
            {displayedSolves.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                Chưa có lượt giải nào. Nhấn giữ Space để bắt đầu!
              </p>
            ) : (
              <table className="w-full font-mono text-xs tabular-nums">
                <thead className="sticky top-0 z-10 bg-[var(--bg-card)]">
                  <tr className="border-b border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
                    <th className="py-1.5 text-left">#</th>
                    <th className="py-1.5 text-right">Time</th>
                    <th className="py-1.5 text-right">Ao5</th>
                    <th className="py-1.5 text-right">Ao12</th>
                    <th className="py-1.5 text-right" />
                  </tr>
                </thead>
                <tbody>
                  {displayedSolves.map(({ solve, num, ao5, ao12 }) => {
                    const eff = effectiveMs(solve);
                    const isBestSingle =
                      stats.best !== null &&
                      Number.isFinite(stats.best) &&
                      eff === stats.best;
                    const isBestAo5 =
                      ao5 !== null &&
                      stats.bestAo5 !== null &&
                      Number.isFinite(ao5) &&
                      ao5 === stats.bestAo5;
                    return (
                      <tr
                        key={solve.id}
                        onClick={() => {
                          setSelectedSolveId(solve.id);
                          setMobileDrawerOpen(false);
                        }}
                        title="Bấm để xem chi tiết scramble & cách giải"
                        className="cursor-pointer border-b border-[var(--border-subtle)]/50 transition-colors hover:bg-[var(--bg-elevated)]/80"
                      >
                        <td className="py-1.5 text-[var(--text-muted)]">
                          {num}
                        </td>
                        <td
                          className={`py-1.5 text-right font-semibold ${
                            isBestSingle
                              ? "text-emerald-500"
                              : solve.penalty === "DNF"
                                ? "text-red-400"
                                : "text-[var(--text-primary)]"
                          }`}
                        >
                          {formatSolve(solve)}
                        </td>
                        <td
                          className={`py-1.5 text-right ${
                            isBestAo5
                              ? "font-bold text-sky-400"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {ao5 !== null ? formatTime(ao5) : "-"}
                        </td>
                        <td className="py-1.5 text-right text-[var(--text-secondary)]">
                          {ao12 !== null ? formatTime(ao12) : "-"}
                        </td>
                        <td className="py-1.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSolve(solve.id);
                            }}
                            aria-label="Xóa lượt giải"
                            className="px-1 text-[var(--text-muted)] hover:text-red-400"
                          >
                            <i className="fa-solid fa-xmark" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </aside>

      {/* Main Timer Workspace */}
      <div className="relative flex min-h-0 flex-1 flex-col p-3 sm:p-6">
        {/* Top Scramble Bar */}
        <div className="mx-auto flex w-full max-w-4xl shrink-0 flex-col items-center">
          <div className="flex w-full items-center justify-between gap-2 lg:hidden">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setMobileDrawerOpen(true)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <i className="fa-solid fa-chart-simple mr-1.5" />
              Thống kê ({solves.length})
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setInspectionEnabled((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                inspectionEnabled
                  ? "border-sky-500 bg-sky-500/15 text-sky-400"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              <i className="fa-solid fa-eye mr-1.5" />
              15s WCA
            </button>
          </div>

          <div className="mt-2 flex w-full flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5 text-center shadow-xs sm:px-6 sm:py-3.5">
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              {/* Puzzle Switcher Pills */}
              <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-0.5">
                {PUZZLE_LIST.map((p) => {
                  const active = puzzle === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => switchPuzzle(p)}
                      className={`rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold transition ${
                        active
                          ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {PUZZLE_META[p].shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <span className="hidden sm:inline">WCA {PUZZLE_META[puzzle].label}</span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => refreshScramble()}
                  title="Tạo scramble mới"
                  className="rounded-md px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <i className="fa-solid fa-rotate-right" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    navigator.clipboard?.writeText(scramble);
                    setCopiedScramble(true);
                    setTimeout(() => setCopiedScramble(false), 1200);
                  }}
                  title="Chép scramble"
                  className="rounded-md px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <i
                    className={
                      copiedScramble
                        ? "fa-solid fa-check text-emerald-500"
                        : "fa-solid fa-copy"
                    }
                  />
                </button>
              </div>
            </div>

            <p className={scrambleTextClass}>
              {scramble || "Đang tạo scramble..."}
            </p>

            {/* Hidden Optimal Solution Hint Button (3x3 only) & Desktop 15s WCA */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:mt-3">
              {puzzle === "3x3" && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={toggleHint}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:py-1.5"
                >
                  <i className="fa-solid fa-lightbulb text-amber-400" />
                  <span>
                    {hintOpen ? "Ẩn gợi ý giải" : "Xem cách giải ngắn nhất"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setInspectionEnabled((v) => !v)}
                className={`hidden items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition lg:inline-flex ${
                  inspectionEnabled
                    ? "border-sky-500/50 bg-sky-500/10 text-sky-400"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <i className="fa-solid fa-eye" />
                <span>
                  Quan sát 15s WCA: {inspectionEnabled ? "Bật" : "Tắt"}
                </span>
              </button>
            </div>

            {hintOpen && puzzle === "3x3" && (
              <div className="mt-3 w-full rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    <i className="fa-solid fa-wand-magic-sparkles mr-1.5" />
                    Lời giải Kociemba tối ưu ({hintMoveCount} bước):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(hintSolution);
                      setCopiedHint(true);
                      setTimeout(() => setCopiedHint(false), 1200);
                    }}
                    className="rounded-md border border-amber-400/20 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300 transition hover:bg-amber-500/20"
                    title="Sao chép lời giải"
                  >
                    <i
                      className={
                        copiedHint
                          ? "fa-solid fa-check mr-1 text-emerald-400"
                          : "fa-solid fa-copy mr-1"
                      }
                    />
                    {copiedHint ? "Đã chép" : "Chép"}
                  </button>
                </div>

                <p className="mt-1.5 font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                  {hintSolution}
                </p>

                {/* Thanh chỉ dẫn tâm màu kèm khối 3 mặt thu nhỏ */}
                <OrientationGuide mode="wca" />
              </div>
            )}
          </div>
        </div>

        {/* Full Lower-Screen Touch/Hold Zone */}
        <div
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            beginHold();
          }}
          onPointerUp={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            endHold();
          }}
          onPointerCancel={cancelHold}
          className="flex flex-1 w-full cursor-pointer select-none flex-col items-center justify-between touch-none"
        >
          {/* Centered Timer Readout */}
          <div className="flex flex-1 flex-col items-center justify-center py-2">
            {pbBadge && (
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-1 text-xs font-bold tracking-wider text-emerald-500">
                <i className="fa-solid fa-trophy" />
                <span>{pbBadge}</span>
              </div>
            )}

            <div
              className={`font-mono text-6xl font-extrabold tracking-tight tabular-nums transition-colors sm:text-8xl md:text-9xl ${timerColorClass}`}
            >
              {mainDisplay}
            </div>

            {/* Live Ao5 & Ao12 below timer */}
            <div className="mt-3 flex items-center gap-6 font-mono text-sm tabular-nums text-[var(--text-secondary)] sm:mt-4 sm:text-base">
              <span>
                ao5:{" "}
                <strong className="text-[var(--text-primary)]">
                  {stats.ao5 !== null ? formatTime(stats.ao5) : "-"}
                </strong>
              </span>
              <span>
                ao12:{" "}
                <strong className="text-[var(--text-primary)]">
                  {stats.ao12 !== null ? formatTime(stats.ao12) : "-"}
                </strong>
              </span>
            </div>

            {/* +2 / DNF Penalty Controls for latest solve */}
            {solves.length > 0 && phase === "idle" && (
              <div className="mt-3 flex items-center gap-2 sm:mt-5">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setLatestPenalty("+2")}
                  className={`rounded-xl border px-3.5 py-1.5 font-mono text-xs font-bold transition ${
                    solves[0].penalty === "+2"
                      ? "border-amber-500 bg-amber-500/15 text-amber-500"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  +2
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setLatestPenalty("DNF")}
                  className={`rounded-xl border px-3.5 py-1.5 font-mono text-xs font-bold transition ${
                    solves[0].penalty === "DNF"
                      ? "border-red-500 bg-red-500/15 text-red-500"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  DNF
                </button>
              </div>
            )}

            <p className="mt-3 text-center text-xs text-[var(--text-muted)] sm:mt-5">
              Nhấn giữ{" "}
              <kbd className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[11px]">
                Space
              </kbd>{" "}
              hoặc chạm giữ màn hình để sẵn sàng (0.3s)
            </p>
          </div>

          {/* Mobile 2D Scramble Net at bottom edge (9:16 fit) */}
          <div className="flex shrink-0 flex-col items-center pb-3 md:hidden">
            <div className="flex max-h-[110px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 px-2.5 py-2 shadow-xs">
              <ScrambleNet2D scramble={scramble} size={puzzleSize} compact />
            </div>
          </div>
        </div>

        {/* Bottom-Right Scramble 2D Net – fixed to viewport on md+ screens */}
        <div className="hidden md:block fixed bottom-5 right-5 z-30 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 p-3 shadow-lg backdrop-blur-sm">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            Sơ đồ Scramble ({PUZZLE_META[puzzle].shortLabel})
          </p>
          <ScrambleNet2D scramble={scramble} size={puzzleSize} />
        </div>
      </div>

      {/* Modal Chi tiết Solve khi click vào một lượt giải trong Lịch sử */}
      {selectedSolveDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setSelectedSolveId(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-secondary)]">
                    Solve #{selectedSolveDetail.num}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {new Date(
                      selectedSolveDetail.record.createdAt,
                    ).toLocaleString("vi-VN")}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
                    {formatSolve(selectedSolveDetail.record)}
                  </span>
                  {selectedSolveDetail.record.penalty !== "none" && (
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                        selectedSolveDetail.record.penalty === "+2"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-red-500/15 text-red-500"
                      }`}
                    >
                      {selectedSolveDetail.record.penalty}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSolveId(null)}
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            {/* Scramble & Sơ đồ 6 mặt */}
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Chuỗi Scramble
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        selectedSolveDetail.record.scramble,
                      );
                      setCopiedModalText("scramble");
                      setTimeout(() => setCopiedModalText(null), 1200);
                    }}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <i
                      className={
                        copiedModalText === "scramble"
                          ? "fa-solid fa-check mr-1 text-emerald-500"
                          : "fa-solid fa-copy mr-1"
                      }
                    />
                    {copiedModalText === "scramble" ? "Đã chép" : "Chép"}
                  </button>
                </div>
                <p className="mt-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 font-mono text-xs font-semibold leading-relaxed text-[var(--text-primary)]">
                  {selectedSolveDetail.record.scramble}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-2.5">
                <ScrambleNet2D scramble={selectedSolveDetail.record.scramble} size={puzzleSize} />
              </div>
            </div>

            {/* Lời giải Kociemba tối ưu (chỉ 3x3) */}
            {selectedSolveDetail.optimalSol && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  <i className="fa-solid fa-wand-magic-sparkles mr-1.5" />
                  Lời giải ngắn nhất tham khảo
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      selectedSolveDetail.optimalSol,
                    );
                    setCopiedModalText("sol");
                    setTimeout(() => setCopiedModalText(null), 1200);
                  }}
                  className="rounded-md border border-amber-400/20 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300 hover:bg-amber-500/20"
                >
                  <i
                    className={
                      copiedModalText === "sol"
                        ? "fa-solid fa-check mr-1 text-emerald-400"
                        : "fa-solid fa-copy mr-1"
                    }
                  />
                  {copiedModalText === "sol" ? "Đã chép" : "Chép"}
                </button>
              </div>

              <p className="mt-1.5 font-mono text-xs font-semibold tracking-wide text-[var(--text-primary)] sm:text-sm">
                {selectedSolveDetail.optimalSol}
              </p>

              <OrientationGuide mode="wca" compact />
            </div>
            )}

            {/* Footer Actions */}
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    toggleSolvePenalty(selectedSolveDetail.record.id, "+2")
                  }
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition ${
                    selectedSolveDetail.record.penalty === "+2"
                      ? "border-amber-500 bg-amber-500/15 text-amber-500"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  +2
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleSolvePenalty(selectedSolveDetail.record.id, "DNF")
                  }
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition ${
                    selectedSolveDetail.record.penalty === "DNF"
                      ? "border-red-500 bg-red-500/15 text-red-500"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  DNF
                </button>
              </div>

              <button
                type="button"
                onClick={() => deleteSolve(selectedSolveDetail.record.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/20"
              >
                <i className="fa-solid fa-trash-can" />
                Xóa lượt giải
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}