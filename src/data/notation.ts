export interface NotationItem {
  symbol: string;
  title: string;
  category: "basic" | "wide" | "slice" | "rotation";
  description: string;
  fingertrick?: string;
}

export const NOTATION_CATEGORIES: {
  id: NotationItem["category"];
  label: string;
  subtitle: string;
}[] = [
  {
    id: "basic",
    label: "Mặt cơ bản (Outer Moves)",
    subtitle: "Xoay 1 lớp ngoài cùng 90° hoặc 180°. Dấu (') là ngược chiều kim đồng hồ khi nhìn thẳng vào mặt đó.",
  },
  {
    id: "wide",
    label: "Xoay 2 tầng (Wide Moves)",
    subtitle: "Chữ thường (r, u, f...) hoặc Rw: xoay đồng thời 2 lớp ngoài cùng.",
  },
  {
    id: "slice",
    label: "Xoay tầng giữa (Slice Moves)",
    subtitle: "M theo chiều L, E theo chiều D, S theo chiều F.",
  },
  {
    id: "rotation",
    label: "Xoay cả khối (Cube Rotations)",
    subtitle: "x theo chiều R, y theo chiều U, z theo chiều F. Dùng để đổi góc nhìn.",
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

  // Wide moves
  { symbol: "r", title: "Wide R (Rw)", category: "wide", description: "Xoay đồng thời mặt R và tầng giữa M theo chiều R." },
  { symbol: "r'", title: "Wide R' (Rw')", category: "wide", description: "Xoay đồng thời mặt R và tầng giữa M theo chiều R'." },
  { symbol: "u", title: "Wide U (Uw)", category: "wide", description: "Xoay đồng thời mặt U và tầng giữa E theo chiều U." },
  { symbol: "u'", title: "Wide U' (Uw')", category: "wide", description: "Xoay đồng thời mặt U và tầng giữa E theo chiều U'." },
  { symbol: "f", title: "Wide F (Fw)", category: "wide", description: "Xoay đồng thời mặt F và tầng giữa S theo chiều F." },
  { symbol: "f'", title: "Wide F' (Fw')", category: "wide", description: "Xoay đồng thời mặt F và tầng giữa S theo chiều F'." },
  { symbol: "l", title: "Wide L (Lw)", category: "wide", description: "Xoay đồng thời mặt L và tầng giữa M theo chiều L." },
  { symbol: "d", title: "Wide D (Dw)", category: "wide", description: "Xoay đồng thời mặt D và tầng giữa E theo chiều D." },
  { symbol: "b", title: "Wide B (Bw)", category: "wide", description: "Xoay đồng thời mặt B và tầng giữa S theo chiều B." },

  // Slice moves
  { symbol: "M", title: "Middle (Theo chiều L)", category: "slice", description: "Xoay tầng giữa dọc theo chiều mặt L (kéo xuống về phía trước)." },
  { symbol: "M'", title: "Middle Prime (Theo chiều L')", category: "slice", description: "Xoay tầng giữa dọc ngược chiều L (đẩy lên, rất hay dùng trong PLL H/Z/U).", fingertrick: "Áp út phải/trái đẩy từ đáy sau" },
  { symbol: "M2", title: "Middle 2", category: "slice", description: "Xoay tầng giữa dọc 180°.", fingertrick: "Double flick áp út + giữa" },
  { symbol: "E", title: "Equatorial (Theo chiều D)", category: "slice", description: "Xoay tầng giữa ngang theo chiều mặt D." },
  { symbol: "E'", title: "Equatorial Prime", category: "slice", description: "Xoay tầng giữa ngang ngược chiều mặt D." },
  { symbol: "S", title: "Standing (Theo chiều F)", category: "slice", description: "Xoay tầng giữa mặt trước theo chiều F." },
  { symbol: "S'", title: "Standing Prime", category: "slice", description: "Xoay tầng giữa mặt trước ngược chiều F." },

  // Rotations
  { symbol: "x", title: "Xoay khối trục R", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều R (mặt F lên trên)." },
  { symbol: "x'", title: "Xoay khối trục R'", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều R' (mặt U ra trước)." },
  { symbol: "y", title: "Xoay khối trục U", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều U (mặt R sang F)." },
  { symbol: "y'", title: "Xoay khối trục U'", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều U' (mặt L sang F)." },
  { symbol: "z", title: "Xoay khối trục F", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều F (nghiêng sang phải)." },
  { symbol: "z'", title: "Xoay khối trục F'", category: "rotation", description: "Xoay toàn bộ khối 90° theo chiều F' (nghiêng sang trái)." },
];
