import { BigCubeCase, BigCubeStep, InnerNotationItem } from "./types";

export const INNER_NOTATION_GUIDE: InnerNotationItem[] = [
  {
    symbol: "Rw / Lw / Uw / Fw",
    meaning: "Xoay đồng thời 2 lớp ngoài cùng (lớp ngoài + lớp kề bên trong) cùng chiều.",
    example: "Rw = xoay 2 lớp bên phải lên trên (như R trên 3×3 nhưng dày 2 lớp).",
  },
  {
    symbol: "2R / 2L / 2U / 2F",
    meaning: "Chỉ xoay duy nhất lớp trong thứ 2 tính từ mặt đó (không xoay lớp ngoài).",
    example: "2R2 = xoay lớp trong thứ 2 bên phải 180° (dùng trong PLL Parity 4×4).",
  },
  {
    symbol: "3Rw / 3Uw / 3Fw",
    meaning: "Xoay đồng thời 3 lớp ngoài cùng (thường gặp trong scramble chuẩn WCA 6×6).",
    example: "3Rw' = xoay 3 lớp bên phải xuống dưới 90°.",
  },
  {
    symbol: "3R / 3L / 3U",
    meaning: "Chỉ xoay duy nhất lớp trong thứ 3 (lớp giữa của 5×5 hoặc lớp kề tâm của 6×6).",
    example: "3R = xoay lát thứ 3 bên phải lên trên.",
  },
];

export const CUBE4X4_STEPS: BigCubeStep[] = [
  {
    id: "4x4-step-1",
    stepNumber: 1,
    title: "Giải 6 tâm (Centers)",
    subtitle: "Tạo 6 khối tâm 2×2 đúng chuẩn hệ màu WCA",
    details: [
      "Reduction: Giải 2 tâm đối diện (Trắng – Vàng), sau đó giải 4 tâm xung quanh theo đúng thứ tự (Xanh lá -> Đỏ -> Xanh dương -> Cam theo chiều kim đồng hồ khi Trắng ở đáy).",
      "Yau Method: Giải 2 tâm Trắng – Vàng -> ghép sẵn 3 cạnh chữ thập Trắng ở bên trái -> giải 4 tâm còn lại bằng cụm Rw/U mà không phá 3 cạnh Trắng.",
    ],
    keyTip: "Với khối chẵn (4×4, 6×6) không có tâm cố định, hãy nhớ quy tắc: Trắng ở đáy, Vàng ở đỉnh, nhìn Xanh lá ở trước thì Đỏ luôn nằm bên phải.",
  },
  {
    id: "4x4-step-2",
    stepNumber: 2,
    title: "Ghép 12 cặp cạnh (Edge Pairing)",
    subtitle: "Kỹ thuật 3-2-3 (Yau) hoặc Slice-Flip-Slice",
    details: [
      "Kỹ thuật Slice-Flip-Slice: Dùng Uw để ghép 2 viên cạnh cùng màu thành 1 cặp, đưa lên tầng U thay thế bằng cặp chưa ghép (R U R' F R' F' R), rồi trả Uw' về lại tâm.",
      "Kỹ thuật 3-2-3 (chuẩn Yau): Sau khi có 3 cạnh Cross Trắng và 6 tâm, ghép 1 cạnh Cross cuối, rồi dùng Uw xoay 1 nhịp để ghép liên tiếp 3 cặp -> 2 cặp -> 3 cặp cạnh còn lại cực nhanh.",
    ],
    keyTip: "Luôn giữ 4 tâm ở tầng giữa thẳng hàng khi kết thúc bước ghép cạnh để chuyển sang giải 3×3.",
  },
  {
    id: "4x4-step-3",
    stepNumber: 3,
    title: "Giải như 3×3 & Xử lý Parity",
    subtitle: "F2L -> OLL Parity -> OLL -> PLL -> PLL Parity",
    details: [
      "Khi 6 tâm và 12 cặp cạnh đã ghép xong, chỉ dùng các bước xoay lớp ngoài (U, D, R, L, F, B) để giải F2L, OLL, PLL như 3×3.",
      "Nếu ở bước OLL thấy số cạnh Vàng lật là số LẺ (1 hoặc 3 cạnh), bạn đang gặp OLL Parity.",
      "Nếu ở bước PLL thấy chỉ có 2 cạnh đối hoặc 2 góc/2 cạnh đổi chỗ cho nhau (không khớp 21 thế PLL 3×3), bạn đang gặp PLL Parity.",
    ],
    keyTip: "Nên xử lý OLL Parity ngay khi phát hiện ở đầu bước OLL để không phải nhận diện OLL 2 lần.",
  },
];

