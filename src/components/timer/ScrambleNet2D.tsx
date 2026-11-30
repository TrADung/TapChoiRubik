"use client";

import React, { useMemo } from "react";
import { WCA_COLORS } from "@/lib/colors";
import { CubeFace, applyAlg, getSolvedState } from "@/lib/solvers/cubeState";

/**
 * Sơ đồ trải phẳng 6 mặt Rubik chuẩn csTimer.net (hệ màu WCA: U=Trắng, D=Vàng, F=Xanh lá)
 * Bố cục lưới 4 cột:
 *   [Trống] [  U  ] [Trống] [Trống]
 *   [  L  ] [  F  ] [  R  ] [  B  ]
 *   [Trống] [  D  ] [Trống] [Trống]
 */
export function ScrambleNet2D({ scramble }: { scramble: string }) {
  const state = useMemo(() => {
    if (!scramble.trim()) return getSolvedState();
    return applyAlg(getSolvedState(), scramble);
  }, [scramble]);

  const renderFace = (face: CubeFace) => (
    <div className="grid grid-cols-3 gap-[1px] rounded-[3px] border border-zinc-700 bg-zinc-950 p-[1.5px]">
      {state[face].map((col, idx) => (
        <div
          key={`${face}-${idx}`}
          className="h-3.5 w-3.5 rounded-[1px] border border-black/40"
          style={{ backgroundColor: WCA_COLORS[col].hex }}
        />
      ))}
    </div>
  );

  return (
    <div
      className="grid grid-cols-4 gap-[3px] select-none"
      aria-label="Sơ đồ 6 mặt scramble"
    >
      {/* Hàng 1: Mặt trên U (Tâm Trắng) thẳng hàng với cột 2 (F) */}
      <div />
      {renderFace("U")}
      <div />
      <div />

      {/* Hàng 2: L (Cam) - F (Xanh lá) - R (Đỏ) - B (Xanh dương) */}
      {renderFace("L")}
      {renderFace("F")}
      {renderFace("R")}
      {renderFace("B")}

      {/* Hàng 3: Mặt đáy D (Tâm Vàng) thẳng hàng với cột 2 (F) */}
      <div />
      {renderFace("D")}
      <div />
      <div />
    </div>
  );
}