export interface PyraminxNotationItem {
  symbol: string;
  group: "layer" | "tip";
  meaning: string;
  detail: string;
}

export interface PyraminxStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  details: string[];
  keyTip: string;
}

export type PyraminxDiagramType =
  | "3cycle-cw"
  | "3cycle-ccw"
  | "2-flip"
  | "flip-3cycle-r"
  | "flip-3cycle-l";

export interface PyraminxCase {
  id: string;
  code: string;
  name: string;
  alg: string;
  altAlgs?: string[];
  description: string;
  recognition: string;
  diagram: PyraminxDiagramType;
}

export const PYRAMINX_NOTATIONS: PyraminxNotationItem[] = [
  {
    symbol: "U / U'",
    group: "layer",
    meaning: "Xoay chóp trên (Top)",
    detail: "Xoay tầng đỉnh theo chiều kim đồng hồ (U) hoặc ngược chiều (U').",
  },
  {
    symbol: "R / R'",
    group: "layer",
    meaning: "Xoay cụm phải (Right)",
    detail: "Xoay nửa bên phải hướng về bạn theo chiều kim đồng hồ (R) hoặc ngược (R').",
  },
  {
    symbol: "L / L'",
    group: "layer",
    meaning: "Xoay cụm trái (Left)",
    detail: "Xoay nửa bên trái theo chiều kim đồng hồ (L) hoặc ngược (L').",
  },
  {
    symbol: "B / B'",
    group: "layer",
    meaning: "Xoay cụm sau (Back)",
    detail: "Xoay cụm phía sau theo chiều kim đồng hồ (B) hoặc ngược (B').",
  },
  {
    symbol: "u / l / r / b",
    group: "tip",
    meaning: "4 chóp nhỏ (Tips)",
    detail: "Chữ thường chỉ xoay riêng phần chóp nhọn nhỏ (thêm ' là ngược chiều kim đồng hồ).",
  },
];

export const PYRAMINX_STEPS: PyraminxStep[] = [
  {
    id: "pyra-step-1",
    stepNumber: 1,
    title: "Xoay 4 chóp (Tips)",
    subtitle: "Khớp màu 4 đỉnh nhỏ",
    details: [
      "Mỗi chóp nhỏ (u, l, r, b) xoay độc lập hoàn toàn với phần thân.",
      "Xoay từng chóp sao cho 3 mặt màu của chóp trùng với 3 tâm kề bên.",
    ],
    keyTip: "Luôn chỉnh 4 chóp ngay khi bắt đầu hoặc vừa xoay vừa chỉnh trong lúc làm tâm.",
  },
  {
    id: "pyra-step-2",
    stepNumber: 2,
    title: "Tạo tâm + 3 cạnh đáy",
    subtitle: "Hoàn thành tầng 1 (First Layer)",
    details: [
      "Chọn 1 màu đáy (thường là Vàng hoặc Xanh lá), đưa 3 tâm cùng màu về cùng 1 mặt.",
      "Đưa lần lượt 3 viên cạnh chứa màu đáy vào đúng vị trí giữa 2 tâm tương ứng.",
    ],
    keyTip: "Giữ mặt đáy ở dưới (D) để dễ quan sát 3 cạnh còn lại ở tầng trên (U).",
  },
  {
    id: "pyra-step-3",
    stepNumber: 3,
    title: "Last Layer (5 trường hợp)",
    subtitle: "Hoàn thiện 3 cạnh tầng trên",
    details: [
      "Sau khi xong tầng đáy, đặt tâm tầng trên khớp màu với 3 mặt bên.",
      "Chỉ còn tối đa 5 trường hợp cho 3 cạnh tầng trên — nhận diện và áp dụng đúng 1 công thức.",
    ],
    keyTip: "Quan sát hướng mặt màu của 3 cạnh tầng U để phân biệt ngay 3-Cycle hay 2-Flip.",
  },
];

export const PYRAMINX_LL_CASES: PyraminxCase[] = [
  {
    id: "pyra-3cycle-cw",
    code: "LL-01",
    name: "3-Cycle CW (Hoán vị 3 cạnh cùng chiều)",
    alg: "R U R' U R U R'",
    altAlgs: ["L' U' L U' L' U' L"],
    description:
      "Cả 3 cạnh tầng trên đều hướng đúng màu mặt bên, cần hoán vị xoay vòng theo chiều kim đồng hồ.",
    recognition: "Không có cạnh nào bị lật ngược; 3 cạnh lệch vị trí theo chiều kim đồng hồ.",
    diagram: "3cycle-cw",
  },
  {
    id: "pyra-3cycle-ccw",
    code: "LL-02",
    name: "3-Cycle CCW (Hoán vị 3 cạnh ngược chiều)",
    alg: "R' U' R U' R' U' R",
    altAlgs: ["L U L' U L U L'"],
    description:
      "Cả 3 cạnh tầng trên đều hướng đúng màu mặt bên, cần hoán vị xoay vòng ngược chiều kim đồng hồ.",
    recognition: "Không có cạnh nào bị lật ngược; 3 cạnh lệch vị trí ngược chiều kim đồng hồ.",
    diagram: "3cycle-ccw",
  },
  {
    id: "pyra-2flip",
    code: "LL-03",
    name: "2-Flip (Lật 2 cạnh kề)",
    alg: "R' L R L' U L' U' L",
    altAlgs: ["L R' L' R U' R U R'"],
    description:
      "1 cạnh phía sau đã đúng hoàn toàn, 2 cạnh phía trước (trái & phải) đúng vị trí nhưng bị lật ngược màu.",
    recognition: "Đặt cạnh đã giải đúng ra mặt sau (B), 2 cạnh trước bị lật tại chỗ.",
    diagram: "2-flip",
  },
  {
    id: "pyra-flip-3cycle-r",
    code: "LL-04",
    name: "Flip + 3-Cycle (Thuận tay phải)",
    alg: "R U' R' U' R U' R'",
    description:
      "Vừa hoán vị 3 cạnh vừa lật 2 cạnh. Trường hợp đối xứng phải rất hay gặp khi giải LBL.",
    recognition: "1 cạnh đúng màu mặt trước-phải, 2 cạnh còn lại bị lật và lệch vòng.",
    diagram: "flip-3cycle-r",
  },
  {
    id: "pyra-flip-3cycle-l",
    code: "LL-05",
    name: "Flip + 3-Cycle (Thuận tay trái)",
    alg: "L' U L U L' U L",
    description:
      "Phiên bản đối xứng bên trái của LL-04, dùng tay trái thực hiện cực nhanh.",
    recognition: "1 cạnh đúng màu mặt trước-trái, 2 cạnh còn lại bị lật và lệch vòng.",
    diagram: "flip-3cycle-l",
  },
];
