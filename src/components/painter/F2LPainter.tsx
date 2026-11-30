"use client";

import React, { useMemo, useState } from "react";
import { FaceKey, WCA_COLORS } from "@/lib/colors";
import { CubeState, applyAlg, getSolvedState, invertAlg } from "@/lib/solvers/cubeState";
import { matchF2LFromState } from "@/lib/solvers/f2lMatcher";
import { F2L_CASES } from "@/data/cfop/f2l";
import { ColorPalette } from "./ColorPalette";
import { CaseModal3D } from "../cfop/CaseModal3D";
import { CfopCase } from "@/data/cfop/types";

type SlotView = "FR" | "FL" | "BR" | "BL";

function createF2LTemplate(bottomColor: "D" | "U"): CubeState {
  const s = getSolvedState();
  if (bottomColor === "U") {
    // Flip colors visually: D <-> U, F <-> F, R <-> L
    // Keep standard internal model for solver, just let user paint target stickers
  }
  // Clear U face & top row of F, R, B, L + FR slot to "X"
  s.U = Array(9).fill("X");
  s.F[0] = "X"; s.F[1] = "X"; s.F[2] = "X";
  s.R[0] = "X"; s.R[1] = "X"; s.R[2] = "X";
  s.B[0] = "X"; s.B[1] = "X"; s.B[2] = "X";
  s.L[0] = "X"; s.L[1] = "X"; s.L[2] = "X";
  // Clear FR slot
  s.F[5] = "X"; s.F[8] = "X";
  s.R[3] = "X"; s.R[6] = "X";
  s.D[2] = "X";
  return s;
}

