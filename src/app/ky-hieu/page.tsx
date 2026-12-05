"use client";

import React, { useMemo, useState } from "react";
import { NOTATION_CATEGORIES, NOTATION_ITEMS, NotationItem } from "@/data/notation";
import { TwistyCube } from "@/components/cfop/TwistyCube";
import { invertAlg } from "@/lib/solvers/cubeState";
import { PUZZLE_LIST, PUZZLE_META, PuzzleType } from "@/lib/puzzles/nxnCube";

export default function NotationPage() {
  const [puzzle, setPuzzle] = useState<PuzzleType>("3x3");
  const [selected, setSelected] = useState<NotationItem>(NOTATION_ITEMS[0]);
  const [replayKey, setReplayKey] = useState(0);

  const visibleCategories = useMemo(
    () => NOTATION_CATEGORIES.filter((c) => c.puzzles.includes(puzzle)),
    [puzzle]
  );

  const visibleItems = useMemo(
    () =>
      NOTATION_ITEMS.filter(
        (i) =>
          visibleCategories.some((c) => c.id === i.category) &&
          (!i.puzzles || i.puzzles.includes(puzzle))
      ),
    [puzzle, visibleCategories]
  );

  const handlePuzzleChange = (nextPuzzle: PuzzleType) => {
    setPuzzle(nextPuzzle);
    const nextCats = NOTATION_CATEGORIES.filter((c) =>
      c.puzzles.includes(nextPuzzle)
    );
    const nextItems = NOTATION_ITEMS.filter(
      (i) =>
        nextCats.some((c) => c.id === i.category) &&
        (!i.puzzles || i.puzzles.includes(nextPuzzle))
    );
    if (!nextItems.some((i) => i.symbol === selected.symbol) && nextItems[0]) {
      setSelected(nextItems[0]);
    }
    setReplayKey((k) => k + 1);
  };

  const handleSelect = (item: NotationItem) => {
    setSelected(item);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="swiss-grid-bg min-h-[calc(100vh-3.5rem)] pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Ký hiệu Rubik 3D chuẩn WCA
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Chọn kích thước khối ({PUZZLE_META[puzzle].label}) và bấm vào ký hiệu để xem mô phỏng đúng số tầng trên 3D.
            </p>
          </div>

          {/* Puzzle Switcher (2x2 -> 6x6) */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
            {PUZZLE_LIST.map((p) => {
              const active = puzzle === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePuzzleChange(p)}
                  className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold transition-all ${
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {PUZZLE_META[p].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Notation Buttons */}
          <div className="space-y-6 lg:col-span-7">
            {visibleCategories.map((cat) => {
              const items = visibleItems.filter((i) => i.category === cat.id);
              if (items.length === 0) return null;
              return (
                <section
                  key={cat.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
                >
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {cat.label}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {cat.subtitle}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {items.map((item) => {
                      const active = selected.symbol === item.symbol;
                      return (
                        <button
                          key={item.symbol}
                          type="button"
                          onClick={() => handleSelect(item)}
                          className={`min-w-[52px] rounded-xl border px-3.5 py-2 font-mono text-sm font-bold transition-all ${
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {item.symbol}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Right: 3D Live Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 min-w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)] px-2 font-mono text-base font-bold text-[var(--accent-contrast)]">
                    {selected.symbol}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {selected.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Khối {PUZZLE_META[puzzle].label} · Tự động lặp lại
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplayKey((k) => k + 1)}
                  className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <i className="fa-solid fa-rotate-right mr-1.5" />
                  Phát lại
                </button>
              </div>

              <TwistyCube
                key={`${puzzle}-${selected.symbol}-${replayKey}`}
                size={PUZZLE_META[puzzle].size}
                alg={selected.symbol}
                setupAlg={invertAlg(selected.symbol)}
                autoPlay
                loop
                tempo={0.8}
                height={280}
              />

              <div className="mt-4 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 text-sm">
                <p className="text-[var(--text-primary)]">{selected.description}</p>
                {selected.fingertrick && (
                  <p className="text-xs text-emerald-500">
                    <i className="fa-solid fa-hand mr-1.5" />
                    Fingertrick: {selected.fingertrick}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