export const CUBE4X4_CASES: BigCubeCase[] = [
  {
    id: "4x4-oll-parity",
    puzzle: "4x4",
    category: "OLL Parity",
    code: "OLL Parity · Lucas Parity",
    name: "Lật 1 cặp cạnh đơn ở mặt trước trên (UF)",
    alg: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'",
    altAlgs: ["Rw2 B2 U2 Lw U2 Rw' U2 Rw U2 F2 Rw F2 Lw' B2 Rw2"],
    description:
      "Lỗi đặc trưng của khối chẵn (4×4, 6×6): chỉ 1 cặp cạnh bị lật ngược làm tổng số cạnh Vàng ở tầng trên bị lẻ (1 hoặc 3 cạnh).",
    recognition: "Nhìn mặt trên (U): chỉ có 1 hoặc 3 cặp cạnh hướng màu Vàng lên trên.",
    diagram: "oll-parity",
  },
  {
    id: "4x4-pll-parity-opp",
    puzzle: "4x4",
    category: "PLL Parity",
    code: "PLL Parity · Opposite",
    name: "Đổi chỗ 2 cặp cạnh đối diện (UF ↔ UB)",
    alg: "2R2 U2 2R2 Uw2 2R2 Uw2",
    altAlgs: ["2R2 U2 2R2 Uw2 2R2 u2"],
    description:
      "Công thức siêu ngắn 6 bước để đổi 2 cặp cạnh đối diện nhau ở tầng trên (UF và UB) mà không làm xáo trộn phần còn lại.",
    recognition: "4 góc đã đúng vị trí, chỉ có 2 cặp cạnh đối diện bị đổi chỗ (hoặc ra thế Z/H lạ).",
    diagram: "pll-opp",
  },
  {
    id: "4x4-pll-parity-adj",
    puzzle: "4x4",
    category: "PLL Parity",
    code: "PLL Parity · Adjacent",
    name: "Đổi chỗ 2 cặp cạnh kề nhau (UF ↔ UR)",
    alg: "R U R' U' 2R2 U2 2R2 Uw2 2R2 Uw2 U R U' R'",
    altAlgs: ["U' F' U 2R2 U2 2R2 Uw2 2R2 Uw2 U' F U"],
    description:
      "Dùng Setup (R U R' U' hoặc U' F' U) đưa 2 cặp cạnh kề về vị trí đối diện -> chạy PLL Parity -> trả Setup.",
    recognition: "2 mặt liền kề đã giải xong hoặc 4 góc đúng hết nhưng 2 cặp cạnh kề nhau bị tráo.",
    diagram: "pll-adj",
  },
  {
    id: "4x4-pll-parity-diag-corner",
    puzzle: "4x4",
    category: "PLL Parity",
    code: "PLL Parity · Diagonal Corners",
    name: "Đổi chỗ 2 góc chéo nhau (UFR ↔ UBL)",
    alg: "2R2 U2 2R2 Uw2 2R2 Uw2 F R U' R' U' R U R' F' R U R' U' R' F R F'",
    description:
      "Kết hợp PLL Parity (đổi 2 cạnh đối) với Y-Perm (hoặc làm Y-Perm trước rồi chạy PLL Parity) để hoán vị đúng 2 viên góc chéo nhau.",
    recognition: "4 cặp cạnh đã đúng hết (hoặc đối xứng), chỉ có 2 viên góc chéo nhau bị đổi chỗ.",
    diagram: "pll-diag-corner",
  },
  {
    id: "4x4-l2e-flip",
    puzzle: "4x4",
    category: "L2E (2 cạnh cuối)",
    code: "L2E · Slice-Flip-Slice",
    name: "Ghép 2 cặp cạnh cuối cùng khi nằm cùng tầng",
    alg: "Uw' R U R' F R' F' R Uw",
    altAlgs: ["R U' R' U' F' U F"],
    description:
      "Đặt 2 cặp cạnh cuối cùng ở vị trí FR và FL sao cho 2 viên cùng màu nằm cùng tầng, chạy Uw' -> lật cạnh (R U R' F R' F' R) -> trả Uw.",
    recognition: "Còn đúng 2 cặp cạnh cuối cùng, 2 viên cùng màu nằm trên cùng hàng ngang.",
    diagram: "l2e-flip",
  },
  {
    id: "4x4-l2c-single",
    puzzle: "4x4",
    category: "L2C (2 tâm cuối)",
    code: "L2C · Đổi 1 viên tâm đơn",
    name: "Đưa 1 viên tâm từ mặt trước (F) lên mặt trên (U)",
    alg: "Rw U Rw' U Rw U2 Rw'",
    description:
      "Dùng Sune lớp rộng (Rw) để đẩy 1 viên tâm ở góc trên-phải của mặt F lên thế chỗ cho 1 viên tâm ở mặt U.",
    recognition: "2 mặt tâm cuối cùng (U và F) chỉ còn 1 cặp viên tâm khác màu cần tráo cho nhau.",
    diagram: "l2c-single",
  },
  {
    id: "4x4-l2c-diag",
    puzzle: "4x4",
    category: "L2C (2 tâm cuối)",
    code: "L2C · Đổi 2 viên tâm chéo",
    name: "Hoán vị 2 viên tâm chéo giữa mặt U và mặt F",
    alg: "Rw U' Lw' U Rw' U' Lw",
    description:
      "Commutator cơ bản giúp đổi vị trí 2 viên tâm nằm chéo trên 2 mặt tâm cuối cùng mà không làm hỏng 4 tâm đã ghép.",
    recognition: "Mỗi mặt tâm cuối có 2 viên đúng nằm chéo và 2 viên sai màu nằm chéo.",
    diagram: "l2c-diag",
  },
];

