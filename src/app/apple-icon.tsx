import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090B",
          borderRadius: 40,
        }}
      >
        <svg width="144" height="144" viewBox="0 0 64 64" fill="none">
          <polygon points="32,10.5 50,21 32,31.5 14,21" fill="#FFFFFF" />
          <polygon points="14,21 32,31.5 32,52.5 14,42" fill="#E81E25" />
          <polygon points="32,31.5 50,21 50,42 32,52.5" fill="#0E4BB4" />
          <g stroke="#09090B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="32,10.5 50,21 50,42 32,52.5 14,42 14,21" fill="none" strokeWidth="2.2" />
            <line x1="32" y1="31.5" x2="32" y2="52.5" strokeWidth="2" />
            <line x1="32" y1="31.5" x2="14" y2="21" strokeWidth="2" />
            <line x1="32" y1="31.5" x2="50" y2="21" strokeWidth="2" />
            <line x1="26" y1="14" x2="44" y2="24.5" />
            <line x1="20" y1="17.5" x2="38" y2="28" />
            <line x1="38" y1="14" x2="20" y2="24.5" />
            <line x1="44" y1="17.5" x2="26" y2="28" />
            <line x1="20" y1="24.5" x2="20" y2="45.5" />
            <line x1="26" y1="28" x2="26" y2="49" />
            <line x1="14" y1="28" x2="32" y2="38.5" />
            <line x1="14" y1="35" x2="32" y2="45.5" />
            <line x1="38" y1="28" x2="38" y2="49" />
            <line x1="44" y1="24.5" x2="44" y2="45.5" />
            <line x1="50" y1="28" x2="32" y2="38.5" />
            <line x1="50" y1="35" x2="32" y2="45.5" />
          </g>
          <g transform="translate(32, 21) scale(1, 0.57) rotate(-26)">
            <path d="M-4.5,-2.5 L-2.5,-4.5 L2.5,-4.5 L4.5,-2.5 L4.5,2.5 L2.5,4.5 L-2.5,4.5 L-4.5,2.5 Z" fill="#0052C2" />
            <path d="M-3,-1 L-1,-3 L3,-3 M3,-3 L3,1 M-1,-1 L1,-1 L1,3 M-3,1 L-3,3 L0,3" stroke="#FFFFFF" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="0.2" cy="-0.2" r="0.75" fill="#FFFFFF" />
          </g>
        </svg>
      </div>
    ),
    { ...size }
  );
}