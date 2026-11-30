"use client";

import React, { useMemo, useState } from "react";
import { FaceKey, WCA_COLORS } from "@/lib/colors";
import { CubeFace, CubeState, applyAlg, getSolvedState, invertAlg } from "@/lib/solvers/cubeState";
import { extractCrossEdges, solveCrossIDA, CrossSolution } from "@/lib/solvers/crossSolver";
import { ColorPalette } from "./ColorPalette";
import { TwistyCube } from "../cfop/TwistyCube";

function createMutedCrossTemplate(): CubeState {
  const s = getSolvedState();
  const faces: CubeFace[] = ["U", "R", "F", "D", "L", "B"];
  for (const f of faces) {
    for (let i = 0; i < 9; i++) {
      if (i !== 4) s[f][i] = "X";
    }
  }
  return s;
}

const EDGE_INDICES = new Set([1, 3, 5, 7]);

export function CrossPainter() {
  const [activeColor, setActiveColor] = useState<FaceKey>("D");
  const [state, setState] = useState<CubeState>(() => createMutedCrossTemplate());
  const [previewAlg, setPreviewAlg] = useState<string | null>(null);

  const crossEdges = useMemo(() => extractCrossEdges(state, "D"), [state]);

  const solutions: CrossSolution[] = useMemo(() => {
    if (!crossEdges) return [];
    return solveCrossIDA(crossEdges, 3, 8);
  }, [crossEdges]);

  const paintEdge = (face: CubeFace, idx: number) => {
    if (!EDGE_INDICES.has(idx)) return;
    setState((prev) => {
      const next = { ...prev, [face]: [...prev[face]] };
      next[face][idx] = activeColor;
      return next;
    });
  };

  const randomizeCross = () => {
    const moves = ["R", "R'", "R2", "L", "L'", "U", "U'", "U2", "F", "F'", "D", "D'", "B", "B'"];
    const seq = Array.from({ length: 7 }, () => moves[Math.floor(Math.random() * moves.length)]).join(" ");
    const scrambled = applyAlg(getSolvedState(), seq);
    // Mute corners so user focuses on the 4 cross edges
    const muted = createMutedCrossTemplate();
    const faces: CubeFace[] = ["U", "R", "F", "D", "L", "B"];
    for (const f of faces) {
      for (const idx of [1, 3, 5, 7]) {
        const col = scrambled[f][idx];
        // Keep sticker if it's part of a cross edge
        if (col === "D") muted[f][idx] = col;
      }
    }
    // Actually keep all 4 cross edges' both stickers
    const edgePairs: [[CubeFace, number], [CubeFace, number]][] = [
      [["U", 7], ["F", 1]], [["U", 5], ["R", 1]], [["U", 1], ["B", 1]], [["U", 3], ["L", 1]],
      [["F", 5], ["R", 3]], [["B", 3], ["R", 5]], [["B", 5], ["L", 3]], [["F", 3], ["L", 5]],
      [["D", 1], ["F", 7]], [["D", 5], ["R", 7]], [["D", 7], ["B", 7]], [["D", 3], ["L", 7]],
    ];
    for (const [a, b] of edgePairs) {
      const ca = scrambled[a[0]][a[1]];
      const cb = scrambled[b[0]][b[1]];
      if (ca === "D" || cb === "D") {
        muted[a[0]][a[1]] = ca;
        muted[b[0]][b[1]] = cb;
      }
    }
    setState(muted);
    setPreviewAlg(null);
  };

  const renderFaceGrid = (face: CubeFace, label: string) => (
    <div className="flex flex-col items-center">
      <span className="mb-1 font-mono text-[10px] font-bold text-[var(--text-muted)]">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
        {state[face].map((col, idx) => {
          const isEdge = EDGE_INDICES.has(idx);
          return (
            <button
              key={`${face}-${idx}`}
              type="button"
              disabled={!isEdge}
              onClick={() => paintEdge(face, idx)}
              className={`h-7 w-7 rounded-sm border border-black/30 transition sm:h-8 sm:w-8 ${
                isEdge
                  ? "cursor-pointer hover:scale-105"
                  : idx === 4
                  ? "cursor-default"
                  : "cursor-not-allowed opacity-35"
              }`}
              style={{ backgroundColor: WCA_COLORS[col].hex }}
              aria-label={`${face} ${idx}`}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Tự vẽ Cross & Tìm đường ngắn nhất (IDA* ≤ 8 bước)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Chỉ cần tô 4 viên cạnh chữ thập Trắng (tối đa 8 ô cạnh) tại vị trí hiện tại.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={randomizeCross}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <i className="fa-solid fa-dice mr-1.5" />
              Ngẫu nhiên
            </button>
            <button
              type="button"
              onClick={() => {
                setState(createMutedCrossTemplate());
                setPreviewAlg(null);
              }}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <i className="fa-solid fa-eraser mr-1.5" />
              Xóa
            </button>
          </div>
        </div>

        <div className="mt-4">
          <ColorPalette
            activeColor={activeColor}
            onSelect={setActiveColor}
            allowed={["D", "F", "R", "B", "L", "X"]}
          />
        </div>

        {/* 6-face Cross Net */}
        <div className="mt-5 flex flex-col items-center gap-2 overflow-x-auto pb-2">
          <div className="grid grid-cols-4 gap-2">
            <div />
            {renderFaceGrid("U", "U (Vàng)")}
            <div />
            <div />
            {renderFaceGrid("L", "L (Cam)")}
            {renderFaceGrid("F", "F (Lá)")}
            {renderFaceGrid("R", "R (Đỏ)")}
            {renderFaceGrid("B", "B (Dương)")}
            <div />
            {renderFaceGrid("D", "D (Trắng)")}
            <div />
            <div />
          </div>
        </div>
      </div>

      {/* Right: Top 3 IDA* Solutions */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Top 3 lời giải Cross tối ưu (IDA*)
          </h3>

          {!crossEdges ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center">
              <i className="fa-solid fa-plus mb-2 text-xl text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Chưa đủ 4 viên cạnh Cross
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Hãy tô đủ 4 cặp cạnh: Trắng-Lá, Trắng-Đỏ, Trắng-Dương, Trắng-Cam (hoặc bấm &ldquo;Ngẫu nhiên&rdquo;).
              </p>
            </div>
          ) : solutions.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--text-secondary)]">
              Không tìm thấy lời giải trong 8 bước. Kiểm tra lại màu cạnh vừa tô.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {solutions.map((sol, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-500">
                        #{idx + 1} · {sol.moves} bước
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
                      {sol.alg}
                    </p>
                  </div>
                  {sol.moves > 0 && (
                    <button
                      type="button"
                      onClick={() => setPreviewAlg(sol.alg)}
                      className="shrink-0 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:opacity-90"
                    >
                      <i className="fa-solid fa-cube mr-1" />
                      3D
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {previewAlg && (
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
              <TwistyCube
                key={previewAlg}
                alg={previewAlg}
                setupAlg={invertAlg(previewAlg)}
                stickering="Cross"
                height={220}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
