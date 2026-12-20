"use client";

import React, { useState } from "react";
import {
  PYRAMINX_LL_CASES,
  PYRAMINX_NOTATIONS,
  PYRAMINX_STEPS,
  PyraminxDiagramType,
} from "@/data/puzzles/pyraminx";
import {
  MEGAMINX_4LLL_CASES,
  MEGAMINX_NOTATIONS,
  MEGAMINX_PRE_STEPS,
  MegaminxCase,
  MegaminxDiagramType,
} from "@/data/puzzles/megaminx";

function PyraminxSvg2D({ diagram }: { diagram: PyraminxDiagramType }) {
  // Tam giác đều 2D nhìn từ trên xuống (đỉnh U ở giữa-trên, 3 cạnh tầng trên xung quanh)
  const isFlip =
    diagram === "2-flip" ||
    diagram === "flip-3cycle-r" ||
    diagram === "flip-3cycle-l";

  const edgeColors = {
    top: "#16a34a", // Xanh lá
    left: "#dc2626", // Đỏ
    right: "#2563eb", // Xanh dương
  };

  return (
    <svg
      viewBox="0 0 110 100"
      className="h-24 w-24 shrink-0 rounded-xl border border-zinc-800 bg-zinc-950 p-1.5"
      aria-label={`Sơ đồ Pyraminx ${diagram}`}
    >
      {/* Tam giác ngoài (nền Vàng đáy / viền tối) */}
      <polygon
        points="55,6 102,90 8,90"
        fill="#18181b"
        stroke="#52525b"
        strokeWidth="2"
      />
      {/* 3 vùng màu WCA đại diện 3 mặt kề tầng trên */}
      {/* Cạnh trên-trái */}
      <polygon
        points="55,14 34,52 55,52"
        fill={diagram === "2-flip" || diagram === "flip-3cycle-l" ? "#eab308" : edgeColors.left}
        stroke="#09090b"
        strokeWidth="1.5"
      />
      {/* Cạnh trên-phải */}
      <polygon
        points="55,14 76,52 55,52"
        fill={diagram === "2-flip" || diagram === "flip-3cycle-r" ? "#eab308" : edgeColors.right}
        stroke="#09090b"
        strokeWidth="1.5"
      />
      {/* Cạnh đáy trước */}
      <polygon
        points="34,52 76,52 55,86"
        fill={edgeColors.top}
        stroke="#09090b"
        strokeWidth="1.5"
      />

      {/* 3 chóp góc Vàng/Đỏ/Xanh */}
      <polygon points="55,6 45,24 65,24" fill="#eab308" stroke="#09090b" strokeWidth="1.2" />
      <polygon points="8,90 28,90 18,72" fill={edgeColors.left} stroke="#09090b" strokeWidth="1.2" />
      <polygon points="102,90 82,90 92,72" fill={edgeColors.right} stroke="#09090b" strokeWidth="1.2" />

      {/* Mũi tên chỉ hướng */}
      <defs>
        <marker
          id={`pyra-arrow-${diagram}`}
          markerWidth="5"
          markerHeight="5"
          refX="3.5"
          refY="2.5"
          orient="auto"
        >
          <path d="M0,0 L5,2.5 L0,5 Z" fill="#ffffff" />
        </marker>
      </defs>

      {diagram === "3cycle-cw" && (
        <path
          d="M 43 38 A 16 16 0 1 1 67 38"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          markerEnd={`url(#pyra-arrow-${diagram})`}
        />
      )}

      {diagram === "3cycle-ccw" && (
        <path
          d="M 67 38 A 16 16 0 1 0 43 38"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          markerEnd={`url(#pyra-arrow-${diagram})`}
        />
      )}

      {isFlip && (
        <>
          <circle cx="44" cy="40" r="4.5" fill="#09090b" stroke="#facc15" strokeWidth="1.8" />
          <circle cx="66" cy="40" r="4.5" fill="#09090b" stroke="#facc15" strokeWidth="1.8" />
          {diagram === "flip-3cycle-r" && (
            <path
              d="M 45 64 L 68 50"
              stroke="#ffffff"
              strokeWidth="2"
              markerEnd={`url(#pyra-arrow-${diagram})`}
            />
          )}
          {diagram === "flip-3cycle-l" && (
            <path
              d="M 65 64 L 42 50"
              stroke="#ffffff"
              strokeWidth="2"
              markerEnd={`url(#pyra-arrow-${diagram})`}
            />
          )}
        </>
      )}
    </svg>
  );
}

