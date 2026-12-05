"use client";

import React from "react";
import { BigCubeDiagramType } from "@/data/puzzles/types";

interface BigCubeSvg2DProps {
  diagram: BigCubeDiagramType;
  puzzle: "4x4" | "5x5" | "6x6";
}

export function BigCubeSvg2D({ diagram, puzzle }: BigCubeSvg2DProps) {
  const yellow = "#FFD500";
  const green = "#009B48";
  const red = "#B90000";
  const blue = "#0045AD";
  const orange = "#FF5900";
  const muted = "#27272A";
  const accent = "#10B981";
  const warn = "#F59E0B";

  if (diagram === "oll-parity" || diagram === "oll-parity-inner") {
    const isInner = diagram === "oll-parity-inner";
    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="OLL Parity 2D">
        <rect x="14" y="14" width="72" height="72" rx="6" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
        {/* 4x4 top face */}
        {Array.from({ length: 16 }).map((_, idx) => {
          const r = Math.floor(idx / 4);
          const c = idx % 4;
          const isFrontEdge = r === 3 && (c === 1 || c === 2);
          const isFrontOuter = r === 3 && (c === 0 || c === 3);
          const fill = isFrontEdge
            ? isInner
              ? red
              : warn
            : isFrontOuter
              ? yellow
              : yellow;
          return (
            <rect
              key={idx}
              x={18 + c * 16.5}
              y={18 + r * 16.5}
              width="14.5"
              height="14.5"
              rx="2.5"
              fill={fill}
              opacity={isFrontEdge ? 1 : 0.88}
            />
          );
        })}
        {/* Front flip bar indicator */}
        <rect x="34.5" y="88" width="14.5" height="6" rx="2" fill={isInner ? red : warn} />
        <rect x="51" y="88" width="14.5" height="6" rx="2" fill={isInner ? red : warn} />
        {isInner && (
          <text x="50" y="10" textAnchor="middle" fontSize="7.5" fill={warn} fontWeight="700">
            2 cánh trong
          </text>
        )}
      </svg>
    );
  }

  if (diagram === "pll-opp" || diagram === "pll-adj" || diagram === "pll-diag-corner") {
    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="PLL Parity 2D">
        <defs>
          <marker id="arrow-pll" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill={accent} />
          </marker>
          <marker id="arrow-pll-rev" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto">
            <path d="M6,0 L0,3 L6,6 Z" fill={accent} />
          </marker>
        </defs>
        <rect x="14" y="14" width="72" height="72" rx="6" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
        {Array.from({ length: 16 }).map((_, idx) => {
          const r = Math.floor(idx / 4);
          const c = idx % 4;
          return (
            <rect
              key={idx}
              x={18 + c * 16.5}
              y={18 + r * 16.5}
              width="14.5"
              height="14.5"
              rx="2.5"
              fill={yellow}
              opacity={0.85}
            />
          );
        })}
        {diagram === "pll-opp" && (
          <line
            x1="50"
            y1="27"
            x2="50"
            y2="73"
            stroke={accent}
            strokeWidth="3"
            markerStart="url(#arrow-pll-rev)"
            markerEnd="url(#arrow-pll)"
          />
        )}
        {diagram === "pll-adj" && (
          <line
            x1="50"
            y1="74"
            x2="74"
            y2="50"
            stroke={accent}
            strokeWidth="3"
            markerStart="url(#arrow-pll-rev)"
            markerEnd="url(#arrow-pll)"
          />
        )}
        {diagram === "pll-diag-corner" && (
          <line
            x1="26"
            y1="26"
            x2="74"
            y2="74"
            stroke={warn}
            strokeWidth="3"
            markerStart="url(#arrow-pll-rev)"
            markerEnd="url(#arrow-pll)"
          />
        )}
      </svg>
    );
  }

  if (
    diagram === "l2e-flip" ||
    diagram === "l2e-parity-5x5" ||
    diagram === "l2e-sym" ||
    diagram === "l2e-diag" ||
    diagram === "l2e-3cycle"
  ) {
    const is5x5 = puzzle === "5x5" || diagram === "l2e-parity-5x5" || diagram === "l2e-sym" || diagram === "l2e-3cycle";
    const rows = is5x5 ? [green, green, red] : [green, red];
    const rowsRight =
      diagram === "l2e-parity-5x5"
        ? [green, red, green]
        : diagram === "l2e-sym"
          ? [red, green, red]
          : diagram === "l2e-3cycle"
            ? [red, green, green]
            : is5x5
              ? [red, red, green]
              : [red, green];

    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="L2E 2D">
        <rect x="10" y="10" width="80" height="80" rx="8" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
        <text x="28" y="23" textAnchor="middle" fontSize="8" fill="#A1A1AA" fontWeight="700">
          Cạnh 1
        </text>
        <text x="72" y="23" textAnchor="middle" fontSize="8" fill="#A1A1AA" fontWeight="700">
          {diagram === "l2e-parity-5x5" ? "Mặt sau" : "Cạnh 2"}
        </text>
        {rows.map((col, i) => (
          <rect
            key={`l-${i}`}
            x="18"
            y={29 + i * (is5x5 ? 18 : 26)}
            width="20"
            height={is5x5 ? 14 : 21}
            rx="3"
            fill={col}
          />
        ))}
        {diagram !== "l2e-parity-5x5" &&
          rowsRight.map((col, i) => (
            <rect
              key={`r-${i}`}
              x="62"
              y={29 + i * (is5x5 ? 18 : 26)}
              width="20"
              height={is5x5 ? 14 : 21}
              rx="3"
              fill={col}
            />
          ))}
        {diagram === "l2e-parity-5x5" && (
          <g>
            <rect x="62" y="29" width="20" height="14" rx="3" fill={red} />
            <rect x="62" y="47" width="20" height="14" rx="3" fill={green} />
            <rect x="62" y="65" width="20" height="14" rx="3" fill={red} />
          </g>
        )}
        <path d="M43 52 L57 52" stroke={warn} strokeWidth="2.5" strokeDasharray="2 2" />
      </svg>
    );
  }

  // L2C diagrams (U center above F center)
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="L2C 2D">
      {/* Top U center */}
      <rect x="26" y="10" width="48" height="34" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
      <rect x="30" y="14" width="18" height="12" rx="2" fill={yellow} />
      <rect x="52" y="14" width="18" height="12" rx="2" fill={diagram === "l2c-oblique" ? green : yellow} />
      <rect x="30" y="28" width="18" height="12" rx="2" fill={diagram === "l2c-diag" ? green : yellow} />
      <rect x="52" y="28" width="18" height="12" rx="2" fill={diagram === "l2c-single" || diagram === "l2c-diag" ? green : yellow} />

      {/* Bottom F center */}
      <rect x="26" y="56" width="48" height="34" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
      <rect x="30" y="60" width="18" height="12" rx="2" fill={green} />
      <rect x="52" y="60" width="18" height="12" rx="2" fill={diagram === "l2c-single" || diagram === "l2c-diag" || diagram === "l2c-oblique" ? yellow : green} />
      <rect x="30" y="74" width="18" height="12" rx="2" fill={diagram === "l2c-diag" ? yellow : green} />
      <rect x="52" y="74" width="18" height="12" rx="2" fill={green} />

      {/* Swap indicator */}
      <path d="M50 46 L50 54" stroke={accent} strokeWidth="2.5" />
      <circle cx="84" cy="50" r="8" fill={muted} />
      <text x="84" y="53" textAnchor="middle" fontSize="8" fill={blue || orange} fontWeight="700">
        {puzzle}
      </text>
    </svg>
  );
}
