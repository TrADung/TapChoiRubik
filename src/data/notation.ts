import { PuzzleType } from "@/lib/puzzles/nxnCube";

export type NotationCategoryId =
  | "basic"
  | "wide"
  | "wide3"
  | "inner"
  | "slice"
  | "rotation";

export interface NotationItem {
  symbol: string;
  title: string;
  category: NotationCategoryId;
  description: string;
  fingertrick?: string;
  puzzles?: PuzzleType[];
}

export const NOTATION_CATEGORIES: {
  id: NotationCategoryId;
  label: string;
  subtitle: string;
  puzzles: PuzzleType[];
}[] = [
  {
    id: "basic",
    label: "Mặt cơ bản (Outer Moves)",
    subtitle:
      "Xoay 1 lớp ngoài cùng 90° hoặc 180°. Dấu (') là ngược chiều kim đồng hồ khi nhìn thẳng vào mặt đó.",
    puzzles: ["2x2", "3x3", "4x4", "5x5", "6x6"],
  },
  {
    id: "wide",
    label: "Xoay 2 lớp ngoài (Wide Moves)",
    subtitle:
      "Rw, Lw, Uw, Dw, Fw, Bw (hoặc r, u, f...): xoay đồng thời 2 lớp ngoài cùng.",
    puzzles: ["3x3", "4x4", "5x5", "6x6"],
  },
  {
    id: "wide3",
    label: "Xoay 3 lớp ngoài (3-Layer Wide)",
    subtitle:
      "3Rw, 3Uw, 3Fw...: xoay đồng thời 3 lớp ngoài cùng (trên 6×6 là xoay tới tâm).",
    puzzles: ["5x5", "6x6"],
  },
  {
    id: "inner",
    label: "Xoay riêng lớp trong (Inner Slice)",
    subtitle:
      "2R, 2U, 3R...: chỉ xoay duy nhất lớp trong thứ 2 hoặc thứ 3, rất hay dùng trong Parity.",
    puzzles: ["4x4", "6x6"],
  },
  {
    id: "slice",
    label: "Xoay tầng giữa (Slice Moves)",
    subtitle: "M theo chiều L, E theo chiều D, S theo chiều F (chỉ có trên khối lẻ 3×3, 5×5).",
    puzzles: ["3x3", "5x5"],
  },
  {
    id: "rotation",
    label: "Xoay cả khối (Cube Rotations)",
    subtitle: "x theo chiều R, y theo chiều U, z theo chiều F. Dùng để đổi góc nhìn.",
    puzzles: ["2x2", "3x3", "4x4", "5x5", "6x6"],
  },
];

