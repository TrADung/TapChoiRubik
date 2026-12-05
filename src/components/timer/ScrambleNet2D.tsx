"use client";

import React, { useMemo } from "react";
import { WCA_COLORS } from "@/lib/colors";
import {
  CubeFace,
  CubeSize,
  applyNxNAlg,
  getSolvedNxNState,
} from "@/lib/puzzles/nxnCube";

interface ScrambleNet2DProps {
  scramble: string;
  size?: CubeSize;
  compact?: boolean;
}

/**
 * Sơ đồ trải phẳng 6 mặt Rubik chuẩn csTimer.net (hệ màu WCA: U=Trắng, D=Vàng, F=Xanh lá)
 * Hỗ trợ đa kích thước: 2x2, 3x3, 4x4, 5x5, 6x6.
 */
export function ScrambleNet2D({
  scramble,
  size = 3,
  compact = false,
}: ScrambleNet2DProps) {
  const state = useMemo(() => {
    const solved = getSolvedNxNState(size);
    if (!scramble.trim()) return solved;
    return applyNxNAlg(solved, scramble);
  }, [scramble, size]);

  // Kích thước mỗi ô sticker (px) để 3 hàng mặt (U, F, D) vừa khít trên mobile (<=105px) & desktop
  const cellPx = compact
    ? size === 2
      ? 13
      : size === 3
        ? 9
        : size === 4
          ? 7
          : size === 5
            ? 5.5
            : 4.5
    : size === 2
      ? 19
      : size === 3
        ? 14
        : size === 4
          ? 11
          : size === 5
            ? 9
            : 7.5;

  const renderFace = (face: CubeFace) => (
    <div
      className="grid gap-[1px] rounded-[3px] border border-zinc-700 bg-zinc-950 p-[1.5px]"
      style={{
        gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
      }}
    >
      {state[face].map((col, idx) => (
        <div
          key={`${face}-${idx}`}
          className="rounded-[1px] border border-black/35"
          style={{
            width: `${cellPx}px`,
            height: `${cellPx}px`,
            backgroundColor: WCA_COLORS[col].hex,
          }}
        />
      ))}
    </div>
  );

  return (
    <div
      className="grid grid-cols-4 gap-[3px] select-none"
      aria-label={`Sơ đồ 6 mặt scramble ${size}x${size}`}
    >
      {/* Hàng 1: U */}
      <div />
      {renderFace("U")}
      <div />
      <div />

      {/* Hàng 2: L - F - R - B */}
      {renderFace("L")}
      {renderFace("F")}
      {renderFace("R")}
      {renderFace("B")}

      {/* Hàng 3: D */}
      <div />
      {renderFace("D")}
      <div />
      <div />
    </div>
  );
}
