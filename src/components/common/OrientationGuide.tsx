"use client";

import React from "react";

interface OrientationGuideProps {
  /**
   * "wca": Trước Xanh lá, Trên Trắng, Dưới Vàng (dùng cho Scramble & Kociemba)
   * "cfop": Trước Xanh lá, Trên Vàng, Dưới Trắng (dùng cho Cross, F2L, OLL, PLL)
   */
  mode?: "wca" | "cfop";
  compact?: boolean;
}

export function OrientationGuide({
  mode = "wca",
  compact = false,
}: OrientationGuideProps) {
  const isWca = mode === "wca";

  const faces = [
    {
      key: "F",
      label: "Trước",
      colorName: "Xanh lá",
      hex: "#009B48",
      highlight: true,
    },
    {
      key: "U",
      label: "Trên",
      colorName: isWca ? "Trắng" : "Vàng",
      hex: isWca ? "#FFFFFF" : "#FFD500",
      highlight: true,
    },
    {
      key: "D",
      label: "Dưới",
      colorName: isWca ? "Vàng" : "Trắng",
      hex: isWca ? "#FFD500" : "#FFFFFF",
      highlight: false,
    },
    {
      key: "L",
      label: "Trái",
      colorName: "Cam",
      hex: "#FF5900",
      highlight: false,
    },
    {
      key: "R",
      label: "Phải",
      colorName: "Đỏ",
      hex: "#B90000",
      highlight: false,
    },
  ];

  const topHex = isWca ? "#FFFFFF" : "#FFD500";
  const frontHex = "#009B48";
  const rightHex = "#B90000";

  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-2.5 border-t border-amber-500/20 pt-2.5 text-xs">
      {/* Hình minh họa 3 mặt góc nhìn chuẩn (U - F - R) */}
      <div
        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2 py-1"
        title={`Góc cầm chuẩn: Trên ${isWca ? "Trắng" : "Vàng"}, Trước Xanh lá, Phải Đỏ`}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          className="shrink-0"
          aria-hidden="true"
        >
          {/* Mặt trên (U) */}
          <polygon
            points="12,2 21,7 12,12 3,7"
            fill={topHex}
            stroke="#09090B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Mặt trước bên trái (F) */}
          <polygon
            points="3,7 12,12 12,22 3,17"
            fill={frontHex}
            stroke="#09090B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Mặt phải (R) */}
          <polygon
            points="12,12 21,7 21,17 12,22"
            fill={rightHex}
            stroke="#09090B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
        <span className="font-medium text-amber-200/90">Tư thế cầm:</span>
      </div>

      {/* Các thẻ tâm màu định hướng */}
      <div className="flex flex-wrap items-center gap-1.5">
        {faces.map((f) => {
          if (compact && !f.highlight) return null;
          return (
            <span
              key={f.key}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 ${
                f.highlight
                  ? "border-amber-400/30 bg-amber-500/10 font-medium text-zinc-100"
                  : "border-white/10 bg-white/5 text-zinc-400"
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[2px] border border-black/50"
                style={{ backgroundColor: f.hex }}
              />
              <span>
                {f.label}: <strong className="font-semibold">{f.colorName}</strong>
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}