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
import {
  BigCubeHintResult,
  TwoByTwoHintResult,
  analyzeBigCubeScramble,
  solve2x2Hint,
} from "@/lib/solvers/puzzleHintSolver";
import { ScrambleNet2D } from "./ScrambleNet2D";
import { OrientationGuide } from "@/components/common/OrientationGuide";
import { TwistyCube } from "@/components/cfop/TwistyCube";
import {
  PUZZLE_LIST,
  PUZZLE_META,
  PuzzleType,
  generateWcaPuzzleScramble,
} from "@/lib/puzzles/nxnCube";
import { StackmatStatus, useStackmat } from "@/lib/timer/stackmat";

type TimerPhase = "idle" | "inspecting" | "holding" | "ready" | "running";
type TimerPuzzleType = PuzzleType | "pyraminx" | "megaminx";

const TIMER_PUZZLE_LIST: TimerPuzzleType[] = [
  ...PUZZLE_LIST,
  "pyraminx",
  "megaminx",
];

const TIMER_PUZZLE_META: Record<
  TimerPuzzleType,
  { id: TimerPuzzleType; label: string; shortLabel: string }
> = {
  "2x2": { id: "2x2", label: PUZZLE_META["2x2"].label, shortLabel: "2x2" },
  "3x3": { id: "3x3", label: PUZZLE_META["3x3"].label, shortLabel: "3x3" },
  "4x4": { id: "4x4", label: PUZZLE_META["4x4"].label, shortLabel: "4x4" },
  "5x5": { id: "5x5", label: PUZZLE_META["5x5"].label, shortLabel: "5x5" },
  "6x6": { id: "6x6", label: PUZZLE_META["6x6"].label, shortLabel: "6x6" },
  pyraminx: { id: "pyraminx", label: "Pyraminx", shortLabel: "Pyra" },
  megaminx: { id: "megaminx", label: "Megaminx", shortLabel: "Mega" },
};

function isNxNPuzzle(p: TimerPuzzleType): p is PuzzleType {
  return p !== "pyraminx" && p !== "megaminx";
}

function generatePyraminxScramble(): string {
  const faces = ["U", "L", "R", "B"] as const;
  const mods = ["", "'"] as const;
  const body: string[] = [];
  let last = "";
  for (let i = 0; i < 11; i++) {
    let f = faces[Math.floor(Math.random() * faces.length)];
    while (f === last) {
      f = faces[Math.floor(Math.random() * faces.length)];
    }
    last = f;
    body.push(f + mods[Math.floor(Math.random() * mods.length)]);
  }
  const tips = ["u", "l", "r", "b"] as const;
  const tipMoves: string[] = [];
  for (const t of tips) {
    const r = Math.floor(Math.random() * 3); // 0: skip, 1: cw, 2: ccw
    if (r === 1) tipMoves.push(t);
    else if (r === 2) tipMoves.push(`${t}'`);
  }
  return [...body, ...tipMoves].join(" ");
}

function generateMegaminxScramble(): string {
  const lines: string[] = [];
  for (let row = 0; row < 7; row++) {
    const moves: string[] = [];
    for (let col = 0; col < 10; col++) {
      const axis = col % 2 === 0 ? "R" : "D";
      const dir = Math.random() < 0.5 ? "++" : "--";
      moves.push(`${axis}${dir}`);
    }
    moves.push(Math.random() < 0.5 ? "U" : "U'");
    lines.push(moves.join(" "));
  }
  return lines.join("\n");
}

async function generateTimerScramble(p: TimerPuzzleType): Promise<string> {
  if (p === "pyraminx") return generatePyraminxScramble();
  if (p === "megaminx") return generateMegaminxScramble();
  return generateWcaPuzzleScramble(p);
}

const STORAGE_KEY_BASE = "tapchoirubik-timer-solves-v1";
const PUZZLE_STORAGE_KEY = "tapchoirubik-timer-puzzle-v1";

