"use client";

import React, { useMemo, useState } from "react";
import { FaceKey, WCA_COLORS } from "@/lib/colors";
import { matchOll, matchPll } from "@/lib/solvers/llMatcher";
import { ColorPalette } from "./ColorPalette";
import { CaseModal3D } from "../cfop/CaseModal3D";
import { CfopCase } from "@/data/cfop/types";

export function LastLayerPainter() {
  const [mode, setMode] = useState<"oll" | "pll">("oll");
  const [activeColor, setActiveColor] = useState<FaceKey>("U");
  const [uFace, setUFace] = useState<FaceKey[]>(() => {
    const arr: FaceKey[] = Array(9).fill("X");
    arr[4] = "U";
    return arr;
  });
  // F0,F1,F2, R0,R1,R2, B0,B1,B2, L0,L1,L2
  const [side12, setSide12] = useState<FaceKey[]>(() =>
    Array(12).fill("F")
  );
  const [modalCase, setModalCase] = useState<CfopCase | null>(null);

  const matchResult = useMemo(() => {
    if (mode === "oll") {
      return matchOll(uFace, side12, "U");
    }
    return matchPll(side12);
  }, [mode, uFace, side12]);

  const paintU = (idx: number) => {
    if (idx === 4) return;
    setUFace((prev) => {
      const next = [...prev];
      if (mode === "oll") {
        next[idx] = next[idx] === "U" ? "X" : "U";
      } else {
        next[idx] = activeColor;
      }
      return next;
    });
  };

  const paintSide = (idx: number) => {
    setSide12((prev) => {
      const next = [...prev];
      if (mode === "oll") {
        next[idx] = next[idx] === "U" ? "X" : "U";
      } else {
        next[idx] = activeColor;
      }
      return next;
    });
  };

  const switchMode = (nextMode: "oll" | "pll") => {
    setMode(nextMode);
    if (nextMode === "oll") {
      setActiveColor("U");
      const u: FaceKey[] = Array(9).fill("X");
      u[4] = "U";
      setUFace(u);
      setSide12(Array(12).fill("X"));
    } else {
      setActiveColor("F");
      setUFace(Array(9).fill("U"));
      setSide12(["F", "F", "F", "R", "R", "R", "B", "B", "B", "L", "L", "L"]);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Vẽ nhanh tầng trên (OLL / PLL Matcher)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {mode === "oll"
                ? "Chạm vào ô mặt trên hoặc thanh viền để bật/tắt màu Vàng."
                : "Chọn màu và chạm vào 12 thanh viền xung quanh để nhận diện PLL."}
            </p>
          </div>
          <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => switchMode("oll")}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                mode === "oll"
                  ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              OLL
            </button>
            <button
              type="button"
              onClick={() => switchMode("pll")}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                mode === "pll"
                  ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              PLL
            </button>
          </div>
        </div>

        {mode === "pll" && (
          <div className="mt-4">
            <ColorPalette
              activeColor={activeColor}
              onSelect={setActiveColor}
              allowed={["F", "R", "B", "L"]}
            />
          </div>
        )}

        {/* Interactive Top Layer Grid + 12 side bars */}
        <div className="mt-6 flex flex-col items-center">
          {/* Back bar (B2, B1, B0) */}
          <div className="mb-1.5 flex gap-1.5">
            {[8, 7, 6].map((sIdx) => (
              <button
                key={`b-${sIdx}`}
                type="button"
                onClick={() => paintSide(sIdx)}
                className="h-4 w-12 rounded-sm border border-black/30 transition hover:scale-105"
                style={{ backgroundColor: WCA_COLORS[side12[sIdx]].hex }}
                aria-label={`Back ${sIdx}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Left bar (L0, L1, L2) */}
            <div className="flex flex-col gap-1.5">
              {[9, 10, 11].map((sIdx) => (
                <button
                  key={`l-${sIdx}`}
                  type="button"
                  onClick={() => paintSide(sIdx)}
                  className="h-12 w-4 rounded-sm border border-black/30 transition hover:scale-105"
                  style={{ backgroundColor: WCA_COLORS[side12[sIdx]].hex }}
                  aria-label={`Left ${sIdx}`}
                />
              ))}
            </div>

            {/* 3x3 U Face */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2">
              {uFace.map((col, idx) => (
                <button
                  key={`u-${idx}`}
                  type="button"
                  disabled={idx === 4}
                  onClick={() => paintU(idx)}
                  className={`h-12 w-12 rounded-lg border border-black/30 transition ${
                    idx === 4 ? "cursor-default" : "cursor-pointer hover:scale-105"
                  }`}
                  style={{
                    backgroundColor:
                      mode === "oll"
                        ? col === "U"
                          ? WCA_COLORS.U.hex
                          : WCA_COLORS.X.hex
                        : WCA_COLORS.U.hex,
                  }}
                  aria-label={`U ${idx}`}
                />
              ))}
            </div>

            {/* Right bar (R2, R1, R0) */}
            <div className="flex flex-col gap-1.5">
              {[5, 4, 3].map((sIdx) => (
                <button
                  key={`r-${sIdx}`}
                  type="button"
                  onClick={() => paintSide(sIdx)}
                  className="h-12 w-4 rounded-sm border border-black/30 transition hover:scale-105"
                  style={{ backgroundColor: WCA_COLORS[side12[sIdx]].hex }}
                  aria-label={`Right ${sIdx}`}
                />
              ))}
            </div>
          </div>

          {/* Front bar (F0, F1, F2) */}
          <div className="mt-1.5 flex gap-1.5">
            {[0, 1, 2].map((sIdx) => (
              <button
                key={`f-${sIdx}`}
                type="button"
                onClick={() => paintSide(sIdx)}
                className="h-4 w-12 rounded-sm border border-black/30 transition hover:scale-105"
                style={{ backgroundColor: WCA_COLORS[side12[sIdx]].hex }}
                aria-label={`Front ${sIdx}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right: Match Output */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Nhận diện {mode.toUpperCase()} tức thì
          </h3>

          {!matchResult ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center">
              <i className="fa-solid fa-wand-magic-sparkles mb-2 text-xl text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Chưa khớp trường hợp {mode.toUpperCase()} nào
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tiếp tục tô đúng số lượng ô Vàng (với OLL) hoặc 12 thanh màu viền (với PLL).
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-bold text-emerald-500">
                    {matchResult.caseItem.code}
                  </span>
                  {matchResult.auf && (
                    <span className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-xs">
                      AUF: {matchResult.auf}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                  {matchResult.caseItem.name}
                </p>
                <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-sm font-bold text-[var(--text-primary)]">
                  {matchResult.auf ? `${matchResult.auf} ` : ""}
                  {matchResult.caseItem.alg}
                </div>
                <button
                  type="button"
                  onClick={() => setModalCase(matchResult.caseItem)}
                  className="mt-3 w-full rounded-xl bg-[var(--accent-primary)] py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:opacity-90"
                >
                  <i className="fa-solid fa-cube mr-1.5" />
                  Xem mô phỏng 3D
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <CaseModal3D
        key={modalCase?.id ?? "closed"}
        item={modalCase}
        onClose={() => setModalCase(null)}
      />
    </div>
  );
}
