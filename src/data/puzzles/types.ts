export interface OrtegaCase {
  id: string;
  code: string;
  name: string;
  stage: "face" | "oll" | "pbl";
  alg: string;
  altAlgs: string[];
  description: string;
  /** 4 ô mặt trên (0:TL, 1:TR, 2:BL, 3:BR): 1 = đã hướng đúng màu đối diện, 0 = chưa */
  topMask?: [number, number, number, number];
  /** Thanh cạnh bên cho OLL 2x2: [BackL, BackR, RightT, RightB, FrontR, FrontL, LeftB, LeftT] */
  sideMask?: [number, number, number, number, number, number, number, number];
  /** Mô tả hoán vị PBL cho tầng trên & tầng dưới */
  pblPattern?: {
    top: "adj" | "diag" | "solved";
    bottom: "adj" | "diag" | "solved";
  };
}

export interface BigCubeStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  details: string[];
  keyTip: string;
}

export type BigCubeDiagramType =
  | "oll-parity"
  | "oll-parity-inner"
  | "pll-opp"
  | "pll-adj"
  | "pll-diag-corner"
  | "l2e-flip"
  | "l2e-parity-5x5"
  | "l2e-sym"
  | "l2e-diag"
  | "l2e-3cycle"
  | "l2c-single"
  | "l2c-diag"
  | "l2c-oblique";

export interface BigCubeCase {
  id: string;
  puzzle: "4x4" | "5x5" | "6x6";
  category: "OLL Parity" | "PLL Parity" | "L2E (2 cạnh cuối)" | "L2C (2 tâm cuối)";
  code: string;
  name: string;
  alg: string;
  altAlgs?: string[];
  description: string;
  recognition: string;
  diagram: BigCubeDiagramType;
}

export interface InnerNotationItem {
  symbol: string;
  meaning: string;
  example: string;
}
