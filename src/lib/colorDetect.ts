/**
 * Thuật toán nhận diện màu Rubik chuẩn WCA (Hybrid HSV + CIELAB + Median Filter)
 * Tối ưu chống nhầm Trắng/Vàng dưới đèn vàng và Đỏ/Cam qua camera.
 */

export type WcaFace = "U" | "D" | "F" | "R" | "B" | "L";

export interface WcaColor {
  face: WcaFace;
  nameVi: string;
  hex: string;
  lab: [number, number, number];
}

export const WCA_PALETTE: WcaColor[] = [
  { face: "U", nameVi: "Trắng",      hex: "#FFFFFF", lab: [96,    0,   4] },
  { face: "D", nameVi: "Vàng",       hex: "#FFD500", lab: [85,   -4,  88] },
  { face: "F", nameVi: "Xanh lá",    hex: "#009B48", lab: [54,  -52,  36] },
  { face: "R", nameVi: "Đỏ",         hex: "#B90000", lab: [36,   56,  38] },
  { face: "B", nameVi: "Xanh dương", hex: "#0045AD", lab: [32,   14, -55] },
  { face: "L", nameVi: "Cam",        hex: "#FF5900", lab: [60,   48,  64] },
];

const COLOR_MAP: Record<WcaFace, WcaColor> = {
  U: WCA_PALETTE[0],
  D: WCA_PALETTE[1],
  F: WCA_PALETTE[2],
  R: WCA_PALETTE[3],
  B: WCA_PALETTE[4],
  L: WCA_PALETTE[5],
};

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function rgbToLab(
  r: number,
  g: number,
  b: number
): [number, number, number] {
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);

  const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750;
  const z = rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041;

  const f = (t: number) =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;

  const fx = f(x / 0.95047);
  const fy = f(y / 1.0);
  const fz = f(z / 1.08883);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function rgbToHsv(
  r: number,
  g: number,
  b: number
): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

export function deltaE(
  lab1: [number, number, number],
  lab2: [number, number, number]
): number {
  const dL = (lab1[0] - lab2[0]) * 0.55;
  const da = lab1[1] - lab2[1];
  const db = lab1[2] - lab2[2];
  return Math.sqrt(dL * dL + da * da + db * db);
}

export function nearestWcaColor(
  r: number,
  g: number,
  b: number,
  whiteRef?: [number, number, number]
): WcaColor {
  let cr = r;
  let cg = g;
  let cb = b;

  if (whiteRef && whiteRef[0] > 80 && whiteRef[1] > 80 && whiteRef[2] > 80) {
    const avg = (whiteRef[0] + whiteRef[1] + whiteRef[2]) / 3;
    cr = Math.min(255, Math.max(0, r * (avg / whiteRef[0])));
    cg = Math.min(255, Math.max(0, g * (avg / whiteRef[1])));
    cb = Math.min(255, Math.max(0, b * (avg / whiteRef[2])));
  }

  const [h, s, v] = rgbToHsv(cr, cg, cb);
  const lab = rgbToLab(cr, cg, cb);
  const [, aStar, bStar] = lab;
  const chroma = Math.hypot(aStar, bStar);

  // 1. Tách màu Trắng (bao gồm cả Trắng bị ám vàng nhẹ dưới đèn phòng: b* < 38, chroma < 40)
  if (v > 0.45 && ((s < 0.34 && chroma < 42) || (s < 0.46 && bStar < 38 && chroma < 40))) {
    return COLOR_MAP.U;
  }

  // 2. Tách nhóm màu bão hòa rõ bằng góc Hue (HSV)
  if (s >= 0.34) {
    // Xanh dương: 195° – 255°
    if (h >= 195 && h <= 255) return COLOR_MAP.B;
    // Xanh lá: 85° – 165°
    if (h >= 85 && h <= 165) return COLOR_MAP.F;
    // Vàng thật: đòi hỏi độ bão hòa cao (s >= 0.50) và trục vàng b* >= 42
    if (h >= 42 && h <= 76 && s >= 0.50 && bStar >= 42 && v > 0.40) {
      return COLOR_MAP.D;
    }
    // Cam vs Đỏ
    if (h >= 11 && h < 42 && v > 0.45) return COLOR_MAP.L;
    if (h >= 340 || h < 11) return COLOR_MAP.R;
  }

  // 3. Vùng giao thoa: đối chiếu khoảng cách CIELAB
  let best = WCA_PALETTE[0];
  let bestDE = Infinity;
  for (const color of WCA_PALETTE) {
    const de = deltaE(lab, color.lab);
    if (de < bestDE) {
      bestDE = de;
      best = color;
    }
  }
  return best;
}

export interface SampleResult {
  color: WcaColor;
  rgb: [number, number, number];
}

export function sampleCell(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number = 4,
  whiteRef?: [number, number, number]
): SampleResult {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  const step = Math.max(1, radius / 2);

  for (let dy = -radius; dy <= radius; dy += step) {
    for (let dx = -radius; dx <= radius; dx += step) {
      const px = Math.min(Math.max(Math.round(cx + dx), 0), width - 1);
      const py = Math.min(Math.max(Math.round(cy + dy), 0), height - 1);
      const idx = (py * width + px) * 4;
      rs.push(data[idx]);
      gs.push(data[idx + 1]);
      bs.push(data[idx + 2]);
    }
  }

  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);

  const mid = Math.floor(rs.length / 2);
  const medR = rs[mid] ?? 0;
  const medG = gs[mid] ?? 0;
  const medB = bs[mid] ?? 0;

  return {
    color: nearestWcaColor(medR, medG, medB, whiteRef),
    rgb: [medR, medG, medB],
  };
}