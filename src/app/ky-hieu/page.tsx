"use client";

import React, { useState } from "react";
import { NOTATION_CATEGORIES, NOTATION_ITEMS, NotationItem } from "@/data/notation";
import { TwistyCube } from "@/components/cfop/TwistyCube";
import { invertAlg } from "@/lib/solvers/cubeState";

export default function NotationPage() {
  const [selected, setSelected] = useState<NotationItem>(NOTATION_ITEMS[0]);
  const [replayKey, setReplayKey] = useState(0);

  const handleSelect = (item: NotationItem) => {
    setSelected(item);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="swiss-grid-bg min-h-[calc(100vh-3.5rem)] pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Ký hiệu Rubik 3D chuẩn WCA
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Bấm vào bất kỳ ký hiệu nào để xem mô hình 3D tự động thực hiện động tác đó.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Notation Buttons */}
          <div className="space-y-6 lg:col-span-7">
            {NOTATION_CATEGORIES.map((cat) => {
              const items = NOTATION_ITEMS.filter((i) => i.category === cat.id);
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
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)] font-mono text-lg font-bold text-[var(--accent-contrast)]">
                    {selected.symbol}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {selected.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Tự động lặp lại động tác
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
                key={`${selected.symbol}-${replayKey}`}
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