function getStorageKey(puzzle: TimerPuzzleType): string {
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
  const [puzzle, setPuzzle] = useState<TimerPuzzleType>("3x3");
  const [solves, setSolves] = useState<SolveRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [scramble, setScramble] = useState<string>("");
  const [hintOpen, setHintOpen] = useState(false);
  const [hintSolution, setHintSolution] = useState<string>("");
  const [hint2x2, setHint2x2] = useState<TwoByTwoHintResult | null>(null);
  const [hintBigCube, setHintBigCube] = useState<BigCubeHintResult | null>(null);
  const [show2x2_3D, setShow2x2_3D] = useState(false);
  const [copiedScramble, setCopiedScramble] = useState(false);
  const [copiedHint, setCopiedHint] = useState(false);
  const [stackmatHelpOpen, setStackmatHelpOpen] = useState(false);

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
    let initialPuzzle: TimerPuzzleType = "3x3";
    try {
      const savedPuzzle = localStorage.getItem(
        PUZZLE_STORAGE_KEY,
      ) as TimerPuzzleType | null;
      if (savedPuzzle && TIMER_PUZZLE_LIST.includes(savedPuzzle)) {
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
    generateTimerScramble(initialPuzzle).then((s) => {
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
    async (targetPuzzle?: TimerPuzzleType) => {
      const activePuzzle = targetPuzzle ?? puzzle;
      setHintOpen(false);
      setHintSolution("");
      setHint2x2(null);
      setHintBigCube(null);
      setShow2x2_3D(false);
      const next = await generateTimerScramble(activePuzzle);
      setScramble(next);
    },
    [puzzle],
  );

  const switchPuzzle = useCallback(
    (nextPuzzle: TimerPuzzleType) => {
      if (nextPuzzle === puzzle || phaseRef.current === "running") return;
      setPuzzle(nextPuzzle);
      setElapsedMs(0);
      setPbBadge(null);
      setSelectedSolveId(null);
      setHintOpen(false);
      setHintSolution("");
      setHint2x2(null);
      setHintBigCube(null);
      setShow2x2_3D(false);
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
    if (!isNxNPuzzle(puzzle)) return;
    if (hintOpen) {
      setHintOpen(false);
      return;
    }
    if (!scramble.trim()) return;
    try {
      if (puzzle === "2x2") {
        setHint2x2(solve2x2Hint(scramble));
        setHintSolution("");
        setHintBigCube(null);
      } else if (puzzle === "3x3") {
        const sol = solveFromScramble(scramble);
        setHintSolution(sol || "(Đã giải sẵn)");
        setHint2x2(null);
        setHintBigCube(null);
      } else {
        const sz = PUZZLE_META[puzzle].size as 4 | 5 | 6;
        setHintBigCube(analyzeBigCubeScramble(scramble, sz));
        setHintSolution("");
        setHint2x2(null);
      }
    } catch {
      setHintSolution("Không thể tính lời giải cho scramble này.");
      setHint2x2(null);
      setHintBigCube(null);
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

  const recordSolve = useCallback(
    (finalMs: number) => {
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
    },
    [inspectionEnabled, scramble, refreshScramble],
  );

  const hasStartedRunRef = useRef<boolean>(false);
  const lastSavedTimeRef = useRef<number | null>(null);
  const prevTimeMsRef = useRef<number>(0);
  const lastLoggedRef = useRef<{ status: string; timeMs: number }>({
    status: "",
    timeMs: -1,
  });
  const recordSolveRef = useRef<(finalMs: number) => void>(() => {});
  useEffect(() => {
    recordSolveRef.current = recordSolve;
  }, [recordSolve]);

  const stackmat = useStackmat({
    onPacket: ({ rawStatus, timeMs, isRunning }) => {
      if (
        rawStatus !== lastLoggedRef.current.status ||
        timeMs !== lastLoggedRef.current.timeMs
      ) {
        lastLoggedRef.current = { status: rawStatus, timeMs };
        console.log("[Stackmat]", {
          status: rawStatus,
          timeMs,
          hasStarted: hasStartedRunRef.current,
        });
      }

      // 1. Nếu timeMs === 0 (đang Reset / Idle / Ready)
      if (timeMs === 0) {
        if (rawStatus === "A") {
          lastSavedTimeRef.current = null;
          hasStartedRunRef.current = false;
          setPbBadge(null);
          setElapsedMs(0);
          setPhase("ready");
          phaseRef.current = "ready";
        } else if (rawStatus === "I") {
          // Bấm Reset sau khi giải xong: giữ nguyên thời gian đang hiển thị
          hasStartedRunRef.current = false;
          setPhase("idle");
          phaseRef.current = "idle";
        } else {
          hasStartedRunRef.current = false;
          setPhase("idle");
          phaseRef.current = "idle";
        }
        prevTimeMsRef.current = timeMs;
        return;
      }

      // 2. Nếu timeMs đang tăng lên -> đang chạy
      if (timeMs > prevTimeMsRef.current && prevTimeMsRef.current >= 0) {
        if (!hasStartedRunRef.current) {
          setPbBadge(null);
        }
        hasStartedRunRef.current = true;
        setElapsedMs(timeMs);
        setPhase("running");
        phaseRef.current = "running";
        prevTimeMsRef.current = timeMs;
        return;
      }

      // 3. Nếu đồng hồ DỪNG (!isRunning hoặc nhận lặp lại cùng 1 timeMs > 0 sau khi đã chạy)
      if (
        (!isRunning || timeMs === prevTimeMsRef.current) &&
        hasStartedRunRef.current &&
        timeMs !== lastSavedTimeRef.current
      ) {
        hasStartedRunRef.current = false;
        lastSavedTimeRef.current = timeMs;
        setElapsedMs(timeMs);
        setPhase("idle");
        phaseRef.current = "idle";
        recordSolveRef.current(timeMs);
      }

      prevTimeMsRef.current = timeMs;
    },
  });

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

    recordSolve(finalMs);
  }, [recordSolve]);

  const beginHold = useCallback(() => {
    if (stackmat.enabled) return;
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
  }, [inspectionEnabled, stopTimer, stackmat.enabled]);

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
      if (e.key === "Escape") {
        if (stackmatHelpOpen) {
          setStackmatHelpOpen(false);
          return;
        }
        if (selectedSolveId) {
          setSelectedSolveId(null);
          return;
        }
      }

      // Không kích hoạt đồng hồ khi đang mở modal, đang gõ input, hoặc đang bật Stackmat vật lý
      if (
        stackmat.enabled ||
        stackmatHelpOpen ||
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
      if (stackmat.enabled || stackmatHelpOpen || selectedSolveId) return;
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
  }, [beginHold, endHold, stopTimer, selectedSolveId, stackmat.enabled, stackmatHelpOpen]);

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

  const stackmatBadge = useMemo((): {
    label: string;
    tone: string;
    dot: string;
  } | null => {
    if (!stackmat.enabled && stackmat.status !== "error") return null;
    const map: Record<
      Exclude<StackmatStatus, "disconnected">,
      { label: string; tone: string; dot: string }
    > = {
      waiting: {
        label: "Đang chờ tín hiệu…",
        tone: "border-amber-500/40 bg-amber-500/10 text-amber-400",
        dot: "bg-amber-400 animate-pulse",
      },
      idle: {
        label: "Đã kết nối",
        tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
        dot: "bg-emerald-400",
      },
      hand: {
        label: "Đặt 1 tay…",
        tone: "border-amber-500/40 bg-amber-500/10 text-amber-400",
        dot: "bg-amber-400",
      },
      ready: {
        label: "Sẵn sàng (2 tay)",
        tone: "border-emerald-500/50 bg-emerald-500/15 text-emerald-400",
        dot: "bg-emerald-400 animate-ping",
      },
      running: {
        label: "Đang chạy",
        tone: "border-sky-500/50 bg-sky-500/15 text-sky-400",
        dot: "bg-sky-400 animate-pulse",
      },
      stopped: {
        label: "Đã dừng",
        tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
        dot: "bg-emerald-400",
      },
      lost: {
        label: "Mất tín hiệu",
        tone: "border-red-500/40 bg-red-500/10 text-red-400",
        dot: "bg-red-400",
      },
      error: {
        label: "Lỗi Micro",
        tone: "border-red-500/40 bg-red-500/10 text-red-400",
        dot: "bg-red-400",
      },
    };
    return stackmat.status === "disconnected" ? null : map[stackmat.status];
  }, [stackmat.enabled, stackmat.status]);

  const timerColorClass = stackmat.enabled
    ? stackmat.status === "ready"
      ? "text-emerald-500"
      : stackmat.status === "hand"
        ? "text-amber-500"
        : "text-[var(--text-primary)]"
    : phase === "holding"
      ? "text-red-500"
      : phase === "ready"
        ? "text-emerald-500"
        : phase === "inspecting"
          ? inspectionLeft <= 3
            ? "text-amber-500"
            : "text-sky-400"
          : "text-[var(--text-primary)]";

  const mainDisplay = stackmat.enabled
    ? stackmat.status === "ready"
      ? formatTime(0)
      : elapsedMs > 0
        ? formatTime(elapsedMs)
        : solves.length > 0
          ? formatSolve(solves[0])
          : formatTime(0)
    : phase === "inspecting"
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

  const nxnSize = isNxNPuzzle(puzzle) ? PUZZLE_META[puzzle].size : null;
  const scrambleTextClass =
    puzzle === "megaminx"
      ? "mt-1.5 max-h-[115px] overflow-y-auto whitespace-pre-line font-mono text-[11px] font-semibold leading-snug tracking-wide text-[var(--text-primary)] sm:max-h-none sm:text-xs"
      : puzzle === "6x6" || puzzle === "5x5"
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
                Thống kê Session · {TIMER_PUZZLE_META[puzzle].shortLabel}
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
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-0.5">
                {TIMER_PUZZLE_LIST.map((p) => {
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
                      {TIMER_PUZZLE_META[p].shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <span className="hidden sm:inline">WCA {TIMER_PUZZLE_META[puzzle].label}</span>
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

            {/* Solution Hint Button (2x2 -> 6x6), Stackmat 3.5mm & Desktop 15s WCA */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:mt-3">
              {isNxNPuzzle(puzzle) && (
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

              {/* Kết nối Timer vật lý (QiYi Aurora / Stackmat 3.5mm) */}
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => stackmat.toggle()}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold transition sm:py-1.5 ${
                    stackmat.enabled
                      ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-400"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <i
                    className={`fa-solid ${
                      stackmat.enabled ? "fa-microphone" : "fa-plug"
                    }`}
                  />
                  <span>
                    {stackmat.enabled
                      ? "Đang bật Timer vật lý"
                      : "Kết nối Timer vật lý"}
                  </span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setStackmatHelpOpen(true)}
                  title="Hướng dẫn kết nối QiYi Aurora Timer / Stackmat 3.5mm"
                  aria-label="Hướng dẫn kết nối Timer vật lý"
                  className="flex h-7 w-7 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:h-8 sm:w-8"
                >
                  ?
                </button>
              </div>

              {stackmatBadge && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${stackmatBadge.tone}`}
                >
                  <span className={`h-2 w-2 rounded-full ${stackmatBadge.dot}`} />
                  {stackmatBadge.label}
                </span>
              )}
            </div>

            {stackmat.errorMessage && (
              <p className="mt-2 text-xs font-medium text-red-400">
                <i className="fa-solid fa-circle-exclamation mr-1" />
                {stackmat.errorMessage}
              </p>
            )}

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

            {hintOpen && puzzle === "2x2" && hint2x2 && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="mt-3 w-full space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left"
              >
                {/* Optimal 2x2 */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      <i className="fa-solid fa-wand-magic-sparkles mr-1.5" />
                      Lời giải tối ưu 2×2 ({hint2x2.optimalMoves} bước HTM):
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShow2x2_3D((v) => !v)}
                        className="rounded-md border border-amber-400/30 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/30"
                      >
                        <i className="fa-solid fa-cube mr-1" />
                        {show2x2_3D ? "Ẩn 3D" : "Xem 3D"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(hint2x2.optimalAlg);
                          setCopiedHint(true);
                          setTimeout(() => setCopiedHint(false), 1200);
                        }}
                        className="rounded-md border border-amber-400/20 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300 transition hover:bg-amber-500/20"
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
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                    {hint2x2.optimalAlg}
                  </p>
                </div>

                {show2x2_3D && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2">
                    <TwistyCube
                      key={`timer-2x2-${scramble}`}
                      size={2}
                      alg={hint2x2.optimalAlg === "(Đã giải sẵn)" ? "" : hint2x2.optimalAlg}
                      setupAlg={scramble}
                      orientation="wca"
                      height={190}
                    />
                  </div>
                )}

                {/* Ortega 3-step guide */}
                <div className="space-y-1.5 border-t border-amber-500/20 pt-2.5 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Gợi ý giải theo phương pháp Ortega (3 bước):
                  </p>
                  <div className="grid gap-1.5 sm:grid-cols-3">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                        <span
                          className="h-2.5 w-2.5 rounded-xs border border-black/30"
                          style={{ backgroundColor: hint2x2.ortega.faceColorHex }}
                        />
                        <span>1. Tạo mặt đáy ({hint2x2.ortega.faceColorName})</span>
                      </div>
                      <p className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {hint2x2.ortega.faceAlg}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        2. OLL · {hint2x2.ortega.ollName}
                      </div>
                      <p className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {hint2x2.ortega.ollAlg}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        3. PBL · {hint2x2.ortega.pblName}
                      </div>
                      <p className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {hint2x2.ortega.pblAlg}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {hintOpen && (puzzle === "4x4" || puzzle === "5x5" || puzzle === "6x6") && hintBigCube && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="mt-3 w-full space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-left text-xs"
              >
                {/* Direct Optimal / Inverse Solution + 3D */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      <i className="fa-solid fa-wand-magic-sparkles mr-1.5" />
                      Lời giải trực tiếp {hintBigCube.size}×{hintBigCube.size}×{hintBigCube.size} ({hintBigCube.directSolveMoves} bước):
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShow2x2_3D((v) => !v)}
                        className="rounded-md border border-amber-400/30 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/30"
                      >
                        <i className="fa-solid fa-cube mr-1" />
                        {show2x2_3D ? "Ẩn 3D" : "Xem 3D"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(hintBigCube.directSolveAlg);
                          setCopiedHint(true);
                          setTimeout(() => setCopiedHint(false), 1200);
                        }}
                        className="rounded-md border border-amber-400/20 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300 transition hover:bg-amber-500/20"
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
                  </div>
                  <p className="mt-1.5 font-mono text-xs font-semibold leading-relaxed tracking-wide text-[var(--text-primary)]">
                    {hintBigCube.directSolveAlg}
                  </p>
                </div>

                {show2x2_3D && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2">
                    <TwistyCube
                      key={`timer-big-${hintBigCube.size}-${scramble}`}
                      size={hintBigCube.size}
                      alg={hintBigCube.directSolveAlg === "(Đã giải sẵn)" ? "" : hintBigCube.directSolveAlg}
                      setupAlg={scramble}
                      orientation="wca"
                      height={210}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-amber-500/20 pt-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    <i className="fa-solid fa-layer-group mr-1.5" />
                    Lộ trình giải {hintBigCube.size}×{hintBigCube.size}×{hintBigCube.size} (Reduction / Yau)
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  {/* Stage 1: Centers */}
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/75 p-2.5">
                    <p className="text-[11px] font-bold text-emerald-500">
                      Giai đoạn 1 · Giải 6 mặt tâm
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      <span
                        className="mr-1 inline-block h-2.5 w-2.5 rounded-xs border border-black/30 align-middle"
                        style={{ backgroundColor: hintBigCube.bestCenter.colorHex }}
                      />
                      Tâm <strong className="text-[var(--text-primary)]">{hintBigCube.bestCenter.colorName}</strong> trên mặt{" "}
                      <strong className="text-[var(--text-primary)]">{hintBigCube.bestCenter.faceName}</strong> đã có sẵn{" "}
                      <strong className="text-emerald-500">
                        {hintBigCube.bestCenter.count}/{hintBigCube.bestCenter.total}
                      </strong>{" "}
                      viên — nên bắt đầu từ tâm này trước rồi làm tâm đối diện.
                    </p>
                  </div>

                  {/* Stage 2: Edge Pairing */}
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/75 p-2.5">
                    <p className="text-[11px] font-bold text-sky-400">
                      Giai đoạn 2 · Ghép 12 cạnh
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      Đã có sẵn{" "}
                      <strong className="text-sky-400">
                        {hintBigCube.pairedEdgesCount}/12
                      </strong>{" "}
                      cặp cạnh tự khớp hoàn chỉnh. Gợi ý ghép:{" "}
                      <strong className="text-[var(--text-primary)]">{hintBigCube.edgeMethod}</strong>.
                    </p>
                  </div>

                  {/* Stage 3: 3x3 & Parity */}
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/75 p-2.5">
                    <p className="text-[11px] font-bold text-amber-400">
                      Giai đoạn 3 · 3×3 &amp; Parity
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {hintBigCube.ollParityNote}
                    </p>
                  </div>
                </div>

                {/* Parity Formulas Reference */}
                <div className="grid gap-2 border-t border-amber-500/20 pt-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      {hintBigCube.size === 5 ? "L2E Parity (5×5)" : "OLL Parity (Lật 1 cạnh)"}
                      {hintBigCube.ollParityLikely ? " · Khả năng cao" : " · Dự phòng"}
                    </span>
                    <p className="mt-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                      {hintBigCube.ollParityAlg}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      PLL Parity ({hintBigCube.size}×{hintBigCube.size})
                    </span>
                    <p className="mt-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                      {hintBigCube.pllParityAlg}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                      {hintBigCube.pllParityNote}
                    </p>
                  </div>
                </div>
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
              {stackmat.enabled ? (
                <span>
                  Chế độ <strong className="text-emerald-400">Timer vật lý</strong> đang bật — Space &amp; chạm màn hình tạm khóa để tránh đè đồng hồ.
                </span>
              ) : (
                <>
                  Nhấn giữ{" "}
                  <kbd className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[11px]">
                    Space
                  </kbd>{" "}
                  hoặc chạm giữ màn hình để sẵn sàng (0.3s)
                </>
              )}
            </p>
          </div>

          {/* Mobile 2D Scramble Net at bottom edge (9:16 fit) */}
          {nxnSize !== null && (
            <div className="flex shrink-0 flex-col items-center pb-3 md:hidden">
              <div className="flex max-h-[110px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 px-2.5 py-2 shadow-xs">
                <ScrambleNet2D scramble={scramble} size={nxnSize} compact />
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right Scramble 2D Net – fixed to viewport on md+ screens */}
        {nxnSize !== null && (
          <div className="hidden md:block fixed bottom-5 right-5 z-30 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 p-3 shadow-lg backdrop-blur-sm">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              Sơ đồ Scramble ({TIMER_PUZZLE_META[puzzle].shortLabel})
            </p>
            <ScrambleNet2D scramble={scramble} size={nxnSize} />
          </div>
        )}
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
                <p className="mt-1.5 whitespace-pre-line rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 font-mono text-xs font-semibold leading-relaxed text-[var(--text-primary)]">
                  {selectedSolveDetail.record.scramble}
                </p>
              </div>

              {nxnSize !== null && (
                <div className="flex shrink-0 flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-2.5">
                  <ScrambleNet2D scramble={selectedSolveDetail.record.scramble} size={nxnSize} />
                </div>
              )}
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

      {/* Modal Hướng dẫn kết nối Timer vật lý (QiYi Aurora / Stackmat 3.5mm) */}
      {stackmatHelpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setStackmatHelpOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <i className="fa-solid fa-plug" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Kết nối Timer vật lý (3.5mm)
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    QiYi Aurora Timer · Chuẩn Stackmat RS-232 1200 baud
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStackmatHelpOpen(false)}
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                <i className="fa-solid fa-desktop mt-0.5 text-sky-400" />
                <div>
                  <strong className="text-[var(--text-primary)]">Trên PC / Laptop:</strong>{" "}
                  Cắm dây 3.5mm vào cổng Mic (hoặc jack combo tai nghe có mic), sau đó mở quyền{" "}
                  <strong className="text-[var(--text-primary)]">Micro</strong> cho trình duyệt.
                </div>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                <i className="fa-solid fa-mobile-screen mt-0.5 text-amber-400" />
                <div>
                  <strong className="text-[var(--text-primary)]">Trên điện thoại:</strong>{" "}
                  Dùng cáp chuyển Lightning / USB-C sang{" "}
                  <strong className="text-[var(--text-primary)]">TRRS 3.5mm có hỗ trợ đường Mic</strong>{" "}
                  (không dùng cáp chỉ có đường tai nghe).
                </div>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                <i className="fa-solid fa-power-off mt-0.5 text-emerald-400" />
                <div>
                  <strong className="text-[var(--text-primary)]">Kiểm tra phần cứng:</strong>{" "}
                  Nhớ bật nguồn và cắm chắc dây 3.5mm vào cổng Data của QiYi Aurora Timer.
                </div>
              </li>
            </ul>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setStackmatHelpOpen(false)}
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-bold text-[var(--accent-contrast)]"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}