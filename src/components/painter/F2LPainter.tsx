"use client";

import React, { useMemo, useState } from "react";
import { FaceKey, WCA_COLORS } from "@/lib/colors";
import { CubeState, applyAlg, getSolvedState, invertAlg } from "@/lib/solvers/cubeState";
import { matchF2LFromState } from "@/lib/solvers/f2lMatcher";
import {
  F2LSolveOutput,
  SlotView,
  remapAlgFromFR,
  solveF2LOptimal,
  validateF2LPaint,
} from "@/lib/solvers/f2lSolver";
import { F2L_CASES } from "@/data/cfop/f2l";
import { ColorPalette } from "./ColorPalette";
import { CaseModal3D } from "../cfop/CaseModal3D";
import { TwistyCube } from "../cfop/TwistyCube";
import { CfopCase } from "@/data/cfop/types";

const SLOT_INFO: Record<
  SlotView,
  { leftName: string; rightName: string; cornerColors: string; edgeColors: string; toView: string; fromView: string; toTemplate: string }
> = {
  FR: {
    leftName: "Xanh lá (F)",
    rightName: "Đỏ (R)",
    cornerColors: "Đáy - Xanh lá - Đỏ",
    edgeColors: "Xanh lá - Đỏ",
    toView: "",
    fromView: "",
    toTemplate: "",
  },
  FL: {
    leftName: "Cam (L)",
    rightName: "Xanh lá (F)",
    cornerColors: "Đáy - Cam - Xanh lá",
    edgeColors: "Cam - Xanh lá",
    toView: "y'",
    fromView: "y",
    toTemplate: "y",
  },
  BR: {
    leftName: "Đỏ (R)",
    rightName: "Xanh dương (B)",
    cornerColors: "Đáy - Đỏ - Xanh dương",
    edgeColors: "Đỏ - Xanh dương",
    toView: "y",
    fromView: "y'",
    toTemplate: "y'",
  },
  BL: {
    leftName: "Xanh dương (B)",
    rightName: "Cam (L)",
    cornerColors: "Đáy - Xanh dương - Cam",
    edgeColors: "Xanh dương - Cam",
    toView: "y2",
    fromView: "y2",
    toTemplate: "y2",
  },
};

function createF2LTemplate(slot: SlotView = "FR"): CubeState {
  const s = getSolvedState();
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
  const rot = SLOT_INFO[slot].toTemplate;
  return rot ? applyAlg(s, rot) : s;
}

