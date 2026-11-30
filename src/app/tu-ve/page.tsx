"use client";

import React, { useState } from "react";
import Link from "next/link";
import { F2LPainter } from "@/components/painter/F2LPainter";
import { CrossPainter } from "@/components/painter/CrossPainter";
import { LastLayerPainter } from "@/components/painter/LastLayerPainter";
import { FullNetPainter } from "@/components/painter/FullNetPainter";

type PainterMode = "f2l" | "cross" | "ll" | "full";

const MODES: { id: PainterMode; label: string; badge: string; icon: string }[] = [
  { id: "f2l", label: "Tự vẽ F2L", badge: "Siêu tốc", icon: "fa-solid fa-cubes" },
  { id: "cross", label: "Tự vẽ Cross", badge: "IDA* ≤8", icon: "fa-solid fa-plus" },
  { id: "ll", label: "OLL / PLL", badge: "Tầng trên", icon: "fa-solid fa-border-top-left" },
  { id: "full", label: "6 mặt (54 ô)", badge: "Kociemba", icon: "fa-solid fa-table-cells" },
];

export default function PainterPage() {
  const [mode, setMode] = useState<PainterMode>("f2l");

  return (
    <div className="swiss-grid-bg min-h-[calc(100vh-3.5rem)] pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Tự vẽ trường hợp &amp; Giải tối ưu
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              4 chế độ vẽ chuyên biệt chạy thuật toán tức thì ngay trên trình duyệt.
            </p>
            <Link
              href="/quet-camera"
              className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <i className="fa-solid fa-camera text-emerald-500" />
              Quét Camera tự động (60 FPS)
            </Link>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5">
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <i className={m.icon} />
                  <span>{m.label}</span>
                  <span
                    className={`hidden rounded-md px-1.5 py-0.5 text-[10px] sm:inline ${
                      active
                        ? "bg-[var(--accent-contrast)]/15 text-[var(--accent-contrast)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {m.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {mode === "f2l" && <F2LPainter />}
        {mode === "cross" && <CrossPainter />}
        {mode === "ll" && <LastLayerPainter />}
        {mode === "full" && <FullNetPainter />}
      </div>
    </div>
  );
}
