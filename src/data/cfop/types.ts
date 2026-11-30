export type CfopStage = "cross" | "f2l" | "oll" | "pll";

export interface PllArrow {
  from: number; // 0..8 index on U face
  to: number;   // 0..8 index on U face
  bidirectional?: boolean;
}

export interface CfopCase {
  id: string;
  stage: CfopStage;
  code: string;        // e.g., "F2L 1", "OLL 27", "Jb"
  name: string;        // Vietnamese / descriptive name
  group: string;       // Subgroup name
  alg: string;         // Primary optimal fingertrick algorithm
  altAlgs: string[];   // Alternative algorithms
  rotationless?: boolean;
  rotationlessAlg?: string;
  emptySlotAlg?: string;
  note?: string;       // Short tip or recognition cue
  aliases: string[];   // Search aliases (Vietnamese slang + international codes)
  arrows?: PllArrow[]; // For PLL 2D SVG red arrows
  setupOverride?: string; // Optional explicit setup if different from inverse(alg)
}

export interface CrossConcept {
  id: string;
  title: string;
  badge: string;
  summary: string;
  details: string[];
  setup: string;
  alg: string;
}
