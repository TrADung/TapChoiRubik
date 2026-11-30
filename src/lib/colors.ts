export type FaceKey = "U" | "D" | "F" | "B" | "R" | "L" | "X";

export const WCA_COLORS: Record<FaceKey, { hex: string; name: string; label: string }> = {
  U: { hex: "#FFFFFF", name: "Trắng", label: "Đỉnh (U)" },
  D: { hex: "#FFD500", name: "Vàng", label: "Đáy (D)" },
  F: { hex: "#009B48", name: "Xanh lá", label: "Trước (F)" },
  R: { hex: "#B90000", name: "Đỏ", label: "Phải (R)" },
  B: { hex: "#0045AD", name: "Xanh dương", label: "Sau (B)" },
  L: { hex: "#FF5900", name: "Cam", label: "Trái (L)" },
  X: { hex: "#52525B", name: "Xám", label: "Chưa tô" },
};

export const PALETTE_FACES: Exclude<FaceKey, "X">[] = ["D", "U", "F", "R", "B", "L"];
