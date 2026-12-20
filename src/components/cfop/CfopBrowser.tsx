"use client";

import React, { useMemo, useState } from "react";
import { CROSS_CONCEPTS } from "@/data/cfop/cross";
import { F2L_CASES, F2L_GROUPS } from "@/data/cfop/f2l";
import { OLL_CASES, OLL_GROUPS } from "@/data/cfop/oll";
import { PLL_CASES, PLL_GROUPS } from "@/data/cfop/pll";
import { CfopCase, CfopStage } from "@/data/cfop/types";
import { invertAlg } from "@/lib/solvers/cubeState";
import { CaseSvg2D } from "./CaseSvg2D";
import { CaseModal3D } from "./CaseModal3D";
import { TwistyCube } from "./TwistyCube";
import { PUZZLE_LIST, PUZZLE_META, PuzzleType } from "@/lib/puzzles/nxnCube";
import { Ortega2x2Browser } from "../puzzles/Ortega2x2Browser";
import { BigCubesBrowser } from "../puzzles/BigCubesBrowser";
import {
  MegaminxBrowser,
  PyraminxBrowser,
} from "../puzzles/PyraminxMegaminxBrowser";

type LearnPuzzleType = PuzzleType | "pyraminx" | "megaminx";

const LEARN_PUZZLES: {
  id: LearnPuzzleType;
  label: string;
  methodName: string;
}[] = [
  ...PUZZLE_LIST.map((p) => ({
    id: p as LearnPuzzleType,
    label: PUZZLE_META[p].label,
    methodName: PUZZLE_META[p].methodName,
  })),
  { id: "pyraminx", label: "Pyraminx", methodName: "LBL" },
  { id: "megaminx", label: "Megaminx", methodName: "4LLL" },
];

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

const STAGES: { id: CfopStage; label: string; count: string; icon: string }[] = [
  { id: "cross", label: "Cross", count: "4 kỹ thuật", icon: "fa-solid fa-plus" },
  { id: "f2l", label: "F2L", count: "41 trường hợp", icon: "fa-solid fa-cubes" },
  { id: "oll", label: "OLL", count: "57 trường hợp", icon: "fa-solid fa-border-top-left" },
  { id: "pll", label: "PLL", count: "21 trường hợp", icon: "fa-solid fa-arrows-rotate" },
];