export function F2LPainter() {
  const [slot, setSlot] = useState<SlotView>("FR");
  const [bottomColor, setBottomColor] = useState<"D" | "U">("D");
  const [activeColor, setActiveColor] = useState<FaceKey>("D");
  const [state, setState] = useState<CubeState>(() => createF2LTemplate("D"));
  const [emptySlots, setEmptySlots] = useState({
    FL: false,
    BR: false,
    BL: false,
  });
  const [modalCase, setModalCase] = useState<{ item: CfopCase; alg: string } | null>(null);

  const hasEmptySlot = emptySlots.FL || emptySlots.BR || emptySlots.BL;

  const matchResult = useMemo(() => {
    return matchF2LFromState(state, "D", hasEmptySlot);
  }, [state, hasEmptySlot]);

  const paintSticker = (face: "U" | "F" | "R" | "B" | "L" | "D", idx: number) => {
    // Lock centers
    if (idx === 4) return;
    setState((prev) => {
      const next = {
        ...prev,
        [face]: [...prev[face]],
      };
      next[face][idx] = activeColor;
      return next;
    });
  };

  const loadSample = (caseIdx: number) => {
    const sample = F2L_CASES[caseIdx];
    const setup = invertAlg(sample.alg);
    const simulated = applyAlg(getSolvedState(), setup);
    // Mute irrelevant top-layer stickers except target pair
    setState(simulated);
  };

  const resetTemplate = () => {
    setState(createF2LTemplate(bottomColor));
  };

  // Isometric U - F - R clickable polygons
  const dx = 30;
  const dy = 16;
  const dz = 32;
  const cx = 150;
  const cy = 128;

  const renderColor = (c: FaceKey) => {
    if (bottomColor === "U") {
      if (c === "D") return WCA_COLORS.U.hex;
      if (c === "U") return WCA_COLORS.D.hex;
    }
    return WCA_COLORS[c].hex;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Painter */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Tự vẽ F2L siêu tốc (3 mặt U - F - R)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Cross đáy & 3 cặp đã giải sẵn. Chỉ cần chấm màu 5 ô của cặp mục tiêu (Góc + Cạnh).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadSample(Math.floor(Math.random() * F2L_CASES.length))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <i className="fa-solid fa-dice mr-1.5" />
              Mẫu ngẫu nhiên
            </button>
            <button
              type="button"
              onClick={resetTemplate}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <i className="fa-solid fa-eraser mr-1.5" />
              Xóa mẫu
            </button>
          </div>
        </div>

        {/* Slot & Bottom Color Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-1">
            {(["FR", "FL", "BR", "BL"] as SlotView[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSlot(s)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                  slot === s
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Khe {s}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setBottomColor((b) => (b === "D" ? "U" : "D"))}
            className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <span
              className="h-3.5 w-3.5 rounded-sm border border-black/30"
              style={{
                backgroundColor:
                  bottomColor === "D" ? WCA_COLORS.D.hex : WCA_COLORS.U.hex,
              }}
            />
            <span>Đáy: {bottomColor === "D" ? "Trắng" : "Vàng"}</span>
          </button>
        </div>

        {/* Palette */}
        <div className="mt-4">
          <ColorPalette
            activeColor={activeColor}
            onSelect={setActiveColor}
            allowed={["D", "F", "R", "U", "L", "B", "X"]}
          />
        </div>

        {/* Isometric Interactive SVG */}
        <div className="mt-4 flex flex-col items-center">
          <svg
            viewBox="0 0 300 245"
            className="w-full max-w-[340px] select-none"
          >
            {/* U Face */}
            {Array.from({ length: 9 }).map((_, idx) => {
              const r = Math.floor(idx / 3);
              const c = idx % 3;
              const fSteps = 2 - r;
              const rSteps = 2 - c;
              const p = (fs: number, rs: number) => [
                cx - rs * dx + fs * dx,
                cy - rs * dy - fs * dy,
              ];
              const p0 = p(fSteps, rSteps);
              const p1 = p(fSteps + 1, rSteps);
              const p2 = p(fSteps + 1, rSteps + 1);
              const p3 = p(fSteps, rSteps + 1);
              return (
                <polygon
                  key={`u-${idx}`}
                  points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
                  fill={renderColor(state.U[idx])}
                  stroke="#09090B"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  onClick={() => paintSticker("U", idx)}
                  className={idx === 4 ? "cursor-not-allowed opacity-90" : "cursor-pointer hover:opacity-85"}
                />
              );
            })}

            {/* F Face */}
            {Array.from({ length: 9 }).map((_, idx) => {
              const r = Math.floor(idx / 3);
              const c = idx % 3;
              const rs = 2 - c;
              const p = (rStep: number, dStep: number) => [
                cx - rStep * dx,
                cy - rStep * dy + dStep * dz,
              ];
              const p0 = p(rs, r);
              const p1 = p(rs + 1, r);
              const p2 = p(rs + 1, r + 1);
              const p3 = p(rs, r + 1);
              return (
                <polygon
                  key={`f-${idx}`}
                  points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
                  fill={renderColor(state.F[idx])}
                  stroke="#09090B"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  onClick={() => paintSticker("F", idx)}
                  className={idx === 4 ? "cursor-not-allowed opacity-90" : "cursor-pointer hover:opacity-85"}
                />
              );
            })}

            {/* R Face */}
            {Array.from({ length: 9 }).map((_, idx) => {
              const r = Math.floor(idx / 3);
              const c = idx % 3;
              const fs = c;
              const p = (fStep: number, dStep: number) => [
                cx + fStep * dx,
                cy - fStep * dy + dStep * dz,
              ];
              const p0 = p(fs, r);
              const p1 = p(fs + 1, r);
              const p2 = p(fs + 1, r + 1);
              const p3 = p(fs, r + 1);
              return (
                <polygon
                  key={`r-${idx}`}
                  points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
                  fill={renderColor(state.R[idx])}
                  stroke="#09090B"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  onClick={() => paintSticker("R", idx)}
                  className={idx === 4 ? "cursor-not-allowed opacity-90" : "cursor-pointer hover:opacity-85"}
                />
              );
            })}
          </svg>
          <p className="text-[11px] text-[var(--text-muted)]">
            Góc nhìn khe <span className="font-mono font-bold text-[var(--text-primary)]">{slot}</span> — Chạm vào ô để tô màu đã chọn
          </p>
        </div>

        {/* Empty Slot Checkboxes */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Tận dụng khe trống (Keyhole):
          </span>
          {(["FL", "BR", "BL"] as const).map((k) => (
            <label
              key={k}
              className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-primary)]"
            >
              <input
                type="checkbox"
                checked={emptySlots[k]}
                onChange={(e) =>
                  setEmptySlots((prev) => ({ ...prev, [k]: e.target.checked }))
                }
                className="accent-emerald-500"
              />
              <span>Khe {k} trống</span>
            </label>
          ))}
        </div>
      </div>

      {/* Right: 3-Level Analysis Output */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Kết quả phân tích 3 cấp độ
          </h3>

          {!matchResult ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center">
              <i className="fa-solid fa-paintbrush mb-2 text-xl text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Chưa đủ thông tin cặp F2L mục tiêu
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Hãy tô đủ 3 ô của viên góc (Trắng - Xanh lá - Đỏ) và 2 ô của viên cạnh (Xanh lá - Đỏ), hoặc bấm &ldquo;Mẫu ngẫu nhiên&rdquo;.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5">
                <div>
                  <span className="font-mono text-sm font-bold text-emerald-500">
                    {matchResult.matchedCase.code}
                  </span>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {matchResult.matchedCase.name}
                  </p>
                </div>
                {matchResult.aufPrefix && (
                  <span className="rounded-lg border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-xs">
                    AUF: {matchResult.aufPrefix}
                  </span>
                )}
              </div>

              {/* Level 1: Basic */}
              <div className="rounded-xl border border-[var(--border-subtle)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Cách 1 — Chuẩn cơ bản ({slot})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setModalCase({
                        item: matchResult.matchedCase,
                        alg: matchResult.basicAlg,
                      })
                    }
                    className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)]"
                  >
                    <i className="fa-solid fa-cube mr-1" />
                    Xem 3D
                  </button>
                </div>
                <p className="mt-1.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                  {matchResult.basicAlg}
                </p>
              </div>

              {/* Level 2: Pro Rotationless */}
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-500">
                    Cách 2 — Pro / Không xoay khối
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setModalCase({
                        item: matchResult.matchedCase,
                        alg: matchResult.rotationlessAlg,
                      })
                    }
                    className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-600"
                  >
                    <i className="fa-solid fa-cube mr-1" />
                    Xem 3D
                  </button>
                </div>
                <p className="mt-1.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                  {matchResult.rotationlessAlg}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  {matchResult.rotationlessReason}
                </p>
              </div>

              {/* Level 3: Empty Slot */}
              <div className="rounded-xl border border-[var(--border-subtle)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Cách 3 — Tận dụng khe trống
                  </span>
                  {matchResult.emptySlotAlg && (
                    <button
                      type="button"
                      onClick={() =>
                        setModalCase({
                          item: matchResult.matchedCase,
                          alg: matchResult.emptySlotAlg!,
                        })
                      }
                      className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                    >
                      <i className="fa-solid fa-cube mr-1" />
                      Xem 3D
                    </button>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                  {matchResult.emptySlotAlg ??
                    (hasEmptySlot
                      ? "Trường hợp này đã tối ưu bằng cách 1 & 2."
                      : "Tích chọn khe FL / BR / BL trống ở bên trái để xem gợi ý.")}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <CaseModal3D
        key={modalCase?.alg ?? "closed"}
        item={modalCase?.item ?? null}
        overrideAlg={modalCase?.alg}
        onClose={() => setModalCase(null)}
      />
    </div>
  );
}
