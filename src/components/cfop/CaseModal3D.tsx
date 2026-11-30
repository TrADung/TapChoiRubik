"use client";

import React, { useState } from "react";
import { CfopCase } from "@/data/cfop/types";
import { invertAlg } from "@/lib/solvers/cubeState";
import { TwistyCube, StickeringMode } from "./TwistyCube";

interface CaseModal3DProps {
  item: CfopCase | null;
  onClose: () => void;
  overrideAlg?: string;
}

export function CaseModal3D({ item, onClose, overrideAlg }: CaseModal3DProps) {
  const [selectedAlg, setSelectedAlg] = useState<string>("");
  const [copied, setCopied] = useState<"setup" | "alg" | null>(null);

  if (!item) return null;

  const activeAlg = overrideAlg || selectedAlg || item.alg;
  const setupAlg = item.setupOverride ?? invertAlg(activeAlg);
  const allAlgs = [
    item.alg,
    ...(item.rotationlessAlg && item.rotationlessAlg !== item.alg
      ? [item.rotationlessAlg]
      : []),
    ...item.altAlgs.filter(
      (a) => a !== item.alg && a !== item.rotationlessAlg
    ),
  ];

  const stickering: StickeringMode =
    item.stage === "f2l"
      ? "F2L"
      : item.stage === "oll"
      ? "OLL"
      : item.stage === "pll"
      ? "PLL"
      : "Cross";

  const copyText = (text: string, which: "setup" | "alg") => {
    navigator.clipboard?.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Mô phỏng 3D ${item.code}`}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                {item.code}
              </span>
              {item.rotationless && (
                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-500">
                  Không xoay khối
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-base font-bold text-[var(--text-primary)]">
              {item.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* 3D Player */}
        <TwistyCube
          key={`${item.id}-${activeAlg}`}
          alg={activeAlg}
          setupAlg={setupAlg}
          stickering={stickering}
          height={250}
        />

        {/* Selected Algorithm Display */}
        <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Công thức giải
            </span>
            <button
              type="button"
              onClick={() => copyText(activeAlg, "alg")}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <i
                className={
                  copied === "alg"
                    ? "fa-solid fa-check text-emerald-500 mr-1"
                    : "fa-solid fa-copy mr-1"
                }
              />
              {copied === "alg" ? "Đã chép" : "Chép"}
            </button>
          </div>
          <p className="mt-1 font-mono text-base font-bold tracking-wide text-[var(--text-primary)]">
            {activeAlg}
          </p>
        </div>

        {/* Setup Formula */}
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2">
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Setup:{" "}
            </span>
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              {setupAlg}
            </span>
          </div>
          <button
            type="button"
            onClick={() => copyText(setupAlg, "setup")}
            title="Chép công thức Setup"
            className="shrink-0 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <i
              className={
                copied === "setup"
                  ? "fa-solid fa-check text-emerald-500"
                  : "fa-solid fa-copy"
              }
            />
          </button>
        </div>

        {/* Alternative Algs */}
        {allAlgs.length > 1 && !overrideAlg && (
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Công thức thay thế
            </p>
            <div className="flex flex-wrap gap-1.5">
              {allAlgs.map((alg) => {
                const isActive = alg === activeAlg;
                return (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => setSelectedAlg(alg)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs transition ${
                      isActive
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] font-semibold text-[var(--accent-contrast)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {alg}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
