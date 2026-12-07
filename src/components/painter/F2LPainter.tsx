"use client";

import React, { useMemo, useState } from "react";
import { FaceKey, WCA_COLORS } from "@/lib/colors";
import { CubeState, applyAlg, getSolvedState, invertAlg } from "@/lib/solvers/cubeState";
import {
  F2LSolveOutput,
  SlotView,
  detectF2LSlot,
  remapAlgFromFR,
  solveF2LOptimal,
  validateF2LPaint,
} from "@/lib/solvers/f2lSolver";
import { F2L_CASES } from "@/data/cfop/f2l";
import { ColorPalette } from "./ColorPalette";
import { TwistyCube } from "../cfop/TwistyCube";

const SLOT_INFO: Record<
  SlotView,
  { leftName: string; rightName: string; cornerColors: string; edgeColors: string; toView: string; fromView: string }
> = {
  FR: {
    leftName: "Xanh lá (F)",
    rightName: "Đỏ (R)",
    cornerColors: "Đáy - Xanh lá - Đỏ",
    edgeColors: "Xanh lá - Đỏ",
    toView: "",
    fromView: "",
  },
  FL: {
    leftName: "Cam (L)",
    rightName: "Xanh lá (F)",
    cornerColors: "Đáy - Cam - Xanh lá",
    edgeColors: "Cam - Xanh lá",
    toView: "y'",
    fromView: "y",
  },
  BR: {
    leftName: "Đỏ (R)",
    rightName: "Xanh dương (B)",
    cornerColors: "Đáy - Đỏ - Xanh dương",
    edgeColors: "Đỏ - Xanh dương",
    toView: "y",
    fromView: "y'",
  },
  BL: {
    leftName: "Xanh dương (B)",
    rightName: "Cam (L)",
    cornerColors: "Đáy - Xanh dương - Cam",
    edgeColors: "Xanh dương - Cam",
    toView: "y2",
    fromView: "y2",
  },
};

function createF2LTemplate(slot: SlotView = "FR"): CubeState {
  const s = getSolvedState();
  // Clear U face & top row of F, R, B, L to "X" while keeping WCA centers intact
  s.U = Array(9).fill("X");
  s.F[0] = "X"; s.F[1] = "X"; s.F[2] = "X";
  s.R[0] = "X"; s.R[1] = "X"; s.R[2] = "X";
  s.B[0] = "X"; s.B[1] = "X"; s.B[2] = "X";
  s.L[0] = "X"; s.L[1] = "X"; s.L[2] = "X";

  // Clear only the target slot's 5 stickers
  if (slot === "FR") {
    s.F[5] = "X"; s.F[8] = "X"; s.R[3] = "X"; s.R[6] = "X"; s.D[2] = "X";
  } else if (slot === "FL") {
    s.F[3] = "X"; s.F[6] = "X"; s.L[5] = "X"; s.L[8] = "X"; s.D[0] = "X";
  } else if (slot === "BR") {
    s.R[5] = "X"; s.R[8] = "X"; s.B[3] = "X"; s.B[6] = "X"; s.D[8] = "X";
  } else {
    s.B[5] = "X"; s.B[8] = "X"; s.L[3] = "X"; s.L[6] = "X"; s.D[6] = "X";
  }
  return s;
}

function swapUD(c: FaceKey): FaceKey {
  if (c === "D") return "U";
  if (c === "U") return "D";
  return c;
}

