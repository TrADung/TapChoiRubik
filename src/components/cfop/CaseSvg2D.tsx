"use client";

import React, { useMemo } from "react";
import { CfopCase } from "@/data/cfop/types";
import { FaceKey } from "@/lib/colors";
import { applyAlg, getSolvedState, invertAlg } from "@/lib/solvers/cubeState";

interface CaseSvg2DProps {
  item: CfopCase;
  size?: number;
}

/**
 * Hệ màu chuẩn giải CFOP:
 * Cross Trắng ở đáy (D = Trắng) -> Mặt Vàng ở đỉnh (U = Vàng)
 */
const CFOP_COLORS: Record<FaceKey, string> = {
  U: "#FFD500", // Vàng (Mặt trên OLL / PLL)
  D: "#FFFFFF", // Trắng (Mặt đáy Cross)
  F: "#009B48", // Xanh lá (Trước)
  R: "#B90000", // Đỏ (Phải)
  B: "#0045AD", // Xanh dương (Sau)
  L: "#FF5900", // Cam (Trái)
  X: "#52525B", // Xám
};

export function CaseSvg2D({ item, size = 112 }: CaseSvg2DProps) {
  const cubeState = useMemo(() => {
    const setup = item.setupOverride ?? invertAlg(item.alg);
    return applyAlg(getSolvedState(), setup);
  }, [item.alg, item.setupOverride]);

  if (item.stage === "f2l") {
    return <F2LIsometricSvg state={cubeState} size={size} />;
  }

  return <LastLayerSvg item={item} state={cubeState} size={size} />;
}

function LastLayerSvg({
  item,
  state,
  size,
}: {
  item: CfopCase;
  state: ReturnType<typeof getSolvedState>;
  size: number;
}) {
  const isOll = item.stage === "oll";
  const topYellow = CFOP_COLORS.U;
  const mutedColor = "#3F3F46";

  const getTopColor = (k: FaceKey) => {
    if (isOll) return k === "U" ? topYellow : mutedColor;
    return CFOP_COLORS[k];
  };

  const getSideColor = (k: FaceKey) => {
    if (isOll) return k === "U" ? topYellow : mutedColor;
    return CFOP_COLORS[k];
  };

  const cellCoords = [16, 46, 76];

  const centerOfCell = (idx: number) => {
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    return { x: cellCoords[c] + 14, y: cellCoords[r] + 14 };
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="select-none"
      aria-label={`Minh họa ${item.code}`}
    >
      <defs>
        <marker
          id={`arrow-end-${item.id}`}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626" />
        </marker>
      </defs>

      {/* Outer dark frame */}
      <rect
        x="13"
        y="13"
        width="94"
        height="94"
        rx="8"
        fill="#18181B"
        stroke="#27272A"
        strokeWidth="1.5"
      />

      {/* 3x3 U face (Mặt Vàng trên cùng) */}
      {state.U.map((col, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        return (
          <rect
            key={`u-${idx}`}
            x={cellCoords[c]}
            y={cellCoords[r]}
            width="28"
            height="28"
            rx="4"
            fill={getTopColor(col)}
            stroke="#09090B"
            strokeWidth="1.2"
          />
        );
      })}

      {/* Back (cạnh trên SVG): B[2], B[1], B[0] */}
      {[2, 1, 0].map((bIdx, i) => (
        <rect
          key={`b-${i}`}
          x={cellCoords[i] + 2}
          y={5}
          width="24"
          height="6"
          rx="2"
          fill={getSideColor(state.B[bIdx])}
        />
      ))}

      {/* Front (cạnh dưới SVG): F[0], F[1], F[2] */}
      {[0, 1, 2].map((fIdx, i) => (
        <rect
          key={`f-${i}`}
          x={cellCoords[i] + 2}
          y={109}
          width="24"
          height="6"
          rx="2"
          fill={getSideColor(state.F[fIdx])}
        />
      ))}

      {/* Left (cạnh trái SVG): L[0], L[1], L[2] */}
      {[0, 1, 2].map((lIdx, i) => (
        <rect
          key={`l-${i}`}
          x={5}
          y={cellCoords[i] + 2}
          width="6"
          height="24"
          rx="2"
          fill={getSideColor(state.L[lIdx])}
        />
      ))}

      {/* Right (cạnh phải SVG): R[2], R[1], R[0] */}
      {[2, 1, 0].map((rIdx, i) => (
        <rect
          key={`r-${i}`}
          x={109}
          y={cellCoords[i] + 2}
          width="6"
          height="24"
          rx="2"
          fill={getSideColor(state.R[rIdx])}
        />
      ))}

      {/* PLL Red Arrows */}
      {item.stage === "pll" &&
        item.arrows?.map((arr, idx) => {
          const p1 = centerOfCell(arr.from);
          const p2 = centerOfCell(arr.to);
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const padStart = arr.bidirectional ? 6 : 4;
          const padEnd = 6;
          return (
            <line
              key={`arr-${idx}`}
              x1={p1.x + ux * padStart}
              y1={p1.y + uy * padStart}
              x2={p2.x - ux * padEnd}
              y2={p2.y - uy * padEnd}
              stroke="#DC2626"
              strokeWidth="2.6"
              strokeLinecap="round"
              markerEnd={`url(#arrow-end-${item.id})`}
              markerStart={
                arr.bidirectional ? `url(#arrow-end-${item.id})` : undefined
              }
            />
          );
        })}
    </svg>
  );
}

function F2LIsometricSvg({
  state,
  size,
}: {
  state: ReturnType<typeof getSolvedState>;
  size: number;
}) {
  const dx = 14;
  const dy = 7.5;
  const dz = 15.5;
  const cx = 60;
  const cy = 54;

  // Làm mờ các sticker thuộc mặt đỉnh Vàng (U) để nổi bật viên góc Trắng & cạnh F2L
  const colorFor = (face: "U" | "F" | "R", idx: number): string => {
    const col = state[face][idx];
    if (col === "U") return "#3F3F46";
    return CFOP_COLORS[col];
  };

  const uPolys = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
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
      uPolys.push(
        <polygon
          key={`iso-u-${idx}`}
          points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
          fill={colorFor("U", idx)}
          stroke="#09090B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    }
  }

  const fPolys = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const rs = 2 - c;
      const p = (rStep: number, dStep: number) => [
        cx - rStep * dx,
        cy - rStep * dy + dStep * dz,
      ];
      const p0 = p(rs, r);
      const p1 = p(rs + 1, r);
      const p2 = p(rs + 1, r + 1);
      const p3 = p(rs, r + 1);
      fPolys.push(
        <polygon
          key={`iso-f-${idx}`}
          points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
          fill={colorFor("F", idx)}
          stroke="#09090B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    }
  }

  const rPolys = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const fs = c;
      const p = (fStep: number, dStep: number) => [
        cx + fStep * dx,
        cy - fStep * dy + dStep * dz,
      ];
      const p0 = p(fs, r);
      const p1 = p(fs + 1, r);
      const p2 = p(fs + 1, r + 1);
      const p3 = p(fs, r + 1);
      rPolys.push(
        <polygon
          key={`iso-r-${idx}`}
          points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
          fill={colorFor("R", idx)}
          stroke="#09090B"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 112"
      className="select-none"
      aria-label="Minh họa F2L 3 mặt"
    >
      {uPolys}
      {fPolys}
      {rPolys}
    </svg>
  );
}