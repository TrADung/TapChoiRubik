"use client";

import React, { useMemo, useState } from "react";
import { FaceKey, PALETTE_FACES, WCA_COLORS } from "@/lib/colors";
import {
  CubeFace,
  CubeState,
  applyAlg,
  getSolvedState,
  invertAlg,
  toFaceletString,
} from "@/lib/solvers/cubeState";
import { solveKociemba } from "@/lib/solvers/kociemba";
import { ColorPalette } from "./ColorPalette";
import { TwistyCube } from "../cfop/TwistyCube";

export function FullNetPainter() {
  const [activeColor, setActiveColor] = useState<FaceKey>("F");
  const [state, setState] = useState<CubeState>(() => getSolvedState());
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<FaceKey, number> = { U: 0, D: 0, F: 0, R: 0, B: 0, L: 0, X: 0 };
    (["U", "R", "F", "D", "L", "B"] as CubeFace[]).forEach((f) => {
      state[f].forEach((k) => {
        c[k] = (c[k] ?? 0) + 1;
      });
    });
    return c;
  }, [state]);

  const isValidCounts = PALETTE_FACES.every((f) => counts[f] === 9);

  const paintSticker = (face: CubeFace, idx: number) => {
    if (idx === 4) return; // keep centers fixed
    setState((prev) => {
      const next = { ...prev, [face]: [...prev[face]] };
      next[face][idx] = activeColor;
      return next;
    });
    setSolution(null);
    setError(null);
  };

  const handleSolve = () => {
    setError(null);
    if (!isValidCounts) {
      setError("Mỗi màu phải có đúng 9 ô trước khi giải.");
      return;
    }
    try {
      const facelets = toFaceletString(state);
      const sol = solveKociemba(facelets);
      setSolution(sol || "(Khối đã ở trạng thái giải sẵn)");
    } catch {
      setError(
        "Trạng thái khối không hợp lệ về mặt toán học (lỗi parity hoặc lật góc/cạnh). Hãy kiểm tra lại các ô màu."
      );
    }
  };

  const scrambleRandom = () => {
    const moves = ["R", "R'", "R2", "L", "L'", "U", "U'", "U2", "D", "D'", "F", "F'", "B", "B'"];
    const seq = Array.from({ length: 18 }, () => moves[Math.floor(Math.random() * moves.length)]).join(" ");
    setState(applyAlg(getSolvedState(), seq));
    setSolution(null);
    setError(null);
  };

  const renderFace = (face: CubeFace, label: string) => (
    <div className="flex flex-col items-center">
      <span className="mb-1 font-mono text-[10px] font-bold text-[var(--text-muted)]">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
        {state[face].map((col, idx) => (
          <button
            key={`${face}-${idx}`}
            type="button"
            disabled={idx === 4}
            onClick={() => paintSticker(face, idx)}
            className={`h-7 w-7 rounded-sm border border-black/30 transition sm:h-8 sm:w-8 ${
              idx === 4 ? "cursor-not-allowed" : "cursor-pointer hover:scale-105"
            }`}
            style={{ backgroundColor: WCA_COLORS[col].hex }}
            aria-label={`${face} ${idx}`}
          />
        ))}
      </div>
    </div>
  );

  const moveCount = solution && !solution.startsWith("(")
    ? solution.trim().split(/\s+/).length
    : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Vẽ toàn bộ 6 mặt (54 ô — Kociemba &lt; 20 bước)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Tô đủ 9 ô cho mỗi màu (6 tâm cố định) rồi bấm &ldquo;Tìm cách giải ngắn nhất&rdquo;.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={scrambleRandom}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <i className="fa-solid fa-shuffle mr-1.5" />
              Xáo trộn thử
            </button>
            <button
              type="button"
              onClick={() => {
                setState(getSolvedState());
                setSolution(null);
                setError(null);
              }}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <i className="fa-solid fa-rotate-left mr-1.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-4">
          <ColorPalette
            activeColor={activeColor}
            onSelect={setActiveColor}
            allowed={PALETTE_FACES}
            counts={counts}
          />
        </div>

        <div className="mt-5 flex flex-col items-center overflow-x-auto pb-2">
          <div className="grid grid-cols-4 gap-2">
            <div />
            {renderFace("U", "U (Vàng)")}
            <div />
            <div />
            {renderFace("L", "L (Cam)")}
            {renderFace("F", "F (Lá)")}
            {renderFace("R", "R (Đỏ)")}
            {renderFace("B", "B (Dương)")}
            <div />
            {renderFace("D", "D (Trắng)")}
            <div />
            <div />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleSolve}
            disabled={!isValidCounts}
            className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] shadow-xs transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <i className="fa-solid fa-bolt mr-2" />
            Tìm cách giải ngắn nhất
          </button>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Lời giải Kociemba Two-Phase
          </h3>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-400">
              <i className="fa-solid fa-triangle-exclamation mr-1.5" />
              {error}
            </div>
          )}

          {!solution && !error && (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center">
              <i className="fa-solid fa-cubes mb-2 text-xl text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Sẵn sàng giải khối 3x3
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tô màu hoặc bấm &ldquo;Xáo trộn thử&rdquo; rồi nhấn &ldquo;Tìm cách giải ngắn nhất&rdquo;.
              </p>
            </div>
          )}

          {solution && (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3.5">
                {moveCount > 0 && (
                  <span className="inline-block rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-500">
                    {moveCount} bước HTM
                  </span>
                )}
                <p className="mt-1.5 font-mono text-sm font-bold leading-relaxed text-[var(--text-primary)]">
                  {solution}
                </p>
              </div>

              {moveCount > 0 && (
                <TwistyCube
                  key={solution}
                  alg={solution}
                  setupAlg={invertAlg(solution)}
                  height={240}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