export function CfopBrowser() {
  const [puzzle, setPuzzle] = useState<LearnPuzzleType>("3x3");
  const [stage, setStage] = useState<CfopStage>("pll");
  const [query, setQuery] = useState("");
  const [onlyRotationless, setOnlyRotationless] = useState(false);
  const [modalCase, setModalCase] = useState<CfopCase | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeCrossId, setActiveCrossId] = useState<string>(CROSS_CONCEPTS[0].id);

  const casesForStage = useMemo(() => {
    if (stage === "f2l") return F2L_CASES;
    if (stage === "oll") return OLL_CASES;
    if (stage === "pll") return PLL_CASES;
    return [];
  }, [stage]);

  const groupsForStage = useMemo(() => {
    if (stage === "f2l") return [...F2L_GROUPS];
    if (stage === "oll") return [...OLL_GROUPS];
    if (stage === "pll") return [...PLL_GROUPS];
    return [];
  }, [stage]);

  const filteredCases = useMemo(() => {
    const q = normalizeText(query);
    return casesForStage.filter((c) => {
      if (stage === "f2l" && onlyRotationless && !c.rotationless) return false;
      if (!q) return true;
      const haystack = normalizeText(
        `${c.code} ${c.name} ${c.group} ${c.alg} ${c.altAlgs.join(" ")} ${c.aliases.join(" ")}`
      );
      return haystack.includes(q) || c.alg.toLowerCase().includes(query.toLowerCase().trim());
    });
  }, [casesForStage, query, stage, onlyRotationless]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1300);
  };

  const activeCross =
    CROSS_CONCEPTS.find((c) => c.id === activeCrossId) ?? CROSS_CONCEPTS[0];

  return (
    <div className="swiss-grid-bg min-h-[calc(100vh-3.5rem)] pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Puzzle Switcher (2x2 -> 6x6, Pyraminx, Megaminx) */}
        <div className="mb-5 flex flex-col items-center gap-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
            {LEARN_PUZZLES.map((meta) => {
              const active = puzzle === meta.id;
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setPuzzle(meta.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="font-mono font-bold">{meta.label}</span>
                  <span
                    className={`hidden rounded px-1.5 py-0.5 text-[10px] sm:inline ${
                      active
                        ? "bg-[var(--accent-contrast)]/15 text-[var(--accent-contrast)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {meta.methodName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {puzzle === "2x2" && <Ortega2x2Browser />}
        {(puzzle === "4x4" || puzzle === "5x5" || puzzle === "6x6") && (
          <BigCubesBrowser puzzle={puzzle} />
        )}
        {puzzle === "pyraminx" && <PyraminxBrowser />}
        {puzzle === "megaminx" && <MegaminxBrowser />}

        {puzzle === "3x3" && (
          <>
        {/* Stage Switcher Pills (Matching Ảnh 1) */}
        <div className="flex flex-col items-center gap-4">
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-xs">
            {STAGES.map((s) => {
              const active = stage === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setStage(s.id);
                    setQuery("");
                  }}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                    active
                      ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <i className={`${s.icon} text-xs`} />
                  <span>{s.label}</span>
                  <span
                    className={`hidden rounded-md px-1.5 py-0.5 text-[10px] font-medium sm:inline ${
                      active
                        ? "bg-[var(--accent-contrast)]/15 text-[var(--accent-contrast)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                    }`}
                  >
                    {s.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Smart Search Bar (for F2L, OLL, PLL) */}
          {stage !== "cross" && (
            <div className="flex w-full max-w-2xl flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm mã (OLL 51, PLL Jb, F2L 23), tiếng lóng (con cá, xe tăng, chữ T) hoặc công thức..."
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Xóa tìm kiếm"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <i className="fa-solid fa-xmark" />
                  </button>
                )}
              </div>

              {stage === "f2l" && (
                <button
                  type="button"
                  onClick={() => setOnlyRotationless((v) => !v)}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition ${
                    onlyRotationless
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <i className="fa-solid fa-ban" />
                  <span>Không xoay khối</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* CROSS GUIDE VIEW */}
        {stage === "cross" && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-3 lg:col-span-7">
              {CROSS_CONCEPTS.map((c) => {
                const active = c.id === activeCross.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCrossId(c.id)}
                    className={`rounded-2xl border p-5 text-left transition-all ${
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--bg-card)] shadow-sm"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)]/70 hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-[var(--text-primary)]">
                        {c.title}
                      </h2>
                      <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
                        {c.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {c.summary}
                    </p>
                    {active && (
                      <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                        {c.details.map((d, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <i className="fa-solid fa-check mt-0.5 text-[10px] text-emerald-500" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5">
              <div className="sticky top-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Minh họa 3D — {activeCross.badge}
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-500">
                    {activeCross.alg}
                  </span>
                </div>
                <TwistyCube
                  key={activeCross.id}
                  alg={activeCross.alg}
                  setupAlg={activeCross.setup}
                  stickering="Cross"
                  height={280}
                />
                <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 font-mono text-xs">
                  <div className="text-[var(--text-muted)]">
                    Setup: <span className="text-[var(--text-primary)]">{activeCross.setup}</span>
                  </div>
                  <div className="mt-1 text-[var(--text-muted)]">
                    Giải: <span className="font-bold text-emerald-500">{activeCross.alg}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* F2L / OLL / PLL CASE GRID */}
        {stage !== "cross" && (
          <div className="mt-8 space-y-10">
            {filteredCases.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
                <i className="fa-solid fa-cube mb-3 text-2xl text-[var(--text-muted)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Không tìm thấy trường hợp nào khớp với &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Thử tìm theo mã (VD: OLL 27, PLL Jb, F2L 15) hoặc tên tiếng Việt (con cá, xe tăng, chữ T).
                </p>
              </div>
            ) : (
              groupsForStage.map((groupName) => {
                const items = filteredCases.filter((c) => c.group === groupName);
                if (items.length === 0) return null;

                return (
                  <section key={groupName}>
                    <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                        {groupName}
                      </h2>
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {items.length} mẫu
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                      {items.map((item) => {
                        const setup = item.setupOverride ?? invertAlg(item.alg);
                        return (
                          <article
                            key={item.id}
                            className="group relative flex flex-col items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-all hover:border-[var(--border-strong)] hover:shadow-md"
                          >
                            {/* Top Badge */}
                            <div className="flex w-full items-center justify-between gap-1">
                              <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                                {item.code}
                              </span>
                              {item.rotationless && (
                                <span
                                  title="Không xoay khối"
                                  className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-500"
                                >
                                  0-rot
                                </span>
                              )}
                            </div>

                            {/* 2D SVG Illustration */}
                            <div
                              onClick={() => setModalCase(item)}
                              className="my-3 cursor-pointer transition-transform group-hover:scale-105"
                            >
                              <CaseSvg2D item={item} size={112} />
                            </div>

                            {/* Name */}
                            <p className="mb-2 line-clamp-1 text-center text-xs font-medium text-[var(--text-secondary)]">
                              {item.name}
                            </p>

                            {/* Solution Alg */}
                            <div className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2 text-center">
                              <p className="font-mono text-xs font-semibold leading-relaxed text-[var(--text-primary)]">
                                {item.alg}
                              </p>
                            </div>

                            {/* Setup + Copy + Xem 3D */}
                            <div className="mt-2.5 flex w-full items-center justify-between gap-1.5 pt-1 text-[11px]">
                              <button
                                type="button"
                                onClick={() => handleCopy(item.id, setup)}
                                title={`Setup: ${setup}`}
                                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                              >
                                <i
                                  className={
                                    copiedId === item.id
                                      ? "fa-solid fa-check text-emerald-500"
                                      : "fa-solid fa-copy"
                                  }
                                />
                                <span>Setup</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setModalCase(item)}
                                className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-semibold text-[var(--text-primary)] transition hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)]"
                              >
                                <i className="fa-solid fa-cube text-[10px]" />
                                <span>Xem 3D</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        )}
          </>
        )}
      </div>

      {/* 3D Modal */}
      <CaseModal3D
        key={modalCase?.id ?? "closed"}
        item={modalCase}
        onClose={() => setModalCase(null)}
      />
    </div>
  );
}
