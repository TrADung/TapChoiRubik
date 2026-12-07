"use client";

import React, { useState } from "react";
import {
  ORTEGA_FACE_CONCEPTS,
  ORTEGA_OLL_CASES,
  ORTEGA_PBL_CASES,
} from "@/data/puzzles/ortega2x2";
import { OrtegaCase } from "@/data/puzzles/types";
import { invertAlg } from "@/lib/solvers/cubeState";
import { TwistyCube } from "../cfop/TwistyCube";

type OrtegaStage = "face" | "oll" | "pbl";

function OrtegaSvg2D({ item }: { item: OrtegaCase }) {
  if (item.stage === "oll" && item.topMask && item.sideMask) {
    // 2x2 OLL SVG (100x100)
    const [tl, tr, bl, br] = item.topMask;
    const [bL, bR, rT, rB, fR, fL, lB, lT] = item.sideMask;
    const yellow = "#FFD500";
    const dark = "#33363F";
    const stroke = "#09090B";
    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label={item.code}>
        {/* Top 2x2 */}
        <rect x="20" y="20" width="28" height="28" rx="2.5" fill={tl ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="52" y="20" width="28" height="28" rx="2.5" fill={tr ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="20" y="52" width="28" height="28" rx="2.5" fill={bl ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="52" y="52" width="28" height="28" rx="2.5" fill={br ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        {/* Side bars */}
        <rect x="22" y="8" width="24" height="7" rx="2.5" fill={bL ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="54" y="8" width="24" height="7" rx="2.5" fill={bR ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="85" y="22" width="7" height="24" rx="2.5" fill={rT ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="85" y="54" width="7" height="24" rx="2.5" fill={rB ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="54" y="85" width="24" height="7" rx="2.5" fill={fR ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="22" y="85" width="24" height="7" rx="2.5" fill={fL ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="8" y="54" width="7" height="24" rx="2.5" fill={lB ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
        <rect x="8" y="22" width="7" height="24" rx="2.5" fill={lT ? yellow : dark} stroke={stroke} strokeWidth="1.8" />
      </svg>
    );
  }

  if (item.stage === "pbl" && item.pblPattern) {
    const renderLayerBar = (
      mode: "adj" | "diag" | "solved",
      y: number,
      label: string
    ) => {
      const color =
        mode === "solved" ? "#10B981" : mode === "adj" ? "#3B82F6" : "#F59E0B";
      const text =
        mode === "solved" ? "Đã xong" : mode === "adj" ? "Thanh 2 ô (F)" : "Đổi chéo";
      return (
        <g>
          <text x="8" y={y + 11} fontSize="8" fill="#A1A1AA" fontWeight="600">
            {label}
          </text>
          <rect x="40" y={y} width="24" height="16" rx="2.5" fill={mode === "adj" ? color : "#33363F"} stroke={color} strokeWidth="1.8" />
          <rect x="68" y={y} width="24" height="16" rx="2.5" fill={mode === "adj" ? color : "#33363F"} stroke={color} strokeWidth="1.8" />
          {mode === "solved" && (
            <>
              <rect x="40" y={y} width="24" height="16" rx="2.5" fill="#10B981" stroke="#09090B" strokeWidth="1.8" />
              <rect x="68" y={y} width="24" height="16" rx="2.5" fill="#10B981" stroke="#09090B" strokeWidth="1.8" />
            </>
          )}
          <text x="66" y={y + 27} textAnchor="middle" fontSize="8" fill={color} fontWeight="700">
            {text}
          </text>
        </g>
      );
    };

    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label={item.code}>
        {renderLayerBar(item.pblPattern.top, 12, "Trên")}
        <line x1="10" y1="50" x2="90" y2="50" stroke="#3F3F46" strokeDasharray="3 3" />
        {renderLayerBar(item.pblPattern.bottom, 58, "Dưới")}
      </svg>
    );
  }

  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
      <i className="fa-solid fa-layer-group text-2xl text-emerald-500" />
    </div>
  );
}

export function Ortega2x2Browser() {
  const [stage, setStage] = useState<OrtegaStage>("oll");
  const [modalItem, setModalItem] = useState<OrtegaCase | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items =
    stage === "face"
      ? ORTEGA_FACE_CONCEPTS
      : stage === "oll"
        ? ORTEGA_OLL_CASES
        : ORTEGA_PBL_CASES;

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="mt-6">
      {/* Sub-stage switcher */}
      <div className="flex flex-col items-center gap-3">
        <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5">
          {[
            { id: "face" as const, label: "1. Face (Tạo 1 mặt)", count: "2 kỹ thuật" },
            { id: "oll" as const, label: "2. OLL (Mặt đối diện)", count: "7 trường hợp" },
            { id: "pbl" as const, label: "3. PBL (Hoán vị 2 tầng)", count: "5 trường hợp" },
          ].map((s) => {
            const active = stage === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStage(s.id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{s.label}</span>
                <span
                  className={`hidden rounded-md px-1.5 py-0.5 text-[10px] sm:inline ${
                    active
                      ? "bg-[var(--accent-contrast)]/15 text-[var(--accent-contrast)]"
                      : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  }`}
                >
                  {s.count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-xs text-[var(--text-secondary)]">
          Phương pháp <strong className="text-[var(--text-primary)]">Ortega (2×2×2)</strong>: Giải nhanh dưới 4 giây chỉ với 12 công thức!
        </p>
      </div>

      {/* Cards Grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[var(--border-strong)]"
          >
            <div className="flex items-start gap-3.5">
              <OrtegaSvg2D item={item} />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-500">
                  {item.code}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                  {item.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.description}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2">
                <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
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

              <button
                type="button"
                onClick={() => setModalItem(item)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:opacity-90"
              >
                <i className="fa-solid fa-cube" />
                <span>Xem mô phỏng 3D (2×2×2)</span>
              </button>
            </div>
          </div>
        ))}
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
              key={`2x2-${modalItem.id}`}
              size={2}
              alg={modalItem.alg}
              setupAlg={invertAlg(modalItem.alg)}
              stickering={modalItem.stage === "oll" ? "OLL" : "full"}
              orientation="cfop"
              height={240}
            />

            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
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