export const NOTATION_ITEMS: NotationItem[] = [
  // Basic
  { symbol: "R", title: "Right (Phải lên)", category: "basic", description: "Xoay mặt phải 90° theo chiều kim đồng hồ (đẩy lên).", fingertrick: "Cổ tay phải xoay lên" },
  { symbol: "R'", title: "Right Prime (Phải xuống)", category: "basic", description: "Xoay mặt phải 90° ngược chiều kim đồng hồ (kéo xuống).", fingertrick: "Cổ tay phải xoay xuống" },
  { symbol: "R2", title: "Right 2 (Phải 180°)", category: "basic", description: "Xoay mặt phải 180°.", fingertrick: "Double flick cổ tay phải" },

  { symbol: "L", title: "Left (Trái xuống)", category: "basic", description: "Xoay mặt trái 90° theo chiều kim đồng hồ (kéo xuống).", fingertrick: "Cổ tay trái xoay xuống" },
  { symbol: "L'", title: "Left Prime (Trái lên)", category: "basic", description: "Xoay mặt trái 90° ngược chiều kim đồng hồ (đẩy lên).", fingertrick: "Cổ tay trái xoay lên" },
  { symbol: "L2", title: "Left 2 (Trái 180°)", category: "basic", description: "Xoay mặt trái 180°.", fingertrick: "Cổ tay trái 180°" },

  { symbol: "U", title: "Up (Trên sang trái)", category: "basic", description: "Xoay mặt trên 90° theo chiều kim đồng hồ.", fingertrick: "Ngón trỏ phải gạt từ phải sang trái" },
  { symbol: "U'", title: "Up Prime (Trên sang phải)", category: "basic", description: "Xoay mặt trên 90° ngược chiều kim đồng hồ.", fingertrick: "Ngón trỏ trái gạt từ trái sang phải" },
  { symbol: "U2", title: "Up 2 (Trên 180°)", category: "basic", description: "Xoay mặt trên 180°.", fingertrick: "Double flick trỏ + giữa phải" },

  { symbol: "D", title: "Down (Đáy sang phải)", category: "basic", description: "Xoay mặt đáy 90° theo chiều kim đồng hồ (khi nhìn từ đáy lên).", fingertrick: "Ngón áp út trái đẩy" },
  { symbol: "D'", title: "Down Prime (Đáy sang trái)", category: "basic", description: "Xoay mặt đáy 90° ngược chiều kim đồng hồ.", fingertrick: "Ngón áp út phải đẩy" },
  { symbol: "D2", title: "Down 2 (Đáy 180°)", category: "basic", description: "Xoay mặt đáy 180°.", fingertrick: "Double flick áp út + út" },

  { symbol: "F", title: "Front (Trước xuôi)", category: "basic", description: "Xoay mặt trước 90° theo chiều kim đồng hồ.", fingertrick: "Ngón trỏ phải ấn xuống" },
  { symbol: "F'", title: "Front Prime (Trước ngược)", category: "basic", description: "Xoay mặt trước 90° ngược chiều kim đồng hồ.", fingertrick: "Ngón cái phải đẩy lên hoặc trỏ trái ấn" },
  { symbol: "F2", title: "Front 2 (Trước 180°)", category: "basic", description: "Xoay mặt trước 180°.", fingertrick: "Trỏ + giữa phải ấn" },

  { symbol: "B", title: "Back (Sau xuôi)", category: "basic", description: "Xoay mặt sau 90° theo chiều kim đồng hồ (nhìn từ phía sau).", fingertrick: "Áp út phải kéo" },
  { symbol: "B'", title: "Back Prime (Sau ngược)", category: "basic", description: "Xoay mặt sau 90° ngược chiều kim đồng hồ.", fingertrick: "Áp út trái kéo" },
  { symbol: "B2", title: "Back 2 (Sau 180°)", category: "basic", description: "Xoay mặt sau 180°.", fingertrick: "Double flick mặt sau" },

  // Wide moves (2 layers)
  { symbol: "Rw", title: "Wide R (2 lớp phải lên)", category: "wide", description: "Xoay đồng thời 2 lớp ngoài bên phải theo chiều R (trên 3×3 viết là r hoặc Rw)." },
  { symbol: "Rw'", title: "Wide R' (2 lớp phải xuống)", category: "wide", description: "Xoay đồng thời 2 lớp ngoài bên phải ngược chiều R." },
  { symbol: "Rw2", title: "Wide R2 (2 lớp phải 180°)", category: "wide", description: "Xoay đồng thời 2 lớp ngoài bên phải 180°." },
  { symbol: "Lw", title: "Wide L (2 lớp trái xuống)", category: "wide", description: "Xoay đồng thời 2 lớp ngoài bên trái theo chiều L." },
  { symbol: "Lw'", title: "Wide L' (2 lớp trái lên)", category: "wide", description: "Xoay đồng thời 2 lớp ngoài bên trái ngược chiều L." },
  { symbol: "Uw", title: "Wide U (2 lớp trên)", category: "wide", description: "Xoay đồng thời 2 lớp trên cùng theo chiều U." },
  { symbol: "Uw'", title: "Wide U' (2 lớp trên ngược)", category: "wide", description: "Xoay đồng thời 2 lớp trên cùng ngược chiều U." },
  { symbol: "Uw2", title: "Wide U2 (2 lớp trên 180°)", category: "wide", description: "Xoay đồng thời 2 lớp trên cùng 180° (hay dùng trong PLL Parity)." },
  { symbol: "Dw", title: "Wide D (2 lớp đáy)", category: "wide", description: "Xoay đồng thời 2 lớp đáy theo chiều D." },
  { symbol: "Fw", title: "Wide F (2 lớp trước)", category: "wide", description: "Xoay đồng thời 2 lớp trước theo chiều F." },
  { symbol: "Fw'", title: "Wide F' (2 lớp trước ngược)", category: "wide", description: "Xoay đồng thời 2 lớp trước ngược chiều F." },
  { symbol: "Bw", title: "Wide B (2 lớp sau)", category: "wide", description: "Xoay đồng thời 2 lớp sau theo chiều B." },

  // 3-Layer Wide (5x5 & 6x6)
  { symbol: "3Rw", title: "3-Layer Wide R", category: "wide3", description: "Xoay đồng thời 3 lớp ngoài bên phải theo chiều R.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Rw'", title: "3-Layer Wide R'", category: "wide3", description: "Xoay đồng thời 3 lớp ngoài bên phải ngược chiều R.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Rw2", title: "3-Layer Wide R2", category: "wide3", description: "Xoay đồng thời 3 lớp ngoài bên phải 180°.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Lw", title: "3-Layer Wide L", category: "wide3", description: "Xoay đồng thời 3 lớp ngoài bên trái theo chiều L.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Lw'", title: "3-Layer Wide L'", category: "wide3", description: "Xoay đồng thời 3 lớp ngoài bên trái ngược chiều L.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Uw", title: "3-Layer Wide U", category: "wide3", description: "Xoay đồng thời 3 lớp trên cùng theo chiều U.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Uw'", title: "3-Layer Wide U'", category: "wide3", description: "Xoay đồng thời 3 lớp trên cùng ngược chiều U.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Dw", title: "3-Layer Wide D", category: "wide3", description: "Xoay đồng thời 3 lớp đáy theo chiều D.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Fw", title: "3-Layer Wide F", category: "wide3", description: "Xoay đồng thời 3 lớp trước theo chiều F.", puzzles: ["5x5", "6x6"] },
  { symbol: "3Bw", title: "3-Layer Wide B", category: "wide3", description: "Xoay đồng thời 3 lớp sau theo chiều B.", puzzles: ["5x5", "6x6"] },

  // Inner Slice moves (4x4 & 6x6)
  { symbol: "2R", title: "Inner Right (Lớp trong 2)", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 bên phải theo chiều R (giữ nguyên mặt R ngoài).", puzzles: ["4x4", "6x6"] },
  { symbol: "2R'", title: "Inner Right Prime", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 bên phải ngược chiều R.", puzzles: ["4x4", "6x6"] },
  { symbol: "2R2", title: "Inner Right 180°", category: "inner", description: "Xoay lớp trong thứ 2 bên phải 180° — bước chủ lực của PLL Parity.", puzzles: ["4x4", "6x6"] },
  { symbol: "2L", title: "Inner Left (Lớp trong 2)", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 bên trái theo chiều L.", puzzles: ["4x4", "6x6"] },
  { symbol: "2U", title: "Inner Up (Lớp trong 2)", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 phía trên theo chiều U.", puzzles: ["4x4", "6x6"] },
  { symbol: "2U'", title: "Inner Up Prime", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 phía trên ngược chiều U.", puzzles: ["4x4", "6x6"] },
  { symbol: "2D", title: "Inner Down", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 phía đáy theo chiều D.", puzzles: ["4x4", "6x6"] },
  { symbol: "2F", title: "Inner Front", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 phía trước theo chiều F.", puzzles: ["4x4", "6x6"] },
  { symbol: "2B", title: "Inner Back", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 2 phía sau theo chiều B.", puzzles: ["4x4", "6x6"] },
  { symbol: "3R", title: "Inner 3rd Right (Lớp 3)", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 3 bên phải (kề tâm 6×6).", puzzles: ["6x6"] },
  { symbol: "3R'", title: "Inner 3rd Right Prime", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 3 bên phải ngược chiều R.", puzzles: ["6x6"] },
  { symbol: "3R2", title: "Inner 3rd Right 180°", category: "inner", description: "Xoay lớp trong thứ 3 bên phải 180° (dùng trong PLL Parity 6×6).", puzzles: ["6x6"] },
  { symbol: "3L", title: "Inner 3rd Left", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 3 bên trái theo chiều L.", puzzles: ["6x6"] },
  { symbol: "3U", title: "Inner 3rd Up", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 3 phía trên theo chiều U.", puzzles: ["6x6"] },
  { symbol: "3F", title: "Inner 3rd Front", category: "inner", description: "Chỉ xoay duy nhất lớp trong thứ 3 phía trước theo chiều F.", puzzles: ["6x6"] },

  // Slice moves (odd cubes: 3x3, 5x5)
  { symbol: "M", title: "Middle (Theo chiều L)", category: "slice", description: "Xoay tầng giữa dọc theo chiều mặt L (kéo xuống về phía trước).", puzzles: ["3x3", "5x5"] },
  { symbol: "M'", title: "Middle Prime (Theo chiều L')", category: "slice", description: "Xoay tầng giữa dọc ngược chiều L (đẩy lên, rất hay dùng trong PLL H/Z/U).", fingertrick: "Áp út phải/trái đẩy từ đáy sau", puzzles: ["3x3", "5x5"] },
  { symbol: "M2", title: "Middle 2", category: "slice", description: "Xoay tầng giữa dọc 180°.", fingertrick: "Double flick áp út + giữa", puzzles: ["3x3", "5x5"] },
  { symbol: "E", title: "Equatorial (Theo chiều D)", category: "slice", description: "Xoay tầng giữa ngang theo chiều mặt D.", puzzles: ["3x3", "5x5"] },
  { symbol: "E'", title: "Equatorial Prime", category: "slice", description: "Xoay tầng giữa ngang ngược chiều mặt D.", puzzles: ["3x3", "5x5"] },
  { symbol: "S", title: "Standing (Theo chiều F)", category: "slice", description: "Xoay tầng giữa mặt trước theo chiều F.", puzzles: ["3x3", "5x5"] },
  { symbol: "S'", title: "Standing Prime", category: "slice", description: "Xoay tầng giữa mặt trước ngược chiều F.", puzzles: ["3x3", "5x5"] },

  // Rotations
  { symbol: "x", title: "Xoay khối trục R", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều R (mặt F lên trên)." },
  { symbol: "x'", title: "Xoay khối trục R'", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều R' (mặt U ra trước)." },
  { symbol: "y", title: "Xoay khối trục U", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều U (mặt R sang F)." },
  { symbol: "y'", title: "Xoay khối trục U'", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều U' (mặt L sang F)." },
  { symbol: "z", title: "Xoay khối trục F", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều F (nghiêng sang phải)." },
  { symbol: "z'", title: "Xoay khối trục F'", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều F' (nghiêng sang trái)." },
];