export const BIG_CUBE_CASES_5X5_6X6: BigCubeCase[] = [
  // ─── 5x5x5 ───
  {
    id: "5x5-l2e-parity",
    puzzle: "5x5",
    category: "L2E (2 cạnh cuối)",
    code: "5×5 L2E · Single Edge Flip Parity",
    name: "Lật viên cạnh giữa đơn (hoặc 2 cánh ngoài cùng cụm)",
    alg: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 3Rw' U2 Rw U2 Rw' U2 Rw'",
    altAlgs: ["Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'"],
    description:
      "Công thức kinh điển xử lý Parity cạnh giữa của 5×5 khi chỉ còn duy nhất 1 cụm cạnh cuối có 2 cánh ngoài bị lật ngược so với viên giữa.",
    recognition: "11 cụm cạnh đã xong, cụm cạnh cuối ở UF có 2 viên cánh ngoài cùng màu nhưng ngược chiều viên giữa.",
    diagram: "l2e-parity-5x5",
  },
  {
    id: "5x5-l2e-sym",
    puzzle: "5x5",
    category: "L2E (2 cạnh cuối)",
    code: "5×5 L2E · 2 cánh đối xứng",
    name: "Đổi 2 viên cánh ngoài giữa 2 cụm cạnh đối diện (UF ↔ UB)",
    alg: "Rw2 F2 U2 2R2 U2 F2 Rw2",
    description:
      "Khi chỉ còn 2 cụm cạnh cuối và 2 viên cánh ngoài bị tráo chỗ đối xứng cho nhau ở hai cụm cạnh đối diện.",
    recognition: "2 cụm cạnh đối diện nhau có viên giữa đúng nhưng 2 cặp cánh ngoài bị tráo qua lại.",
    diagram: "l2e-sym",
  },
  {
    id: "5x5-l2e-diag",
    puzzle: "5x5",
    category: "L2E (2 cạnh cuối)",
    code: "5×5 L2E · 2 viên chéo nhau",
    name: "Ghép 2 cụm cạnh cuối có viên cánh nằm chéo",
    alg: "Uw' R U R' F R' F' R Uw",
    description:
      "Đặt 2 cụm cạnh cuối ở FR và FL, dùng Uw' để ghép 2 viên cánh đồng màu rồi lật cụm cạnh (R U R' F R' F' R) và trả Uw.",
    recognition: "2 cụm cạnh cuối ở tầng giữa có 2 viên cánh cùng màu nằm đối xứng ngang.",
    diagram: "l2e-diag",
  },
  {
    id: "5x5-l2e-3cycle",
    puzzle: "5x5",
    category: "L2E (2 cạnh cuối)",
    code: "5×5 L2E · 3 viên cạnh lệch",
    name: "Hoán vị vòng tròn 3 viên cạnh lệch giữa 2 cụm cuối",
    alg: "Rw' U2 Rw U2 Rw' F2 Rw2 U2 Rw U2 Rw' U2 F2 Rw2 F2",
    description:
      "Dùng khi 2 cụm cạnh cuối có 3 viên cạnh bị lệch vòng tròn mà không thể ghép trực tiếp bằng Slice-Flip-Slice đơn.",
    recognition: "2 cụm cạnh cuối có 1 viên cánh đã ghép đúng với viên giữa, 3 viên còn lại lệch nhau.",
    diagram: "l2e-3cycle",
  },
  {
    id: "5x5-l2c-corner",
    puzzle: "5x5",
    category: "L2C (2 tâm cuối)",
    code: "5×5 L2C · Đổi góc tâm cuối",
    name: "Đổi 1 viên tâm góc (X-center) giữa mặt U và F",
    alg: "Rw U Rw' U Rw U2 Rw'",
    description:
      "Dùng Sune 2 lớp (Rw) để đưa 1 viên tâm góc ở mặt F lên mặt U khi giải 2 tâm cuối cùng.",
    recognition: "2 tâm cuối chỉ còn 1 viên tâm góc (góc của khối tâm 3×3) bị lệch giữa mặt F và U.",
    diagram: "l2c-single",
  },
  {
    id: "5x5-l2c-edge",
    puzzle: "5x5",
    category: "L2C (2 tâm cuối)",
    code: "5×5 L2C · Đổi cạnh tâm cuối",
    name: "Đổi 1 viên tâm cạnh (T-center) giữa mặt U và F",
    alg: "3R U 3R' U 3R U2 3R'",
    altAlgs: ["Rw U' Lw' U Rw' U' Lw"],
    description:
      "Xoay lát giữa 3R (hoặc commutator Rw/Lw) để đẩy 1 viên tâm chữ thập từ mặt F lên mặt U mà không làm xáo trộn góc tâm.",
    recognition: "4 góc tâm đã đúng hết, chỉ còn viên tâm cạnh (chữ thập) bị đổi giữa mặt F và U.",
    diagram: "l2c-diag",
  },

  // ─── 6x6x6 ───
  {
    id: "6x6-oll-parity-outer",
    puzzle: "6x6",
    category: "OLL Parity",
    code: "6×6 OLL Parity (3 lớp ngoài)",
    name: "Lật toàn bộ cụm cạnh 4 viên ở mặt UF",
    alg: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'",
    description:
      "Trên 6×6, khi cả cụm cạnh 4 viên bị lật ngược (tổng số cạnh Vàng tầng U là số lẻ), dùng công thức Lucas Parity với 3 lớp ngoài (3Rw / 3Lw).",
    recognition: "Toàn bộ 4 viên của 1 cụm cạnh trên tầng U bị lật ngược màu.",
    diagram: "oll-parity",
  },
  {
    id: "6x6-oll-parity-inner",
    puzzle: "6x6",
    category: "OLL Parity",
    code: "6×6 Inner OLL Parity",
    name: "Lật riêng 2 viên cạnh trong bằng Rw và 3Rw",
    alg: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'",
    altAlgs: ["3Rw' Rw U2 x 3Rw' Rw U2 ..."],
    description:
      "Khi 2 viên cánh ngoài đã đúng chiều nhưng 2 viên cánh trong cùng của cụm cạnh 6×6 bị lật ngược (trong bước L2E), dùng 2 lớp (Rw / Lw) để lật riêng 2 viên trong.",
    recognition: "2 viên ngoài cùng của cụm cạnh UF đúng hướng, chỉ 2 viên nằm giữa bị lật ngược.",
    diagram: "oll-parity-inner",
  },
  {
    id: "6x6-pll-parity",
    puzzle: "6x6",
    category: "PLL Parity",
    code: "6×6 PLL Parity (Toàn cụm / Lớp trong)",
    name: "Đổi chỗ 2 cụm cạnh đối diện ở tầng trên",
    alg: "3R2 U2 3R2 Uw2 3R2 Uw2",
    altAlgs: ["2R2 U2 2R2 Uw2 2R2 Uw2", "3Rw2 R2 U2 3Rw2 R2 Uw2 3Rw2 R2 Uw2"],
    description:
      "Đổi 2 cụm cạnh đối diện trên 6×6. Nếu đổi cả cụm 4 viên dùng kết hợp 2R2 + 3R2 (hoặc 3Rw2 R2); nếu chỉ lệch 2 cánh trong dùng 3R2 hoặc 2R2.",
    recognition: "Tầng trên có 2 cụm cạnh đối diện bị đổi chỗ (hoặc 2 viên cạnh trong đối diện bị tráo).",
    diagram: "pll-opp",
  },
  {
    id: "6x6-l2c-oblique",
    puzzle: "6x6",
    category: "L2C (2 tâm cuối)",
    code: "6×6 L2C · Tâm xiên (Oblique Centers)",
    name: "Hoán vị 1 viên tâm xiên giữa 2 mặt cuối (Commutator)",
    alg: "3Rw U 2R' U' 3Rw' U 2R U'",
    altAlgs: ["3Rw U' 3Lw' U 3Rw' U' 3Lw"],
    description:
      "Công thức Commutator chuẩn cho tâm xiên 6×6: đưa 1 viên tâm xiên ở mặt F lên đúng vị trí tương ứng trên mặt U mà không phá các tâm khác.",
    recognition: "2 mặt tâm cuối cùng của 6×6 đã xong viền ngoài, chỉ còn 1 viên tâm xiên (nằm lệch trục) cần chuyển giữa F và U.",
    diagram: "l2c-oblique",
  },
];