function MegaminxSvg2D({ diagram }: { diagram: MegaminxDiagramType }) {
  // Ngũ giác đều tâm (50,52), bán kính ngoài R=40, bán kính trong r=18
  const cx = 50;
  const cy = 52;
  const R = 40;
  const r = 18;

  const pt = (radius: number, deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
  };

  const outerPts = [0, 72, 144, 216, 288].map((a) => pt(R, a));
  const innerPts = [0, 72, 144, 216, 288].map((a) => pt(r, a));

  // Trạng thái 5 cạnh [top-right, bottom-right, bottom, bottom-left, top-left]
  const edgeLit: Record<MegaminxDiagramType, boolean[]> = {
    "eo-adj": [true, false, false, true, true],
    "eo-opp": [true, false, true, false, true],
    "eo-all": [false, false, false, false, false],
    "ep-3cycle": [true, true, true, true, true],
    "ep-swap2": [true, true, true, true, true],
    "co-sune": [true, true, true, true, true],
    "co-antisune": [true, true, true, true, true],
    "co-beginner": [true, true, true, true, true],
    "cp-3cycle": [true, true, true, true, true],
    "cp-2pairs": [true, true, true, true, true],
  };

  const cornerLit: Record<MegaminxDiagramType, boolean[]> = {
    "eo-adj": [false, false, false, false, false],
    "eo-opp": [false, false, false, false, false],
    "eo-all": [false, false, false, false, false],
    "ep-3cycle": [false, false, false, false, false],
    "ep-swap2": [false, false, false, false, false],
    "co-sune": [true, false, false, true, false],
    "co-antisune": [false, true, false, false, true],
    "co-beginner": [true, false, true, false, false],
    "cp-3cycle": [true, true, true, true, true],
    "cp-2pairs": [true, true, true, true, true],
  };

  const edges = edgeLit[diagram];
  const corners = cornerLit[diagram];

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-24 w-24 shrink-0 rounded-xl border border-zinc-800 bg-zinc-950 p-1.5"
      aria-label={`Sơ đồ Megaminx ${diagram}`}
    >
      {/* Ngũ giác nền */}
      <polygon
        points={outerPts.map((p) => p.join(",")).join(" ")}
        fill="#18181b"
        stroke="#52525b"
        strokeWidth="1.8"
      />
      {/* Tâm Xám đỉnh */}
      <polygon
        points={innerPts.map((p) => p.join(",")).join(" ")}
        fill="#71717a"
        stroke="#09090b"
        strokeWidth="1.4"
      />

      {/* 5 cạnh */}
      {[0, 1, 2, 3, 4].map((i) => {
        const midAngle = i * 72 + 36;
        const [ex, ey] = pt(28, midAngle);
        return (
          <circle
            key={`e-${i}`}
            cx={ex}
            cy={ey}
            r="4.2"
            fill={edges[i] ? "#d4d4d8" : "#27272a"}
            stroke="#52525b"
            strokeWidth="1"
          />
        );
      })}

      {/* 5 góc */}
      {[0, 1, 2, 3, 4].map((i) => {
        const [gx, gy] = pt(34, i * 72);
        return (
          <polygon
            key={`c-${i}`}
            points={`${gx},${gy - 4} ${gx + 4},${gy + 3} ${gx - 4},${gy + 3}`}
            fill={corners[i] ? "#e4e4e7" : "#27272a"}
            stroke="#52525b"
            strokeWidth="1"
          />
        );
      })}

      {/* Mũi tên hoán vị cho EP / CP */}
      <defs>
        <marker
          id={`mega-arrow-${diagram}`}
          markerWidth="5"
          markerHeight="5"
          refX="3.5"
          refY="2.5"
          orient="auto"
        >
          <path d="M0,0 L5,2.5 L0,5 Z" fill="#38bdf8" />
        </marker>
      </defs>

      {(diagram === "ep-3cycle" || diagram === "cp-3cycle") && (
        <path
          d="M 32 62 L 68 62 L 50 32 Z"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeDasharray="3 2"
          markerEnd={`url(#mega-arrow-${diagram})`}
        />
      )}

      {(diagram === "ep-swap2" || diagram === "cp-2pairs") && (
        <>
          <path d="M 30 42 L 70 42" stroke="#38bdf8" strokeWidth="1.8" />
          <path d="M 34 66 L 66 66" stroke="#f59e0b" strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}

export function PyraminxBrowser() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Ký hiệu xoay Pyraminx chuẩn WCA */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Ký hiệu xoay Pyraminx chuẩn WCA
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              4 tầng lớn chữ in hoa (U, L, R, B) và 4 chóp nhỏ chữ thường (u, l, r, b).
            </p>
          </div>
          <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-500">
            WCA Pyraminx
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PYRAMINX_NOTATIONS.map((item) => (
            <div
              key={item.symbol}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3"
            >
              <span className="inline-block rounded-md bg-[var(--accent-primary)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-contrast)]">
                {item.symbol}
              </span>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                {item.meaning}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Lộ trình giải cơ bản LBL */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Lộ trình giải Pyraminx cơ bản (Layer-by-Layer)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            3 bước đơn giản: Chỉnh 4 chóp → Tạo tâm &amp; 3 cạnh đáy → Giải 3 cạnh tầng trên.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {PYRAMINX_STEPS.map((step) => (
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

      {/* 5 Trường hợp Last Layer */}
      <div>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Last Layer Pyraminx (5 trường hợp cơ bản bắt buộc)
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {PYRAMINX_LL_CASES.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[var(--border-strong)]"
            >
              <div className="flex items-start gap-3.5">
                <PyraminxSvg2D diagram={item.diagram} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-emerald-500">
                      Last Layer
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
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    <strong className="text-[var(--text-secondary)]">Nhận diện:</strong>{" "}
                    {item.recognition}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2">
                <code className="font-mono text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {item.alg}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.alg)}
                  className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <i
                    className={
                      copiedId === item.id
                        ? "fa-solid fa-check mr-1 text-emerald-500"
                        : "fa-solid fa-copy mr-1"
                    }
                  />
                  {copiedId === item.id ? "Đã chép" : "Chép công thức"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MegaminxBrowser() {
  const [stageFilter, setStageFilter] = useState<"ALL" | MegaminxCase["stage"]>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const filteredCases =
    stageFilter === "ALL"
      ? MEGAMINX_4LLL_CASES
      : MEGAMINX_4LLL_CASES.filter((c) => c.stage === stageFilter);

  return (
    <div className="mt-6 space-y-6">
      {/* Ký hiệu Megaminx chuẩn WCA */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Ký hiệu xoay Megaminx chuẩn WCA
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Giải thích R++/R--, D++/D-- (xoay 2/5 vòng trong Scramble) và U/U&apos; ở tầng đỉnh.
            </p>
          </div>
          <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-400">
            WCA Megaminx
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MEGAMINX_NOTATIONS.map((item) => (
            <div
              key={item.symbol}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3"
            >
              <span className="inline-block rounded-md bg-[var(--accent-primary)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-contrast)]">
                {item.symbol}
              </span>
              <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                {item.meaning}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tóm tắt các bước trước tầng cuối */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Quy trình giải trước tầng cuối: Star → F2L → S2L
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Hoàn thành 11 mặt đầu tiên trước khi bước vào 4-Look Last Layer trên mặt Xám/Đen đỉnh.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {MEGAMINX_PRE_STEPS.map((s) => (
            <div
              key={s.stepNumber}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary)] font-mono text-xs font-bold text-[var(--accent-contrast)]">
                  {s.stepNumber}
                </span>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {s.title}
                </h3>
              </div>
              <p className="mt-1 text-xs font-medium text-emerald-500">
                {s.subtitle}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {s.summary}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Bảng công thức 4LLL cốt lõi */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Bảng công thức 4-Look Last Layer (4LLL) · Mặt đỉnh Xám/Đen
          </h3>
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
            {(["ALL", "EO", "EP", "CO", "CP"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  stageFilter === st
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {st === "ALL" ? "Tất cả" : st}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredCases.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition hover:border-[var(--border-strong)]"
            >
              <div className="flex items-start gap-3.5">
                <MegaminxSvg2D diagram={item.diagram} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-sky-400">
                      {item.stage}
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
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    <strong className="text-[var(--text-secondary)]">Nhận diện:</strong>{" "}
                    {item.recognition}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2">
                <code className="font-mono text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {item.alg}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.alg)}
                  className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <i
                    className={
                      copiedId === item.id
                        ? "fa-solid fa-check mr-1 text-emerald-500"
                        : "fa-solid fa-copy mr-1"
                    }
                  />
                  {copiedId === item.id ? "Đã chép" : "Chép công thức"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
