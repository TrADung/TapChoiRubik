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
  const neutral = "#33363F";
  const border = "#09090B";
  const accent = "#10B981";
  const warn = "#F59E0B";

  const n = puzzle === "4x4" ? 4 : puzzle === "5x5" ? 5 : 6;
  const boardSize = 68;
  const boardX = 16;
  const boardY = 12;
  const gap = 1.8;
  const cellSize = (boardSize - gap * (n - 1)) / n;

  if (diagram === "oll-parity" || diagram === "oll-parity-inner") {
    const isInner = diagram === "oll-parity-inner";
    const isFlippedCol = (c: number) => {
      if (n === 4) return c === 1 || c === 2;
      if (n === 5) return c === 1 || c === 3;
      // 6x6: outer wings are 1 & 4, inner wings are 2 & 3
      return isInner ? c === 2 || c === 3 : c === 1 || c === 2 || c === 3 || c === 4;
    };

    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="OLL Parity 2D">
        <rect
          x={boardX - 3}
          y={boardY - 3}
          width={boardSize + 6}
          height={boardSize + 6}
          rx="5"
          fill="#18181B"
          stroke="#3F3F46"
          strokeWidth="1.5"
        />
        {/* N x N Square Top Face */}
        {Array.from({ length: n * n }).map((_, idx) => {
          const r = Math.floor(idx / n);
          const c = idx % n;
          const isFlipped = r === n - 1 && isFlippedCol(c);
          return (
            <rect
              key={idx}
              x={boardX + c * (cellSize + gap)}
              y={boardY + r * (cellSize + gap)}
              width={cellSize}
              height={cellSize}
              rx="2.5"
              fill={isFlipped ? green : yellow}
              stroke={isFlipped ? "#FFFFFF" : border}
              strokeWidth={isFlipped ? "1.6" : "1.8"}
            />
          );
        })}

        {/* Front (UF) edge strip */}
        {Array.from({ length: n }).map((_, c) => {
          const isFlipped = isFlippedCol(c);
          return (
            <rect
              key={`f-${c}`}
              x={boardX + c * (cellSize + gap)}
              y={boardY + boardSize + 6}
              width={cellSize}
              height={7}
              rx="2.5"
              fill={isFlipped ? yellow : green}
              stroke={isFlipped ? "#FFFFFF" : border}
              strokeWidth={isFlipped ? "1.6" : "1.8"}
            />
          );
        })}
        {isInner && (
          <text x="50" y="7" textAnchor="middle" fontSize="6.8" fill={warn} fontWeight="700">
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
        <rect
          x={boardX - 3}
          y={16 - 3}
          width={boardSize + 6}
          height={boardSize + 6}
          rx="5"
          fill="#18181B"
          stroke="#3F3F46"
          strokeWidth="1.5"
        />
        {Array.from({ length: n * n }).map((_, idx) => {
          const r = Math.floor(idx / n);
          const c = idx % n;
          return (
            <rect
              key={idx}
              x={boardX + c * (cellSize + gap)}
              y={16 + r * (cellSize + gap)}
              width={cellSize}
              height={cellSize}
              rx="2.5"
              fill={yellow}
              stroke={border}
              strokeWidth="1.8"
            />
          );
        })}
        {diagram === "pll-opp" && (
          <line
            x1="50"
            y1="25"
            x2="50"
            y2="75"
            stroke={accent}
            strokeWidth="3"
            markerStart="url(#arrow-pll-rev)"
            markerEnd="url(#arrow-pll)"
          />
        )}
        {diagram === "pll-adj" && (
          <line
            x1="50"
            y1="75"
            x2="75"
            y2="50"
            stroke={accent}
            strokeWidth="3"
            markerStart="url(#arrow-pll-rev)"
            markerEnd="url(#arrow-pll)"
          />
        )}
        {diagram === "pll-diag-corner" && (
          <line
            x1="25"
            y1="25"
            x2="75"
            y2="75"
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
    const is5x5 =
      puzzle === "5x5" ||
      diagram === "l2e-parity-5x5" ||
      diagram === "l2e-sym" ||
      diagram === "l2e-3cycle";
    const rows = is5x5 ? [green, green, red] : [green, red];
    const rowsRight =
      diagram === "l2e-parity-5x5"
        ? [red, green, red]
        : diagram === "l2e-sym"
          ? [red, green, red]
          : diagram === "l2e-3cycle"
            ? [red, green, green]
            : is5x5
              ? [red, red, green]
              : [red, green];

    const tileSize = is5x5 ? 16 : 22;

    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="L2E 2D">
        <rect
          x="10"
          y="10"
          width="80"
          height="80"
          rx="6"
          fill="#18181B"
          stroke="#3F3F46"
          strokeWidth="1.5"
        />
        <text x="28" y="23" textAnchor="middle" fontSize="8" fill="#A1A1AA" fontWeight="700">
          {diagram === "l2e-parity-5x5" ? "Mặt U" : "Cạnh 1"}
        </text>
        <text x="72" y="23" textAnchor="middle" fontSize="8" fill="#A1A1AA" fontWeight="700">
          {diagram === "l2e-parity-5x5" ? "Mặt F" : "Cạnh 2"}
        </text>
        {rows.map((col, i) => {
          const isFlippedCenter = diagram === "l2e-parity-5x5" && i === 1;
          return (
            <rect
              key={`l-${i}`}
              x={28 - tileSize / 2}
              y={29 + i * (tileSize + 3)}
              width={tileSize}
              height={tileSize}
              rx="2.5"
              fill={diagram === "l2e-parity-5x5" ? (isFlippedCenter ? green : yellow) : col}
              stroke={isFlippedCenter ? "#FFFFFF" : border}
              strokeWidth={isFlippedCenter ? "1.6" : "1.8"}
            />
          );
        })}
        {rowsRight.map((col, i) => {
          const isFlippedCenter = diagram === "l2e-parity-5x5" && i === 1;
          return (
            <rect
              key={`r-${i}`}
              x={72 - tileSize / 2}
              y={29 + i * (tileSize + 3)}
              width={tileSize}
              height={tileSize}
              rx="2.5"
              fill={diagram === "l2e-parity-5x5" ? (isFlippedCenter ? yellow : green) : col}
              stroke={isFlippedCenter ? "#FFFFFF" : border}
              strokeWidth={isFlippedCenter ? "1.6" : "1.8"}
            />
          );
        })}
        <path d="M43 53 L57 53" stroke={warn} strokeWidth="2.5" strokeDasharray="2 2" />
      </svg>
    );
  }

  // L2C diagrams (True square U center above F center)
  const centerGrid = puzzle === "4x4" ? 2 : puzzle === "5x5" ? 3 : 4;
  const cBox = 38;
  const cGap = 1.6;
  const cCell = (cBox - 6 - cGap * (centerGrid - 1)) / centerGrid;

  const getUCenterFill = (r: number, c: number) => {
    const isLastRow = r === centerGrid - 1;
    const isFirstRow = r === 0;
    const isLastCol = c === centerGrid - 1;
    const isFirstCol = c === 0;
    if (diagram === "l2c-single" && isLastRow && isLastCol) return green;
    if (diagram === "l2c-diag" && ((isLastRow && isFirstCol) || (isFirstRow && isLastCol))) return green;
    if (diagram === "l2c-oblique" && isFirstRow && isLastCol) return green;
    return yellow;
  };

  const getFCenterFill = (r: number, c: number) => {
    const isFirstRow = r === 0;
    const isLastRow = r === centerGrid - 1;
    const isFirstCol = c === 0;
    const isLastCol = c === centerGrid - 1;
    if (diagram === "l2c-single" && isFirstRow && isLastCol) return yellow;
    if (diagram === "l2c-diag" && ((isFirstRow && isLastCol) || (isLastRow && isFirstCol))) return yellow;
    if (diagram === "l2c-oblique" && isFirstRow && isLastCol) return yellow;
    return green;
  };

  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-label="L2C 2D">
      {/* Top U center (Square) */}
      <rect x="31" y="7" width={cBox} height={cBox} rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
      {Array.from({ length: centerGrid * centerGrid }).map((_, idx) => {
        const r = Math.floor(idx / centerGrid);
        const c = idx % centerGrid;
        return (
          <rect
            key={`u-${idx}`}
            x={34 + c * (cCell + cGap)}
            y={10 + r * (cCell + cGap)}
            width={cCell}
            height={cCell}
            rx="2.5"
            fill={getUCenterFill(r, c)}
            stroke={border}
            strokeWidth="1.8"
          />
        );
      })}

      {/* Bottom F center (Square) */}
      <rect x="31" y="55" width={cBox} height={cBox} rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
      {Array.from({ length: centerGrid * centerGrid }).map((_, idx) => {
        const r = Math.floor(idx / centerGrid);
        const c = idx % centerGrid;
        return (
          <rect
            key={`f-${idx}`}
            x={34 + c * (cCell + cGap)}
            y={58 + r * (cCell + cGap)}
            width={cCell}
            height={cCell}
            rx="2.5"
            fill={getFCenterFill(r, c)}
            stroke={border}
            strokeWidth="1.8"
          />
        );
      })}

      {/* Swap indicator */}
      <path d="M50 47 L50 53" stroke={accent} strokeWidth="2.5" />
      <circle cx="84" cy="50" r="8.5" fill={neutral} stroke={border} strokeWidth="1.8" />
      <text x="84" y="53" textAnchor="middle" fontSize="7.5" fill="#FFFFFF" fontWeight="700">
        {puzzle}
      </text>
    </svg>
  );
}
