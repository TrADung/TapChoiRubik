"use client";

import React from "react";
import { FaceKey, PALETTE_FACES, WCA_COLORS } from "@/lib/colors";

interface ColorPaletteProps {
  activeColor: FaceKey;
  onSelect: (c: FaceKey) => void;
  allowed?: FaceKey[];
  counts?: Partial<Record<FaceKey, number>>;
}

export function ColorPalette({
  activeColor,
  onSelect,
  allowed = [...PALETTE_FACES, "X"],
  counts,
}: ColorPaletteProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowed.map((face) => {
        const info = WCA_COLORS[face];
        const active = activeColor === face;
        const count = counts?.[face];
        return (
          <button
            key={face}
            type="button"
            onClick={() => onSelect(face)}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
              active
                ? "border-[var(--accent-primary)] bg-[var(--bg-elevated)] ring-2 ring-[var(--accent-primary)]/30"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]"
            }`}
          >
            <span
              className="h-4 w-4 rounded-md border border-black/30 shadow-2xs"
              style={{ backgroundColor: info.hex }}
            />
            <span className="text-[var(--text-primary)]">{info.name}</span>
            {count !== undefined && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  count === 9
                    ? "text-emerald-500"
                    : count > 9
                    ? "text-red-500"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {count}/9
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