export function F2LPainter() {
  const [slot, setSlot] = useState<SlotView>("FR");
  const [bottomColor, setBottomColor] = useState<"D" | "U">("D");
  const [activeColor, setActiveColor] = useState<FaceKey>("U");
  const [state, setState] = useState<CubeState>(() => createF2LTemplate("FR"));
  const [emptySlots, setEmptySlots] = useState<Record<SlotView, boolean>>({
    FR: false,
    FL: false,
    BR: false,
    BL: false,
  });
  const [showGuide, setShowGuide] = useState(true);
  const [solveOutput, setSolveOutput] = useState<F2LSolveOutput | null>(null);
  const [autoDetectedNote, setAutoDetectedNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [active3DAlg, setActive3DAlg] = useState<string>("");
  const [copiedAlg, setCopiedAlg] = useState<string | null>(null);

  const slotInfo = SLOT_INFO[slot];

  const viewState = useMemo(() => {
    return slotInfo.toView ? applyAlg(state, slotInfo.toView) : state;
  }, [state, slotInfo.toView]);

  const handleSlotChange = (nextSlot: SlotView) => {
    setSlot(nextSlot);
    setState(createF2LTemplate(nextSlot));
    setErrorMsg(null);
    setAutoDetectedNote(null);
    setSolveOutput(null);
    setActive3DAlg("");
  };

  const handleFindOptimal = () => {
    const resolvedSlot = detectF2LSlot(state, slot);
    const err = validateF2LPaint(state, resolvedSlot);
    if (err) {
      setErrorMsg(err);
      setAutoDetectedNote(null);
      setSolveOutput(null);
      return;
    }

    const result = solveF2LOptimal(state, emptySlots, resolvedSlot);
    if (!result) {
      setErrorMsg(
        "Không tìm thấy lời giải hợp lệ cho cấu hình hiện tại. Hãy kiểm tra lại các ô màu đã tô."
      );
      setAutoDetectedNote(null);
      setSolveOutput(null);
      return;
    }

    if (resolvedSlot !== slot) {
      setSlot(resolvedSlot);
      setAutoDetectedNote(`Đã tự nhận diện cặp ${resolvedSlot} từ các ô màu bạn đã tô.`);
    } else {
      setAutoDetectedNote(null);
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
    if (visualIdx === 4) return;
    const internalColor = bottomColor === "D" ? swapUD(activeColor) : activeColor;
    setState((prev) => {
      const currentView = slotInfo.toView ? applyAlg(prev, slotInfo.toView) : prev;
      const nextView: CubeState = {
        ...currentView,
        [visualFace]: [...currentView[visualFace]],
      };
      nextView[visualFace][visualIdx] = internalColor;
      return slotInfo.fromView ? applyAlg(nextView, slotInfo.fromView) : nextView;
    });
  };

  const loadSample = (caseIdx: number) => {
    const sample = F2L_CASES[caseIdx];
    const setup = invertAlg(remapAlgFromFR(sample.alg, slot));
    const simulated = applyAlg(getSolvedState(), setup);
    setState(simulated);
    setErrorMsg(null);
    setAutoDetectedNote(null);
    setSolveOutput(null);
    setActive3DAlg("");
  };

  const resetTemplate = () => {
    setState(createF2LTemplate(slot));
    setErrorMsg(null);
    setAutoDetectedNote(null);
    setSolveOutput(null);
    setActive3DAlg("");
  };

  // Isometric U - F - R clickable polygons
  const dx = 30;
  const dy = 16;
  const dz = 32;
  const cx = 150;
  const cy = 128;

  // When bottomColor === "D" (Đáy Trắng), internal D -> #FFFFFF (U hex) and internal U -> #FFD500 (D hex)
  const renderColor = (c: FaceKey) => {
    const displayKey = bottomColor === "D" ? swapUD(c) : c;
    return WCA_COLORS[displayKey].hex;
  };

  const otherSlots = (["FR", "FL", "BR", "BL"] as SlotView[]).filter((k) => k !== slot);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Painter */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
        {/* Quick Guide Header */}
        <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <i className="fa-solid fa-circle-question text-emerald-500" />
              Hướng dẫn nhanh cách vẽ
            </span>
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              title={showGuide ? "Thu gọn hướng dẫn" : "Mở rộng hướng dẫn"}
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {showGuide ? "−" : "?"}
            </button>
          </div>
          {showGuide && (
            <div className="mt-2.5 grid gap-2 text-[11px] leading-relaxed text-[var(--text-secondary)] sm:grid-cols-3">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                <span className="font-bold text-emerald-500">Bước 1:</span> Chọn{" "}
                <strong className="text-[var(--text-primary)]">Khe muốn luyện</strong> (FR / FL / BR / BL) và{" "}
                <strong className="text-[var(--text-primary)]">Màu đáy</strong> (Trắng hoặc Vàng).
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                <span className="font-bold text-emerald-500">Bước 2:</span> Chọn màu trên bảng màu rồi chạm vào các ô xám để tô vị trí hiện tại của{" "}
                <strong className="text-[var(--text-primary)]">viên góc</strong> và/hoặc{" "}
                <strong className="text-[var(--text-primary)]">viên cạnh</strong> (hoặc bấm <em>Mẫu ngẫu nhiên</em>).
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/70 p-2">
                <span className="font-bold text-emerald-500">Bước 3:</span> Tích chọn{" "}
                <strong className="text-[var(--text-primary)]">Khe trống (Keyhole)</strong> nếu muốn tận dụng đường tắt → bấm{" "}
                <strong className="text-[var(--text-primary)]">&ldquo;Tìm lời giải ngắn nhất&rdquo;</strong> để xem công thức và mô phỏng 3D.
              </div>
            </div>
          )}
        </div>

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
                backgroundColor: bottomColor === "D" ? "#FFFFFF" : "#FFD500",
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
            allowed={["U", "D", "F", "R", "L", "B", "X"]}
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

            {/* F Face (Left side of isometric view) */}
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

            {/* R Face (Right side of isometric view) */}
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

        {/* Dynamic Keyhole Checkboxes (excluding active slot) */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Tận dụng khe trống (Keyhole):
          </span>
          {otherSlots.map((k) => (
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

      {/* Right: Unified Optimal Solution + 3D Simulation */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Kết quả lời giải ({slot})
            </h3>
            {solveOutput && (
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-500">
                {solveOutput.optimalMetrics.htm} bước HTM · {solveOutput.optimalMetrics.qtm} QTM
              </span>
            )}
          </div>

          {autoDetectedNote && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-500">
              <i className="fa-solid fa-sparkles shrink-0" />
              <span>{autoDetectedNote}</span>
            </div>
          )}

          {!solveOutput ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-center">
              <i className="fa-solid fa-paintbrush mb-2 text-xl text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Sẵn sàng giải cặp F2L {slot}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tô viên góc ({slotInfo.cornerColors}), viên cạnh ({slotInfo.edgeColors}) hoặc cả hai, rồi bấm{" "}
                <strong className="text-[var(--text-primary)]">&ldquo;Tìm lời giải ngắn nhất&rdquo;</strong>.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {/* Primary Optimal Algorithm */}
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                    <i className="fa-solid fa-bolt mr-1.5" />
                    {solveOutput.sourceLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {solveOutput.optimalAlg !== "(Đã giải sẵn)" && (
                      <button
                        type="button"
                        onClick={() => setActive3DAlg(solveOutput.optimalAlg)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          active3DAlg === solveOutput.optimalAlg
                            ? "bg-emerald-500 text-white"
                            : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <i className="fa-solid fa-cube mr-1" />
                        Mô phỏng
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(solveOutput.optimalAlg)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <i
                        className={
                          copiedAlg === solveOutput.optimalAlg
                            ? "fa-solid fa-check mr-1 text-emerald-500"
                            : "fa-solid fa-copy mr-1"
                        }
                      />
                      {copiedAlg === solveOutput.optimalAlg ? "Đã chép" : "Chép"}
                    </button>
                  </div>
                </div>
                <p className="mt-2 font-mono text-base font-bold tracking-wide text-[var(--text-primary)]">
                  {solveOutput.optimalAlg}
                </p>
                {solveOutput.matchedCase && (
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Nhận diện: <span className="font-mono font-semibold text-emerald-500">{solveOutput.matchedCase.matchedCase.code}</span> — {solveOutput.matchedCase.matchedCase.name}
                    {solveOutput.matchedCase.aufPrefix ? ` (AUF: ${solveOutput.matchedCase.aufPrefix})` : ""}
                  </p>
                )}
              </div>

              {/* Alternative / Fingertrick / Keyhole Methods */}
              {solveOutput.fingertrickAlgs.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Phương án thay thế &amp; thuận tay
                  </p>
                  {solveOutput.fingertrickAlgs.map((alt) => (
                    <div
                      key={alt.alg}
                      className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-2.5"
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
            </div>
          )}

          {/* Always-visible 3D TwistyCube */}
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Mô phỏng 3D · Khe {slot} ({bottomColor === "D" ? "Đáy Trắng" : "Đáy Vàng"})
              </span>
              {active3DAlg && (
                <span className="font-mono text-[11px] font-semibold text-emerald-500">
                  {active3DAlg}
                </span>
              )}
            </div>
            <TwistyCube
              key={`f2l-3d-${slot}-${bottomColor}-${active3DAlg}`}
              alg={active3DAlg}
              setupAlg={active3DAlg ? invertAlg(active3DAlg) : ""}
              stickering="F2L"
              orientation={bottomColor === "D" ? "cfop" : "wca"}
              viewAngle={slot}
              height={235}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
