"use client";

import React, { useState } from "react";
import {
  BIG_CUBE_CASES_5X5_6X6,
  CUBE4X4_CASES,
  CUBE4X4_STEPS,
  INNER_NOTATION_GUIDE,
} from "@/data/puzzles/bigCubes";
import { BigCubeCase } from "@/data/puzzles/types";
import { invertAlg } from "@/lib/solvers/cubeState";
import { TwistyCube } from "../cfop/TwistyCube";
import { BigCubeSvg2D } from "./BigCubeSvg2D";

interface BigCubesBrowserProps {
  puzzle: "4x4" | "5x5" | "6x6";
}

export function BigCubesBrowser({ puzzle }: BigCubesBrowserProps) {
  const [modalItem, setModalItem] = useState<BigCubeCase | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cases =
    puzzle === "4x4"
      ? CUBE4X4_CASES
      : BIG_CUBE_CASES_5X5_6X6.filter((c) => c.puzzle === puzzle);

  const cubeSize = puzzle === "4x4" ? 4 : puzzle === "5x5" ? 5 : 6;

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="mt-6 space-y-6">
      {/* 4x4 Reduction & Yau Steps */}
      {puzzle === "4x4" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Quy trình giải 4×4×4 (Reduction &amp; Yau)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Đưa 4×4 về trạng thái như 3×3: 6 tâm → 12 cặp cạnh → Giải 3×3 → Xử lý Parity.
              </p>
            </div>
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-500">
              Chuẩn thi đấu WCA
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CUBE4X4_STEPS.map((step) => (
              <div
                key={step.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary)] font-mono text-xs font-bold text-[var(--accent-contrast)]">
                      {step.stepNumber}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs font-medium text-emerald-500">
                    {step.subtitle}
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {step.details.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <i className="fa-solid fa-angle-right mt-1 text-[10px] text-[var(--text-muted)]" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-[11px] text-[var(--text-muted)]">
                  <strong className="text-[var(--text-primary)]">Mẹo: </strong>
                  {step.keyTip}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5x5 & 6x6 Inner Layer Notation Guide */}
      {(puzzle === "5x5" || puzzle === "6x6") && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="mb-3">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Giải thích ký hiệu xoay lớp trong ({puzzle === "5x5" ? "5×5×5" : "6×6×6"} Big Cubes)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Phương pháp <strong className="text-[var(--text-primary)]">Reduction / Freeslice</strong>: Giải 6 tâm → Ghép 12 cụm cạnh → Giải như 3×3.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INNER_NOTATION_GUIDE.map((item) => (
              <div
                key={item.symbol}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3"
              >
                <span className="inline-block rounded-md bg-[var(--accent-primary)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-contrast)]">
                  {item.symbol}
                </span>
                <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">
                  {item.meaning}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {item.example}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parity, L2C & L2E Algorithm Cards */}
      <div>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Bảng công thức {puzzle === "4x4" ? "Parity & Last 2 Edges (4×4)" : `L2C, L2E & Parity (${puzzle})`}
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {cases.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[var(--border-strong)]"
            >
              <div className="flex items-start gap-3.5">
                <BigCubeSvg2D diagram={item.diagram} puzzle={puzzle} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-emerald-500">
                      {item.category}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {item.code}
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                    {item.name}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                    <strong className="text-[var(--text-primary)]">Nhận diện: </strong>
                    {item.recognition}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2.5">
                  <span className="font-mono text-xs font-bold leading-relaxed text-[var(--text-primary)]">
                    {item.alg}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.alg)}
                    className="shrink-0 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    title="Chép công thức"
                  >
                    <i
                      className={
                        copiedId === item.id
                          ? "fa-solid fa-check text-emerald-500"
                          : "fa-solid fa-copy"
                      }
                    />
                  </button>
                </div>

                {item.altAlgs && item.altAlgs.length > 0 && (
                  <div className="rounded-lg border border-[var(--border-subtle)]/70 bg-[var(--bg-elevated)]/30 px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-muted)]">Biến thể: </span>
                    <span className="font-mono">{item.altAlgs[0]}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setModalItem(item)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:opacity-90"
                >
                  <i className="fa-solid fa-cube" />
                  <span>Xem mô phỏng 3D ({puzzle})</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3D Modal */}
      {modalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setModalItem(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-bold text-emerald-500">
                  {modalItem.code}
                </span>
                <h3 className="mt-1 text-base font-bold text-[var(--text-primary)]">
                  {modalItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]"
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <TwistyCube
              key={`${puzzle}-${modalItem.id}`}
              size={cubeSize}
              alg={modalItem.alg}
              setupAlg={invertAlg(modalItem.alg)}
              orientation="cfop"
              height={250}
            />

            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-mono text-xs font-bold leading-relaxed text-[var(--text-primary)] sm:text-sm">
                {modalItem.alg}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {modalItem.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