export function F2LPainter() {
  const [slot, setSlot] = useState<SlotView>("FR");
  const [bottomColor, setBottomColor] = useState<"D" | "U">("D");
  const [activeColor, setActiveColor] = useState<FaceKey>("D");
  const [state, setState] = useState<CubeState>(() => createF2LTemplate("FR"));
  const [emptySlots, setEmptySlots] = useState({
    FL: false,
    BR: false,
    BL: false,
  });
  const [modalCase, setModalCase] = useState<{ item: CfopCase; alg: string } | null>(null);
  const [solveOutput, setSolveOutput] = useState<F2LSolveOutput | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [active3DAlg, setActive3DAlg] = useState<string>("");
  const [copiedAlg, setCopiedAlg] = useState<string | null>(null);

  const hasEmptySlot = emptySlots.FL || emptySlots.BR || emptySlots.BL;
  const slotInfo = SLOT_INFO[slot];

  const viewState = useMemo(() => {
    return slotInfo.toView ? applyAlg(state, slotInfo.toView) : state;
  }, [state, slotInfo.toView]);

  const matchResult = useMemo(() => {
    const raw = matchF2LFromState(viewState, "D", hasEmptySlot);
    if (!raw || slot === "FR") return raw;
    return {
      ...raw,
      basicAlg: remapAlgFromFR(raw.basicAlg, slot),
      rotationlessAlg: remapAlgFromFR(raw.rotationlessAlg, slot),
      emptySlotAlg: raw.emptySlotAlg ? remapAlgFromFR(raw.emptySlotAlg, slot) : null,
    };
  }, [viewState, hasEmptySlot, slot]);

  const handleSlotChange = (nextSlot: SlotView) => {
    setSlot(nextSlot);
    setState(createF2LTemplate(nextSlot));
    setErrorMsg(null);
    setSolveOutput(null);
    setActive3DAlg("");
  };

  const handleFindOptimal = () => {
    const err = validateF2LPaint(state, slot);
    if (err) {
      setErrorMsg(err);
      setSolveOutput(null);
      return;
    }
    const result = solveF2LOptimal(state, emptySlots, slot);
    if (!result) {
      setErrorMsg("Không tìm thấy lời giải hợp lệ cho cấu hình hiện tại. Hãy kiểm tra lại các ô màu đã tô.");
      setSolveOutput(null);
      return;
    }
    setErrorMsg(null);
    setSolveOutput(result);
    setActive3DAlg(result.optimalAlg === "(Đã giải sẵn)" ? "" : result.optimalAlg);
  };

  const handleCopy = (alg: string) => {
    navigator.clipboard?.writeText(alg);
    setCopiedAlg(alg);
    setTimeout(() => setCopiedAlg(null), 1300);
  };

  const paintSticker = (visualFace: "U" | "F" | "R", visualIdx: number) => {
    // Lock centers
    if (visualIdx === 4) return;
    setState((prev) => {
      const currentView = slotInfo.toView ? applyAlg(prev, slotInfo.toView) : prev;
      const nextView: CubeState = {
        ...currentView,
        [visualFace]: [...currentView[visualFace]],
      };
      nextView[visualFace][visualIdx] = activeColor;
      return slotInfo.fromView ? applyAlg(nextView, slotInfo.fromView) : nextView;
    });
  };

  const loadSample = (caseIdx: number) => {
    const sample = F2L_CASES[caseIdx];
    const setup = invertAlg(remapAlgFromFR(sample.alg, slot));
    const simulated = applyAlg(getSolvedState(), setup);
    setState(simulated);
    setErrorMsg(null);
    setSolveOutput(null);
    setActive3DAlg("");
  };

  const resetTemplate = () => {
    setState(createF2LTemplate(slot));
    setErrorMsg(null);
    setSolveOutput(null);
    setActive3DAlg("");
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
              Chấm màu tùy ý: tô riêng góc ({slotInfo.cornerColors}), riêng cạnh ({slotInfo.edgeColors}), hoặc cả cặp đều giải được.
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
                onClick={() => handleSlotChange(s)}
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
                  fill={renderColor(viewState.U[idx])}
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
                  fill={renderColor(viewState.F[idx])}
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
                  fill={renderColor(viewState.R[idx])}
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
            Góc nhìn khe <span className="font-mono font-bold text-[var(--text-primary)]">{slot}</span> ({slotInfo.leftName} – {slotInfo.rightName}) · Chạm ô để tô màu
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

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={handleFindOptimal}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-sm font-semibold text-[var(--accent-contrast)] shadow-xs transition hover:opacity-90"
        >
          <i className="fa-solid fa-wand-magic-sparkles" />
          <span>Tìm lời giải ngắn nhất</span>
        </button>

        {errorMsg && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-500">
            <i className="fa-solid fa-circle-exclamation mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Right: Optimal Solution + 3D + 3-Level Analysis Output */}
      <div className="space-y-4 lg:col-span-5">
        {solveOutput && (
          <div className="rounded-2xl border border-emerald-500/40 bg-[var(--bg-card)] p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                <i className="fa-solid fa-bolt mr-1.5" />
                {solveOutput.sourceLabel}
              </span>
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-500">
                {solveOutput.optimalMetrics.htm} bước HTM · {solveOutput.optimalMetrics.qtm} QTM
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <p className="font-mono text-base font-bold tracking-wide text-[var(--text-primary)]">
                {solveOutput.optimalAlg}
              </p>
              <button
                type="button"
                onClick={() => handleCopy(solveOutput.optimalAlg)}
                className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <i
                  className={
                    copiedAlg === solveOutput.optimalAlg
                      ? "fa-solid fa-check mr-1 text-emerald-500"
                      : "fa-solid fa-copy mr-1"
                  }
                />
                {copiedAlg === solveOutput.optimalAlg ? "Đã chép" : "Chép công thức"}
              </button>
            </div>

            {/* Fingertrick-friendly alternatives */}
            {solveOutput.fingertrickAlgs.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Gợi ý thuận tay (Fingertrick-friendly)
                </p>
                {solveOutput.fingertrickAlgs.map((alt) => (
                  <div
                    key={alt.alg}
                    className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {alt.label} ({alt.metrics.htm} bước)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActive3DAlg(alt.alg)}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                            active3DAlg === alt.alg
                              ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                              : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <i className="fa-solid fa-cube mr-1" />
                          Mô phỏng
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(alt.alg)}
                          className="rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <i
                            className={
                              copiedAlg === alt.alg
                                ? "fa-solid fa-check text-emerald-500"
                                : "fa-solid fa-copy"
                            }
                          />
                        </button>
                      </div>
                    </div>
                    <p className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {alt.alg}
                    </p>
                    {alt.note && (
                      <p className="text-[11px] text-[var(--text-muted)]">{alt.note}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Inline 3D Simulation */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Mô phỏng 3D ({bottomColor === "D" ? "Đáy Trắng · Đỉnh Vàng" : "Đáy Vàng · Đỉnh Trắng"})
                </span>
                {active3DAlg !== solveOutput.optimalAlg &&
                  solveOutput.optimalAlg !== "(Đã giải sẵn)" && (
                    <button
                      type="button"
                      onClick={() => setActive3DAlg(solveOutput.optimalAlg)}
                      className="text-[11px] font-medium text-emerald-500 hover:underline"
                    >
                      Quay lại lời giải ngắn nhất
                    </button>
                  )}
              </div>
              <TwistyCube
                key={`f2l-3d-${bottomColor}-${active3DAlg}`}
                alg={active3DAlg}
                setupAlg={active3DAlg ? invertAlg(active3DAlg) : ""}
                stickering="F2L"
                orientation={bottomColor === "D" ? "cfop" : "wca"}
                height={230}
              />
            </div>
          </div>
        )}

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
                Hãy tô ít nhất 1 ô màu của viên góc ({slotInfo.cornerColors}) hoặc viên cạnh ({slotInfo.edgeColors}), rồi bấm &ldquo;Tìm lời giải ngắn nhất&rdquo;.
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
