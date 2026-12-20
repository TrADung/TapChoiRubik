export interface MegaminxNotationItem {
  symbol: string;
  meaning: string;
  detail: string;
}

export interface MegaminxPreStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  summary: string;
}

export type MegaminxDiagramType =
  | "eo-adj"
  | "eo-opp"
  | "eo-all"
  | "ep-3cycle"
  | "ep-swap2"
  | "co-sune"
  | "co-antisune"
  | "co-beginner"
  | "cp-3cycle"
  | "cp-2pairs";

export interface MegaminxCase {
  id: string;
  stage: "EO" | "EP" | "CO" | "CP";
  code: string;
  name: string;
  alg: string;
  altAlgs?: string[];
  description: string;
  recognition: string;
  diagram: MegaminxDiagramType;
}

export const MEGAMINX_NOTATIONS: MegaminxNotationItem[] = [
  {
    symbol: "R++ / R--",
    meaning: "Xoay nửa khối phải 2/5 vòng (144°)",
    detail:
      "R++ là xoay theo chiều kim đồng hồ 2 nấc (144°), R-- là xoay ngược chiều kim đồng hồ 2 nấc. Chỉ dùng trong chuỗi Scramble WCA.",
  },
  {
    symbol: "D++ / D--",
    meaning: "Xoay nửa khối dưới 2/5 vòng (144°)",
    detail:
      "D++ là xoay tầng dưới theo chiều kim đồng hồ 2 nấc (144°), D-- là xoay ngược chiều 2 nấc. Luôn xen kẽ với R++/R-- trong Scramble.",
  },
  {
    symbol: "U / U'",
    meaning: "Xoay mặt đỉnh 1/5 vòng (72°)",
    detail:
      "U là xoay mặt đỉnh (thường màu Xám/Đen) 1 nấc (72°) theo chiều kim đồng hồ; U' là ngược chiều; U2 / U2' là xoay 2 nấc (144°).",
  },
  {
    symbol: "F / R",
    meaning: "Xoay mặt trước / mặt phải 1/5 vòng (72°)",
    detail:
      "Dùng trong công thức 4LLL tầng cuối. Ký hiệu tương tự 3×3 nhưng mỗi bước là 72° (1 cạnh ngũ giác).",
  },
];

export const MEGAMINX_PRE_STEPS: MegaminxPreStep[] = [
  {
    stepNumber: 1,
    title: "Star (Ngôi sao đáy)",
    subtitle: "Tương đương Cross trên 3×3",
    summary:
      "Ghép 5 viên cạnh xung quanh tâm đáy (thường là mặt Trắng) khớp màu với 5 tâm bên cạnh.",
  },
  {
    stepNumber: 2,
    title: "F2L (5 cặp tầng đáy)",
    subtitle: "Tương tự F2L 3×3",
    summary:
      "Đưa lần lượt 5 cặp góc-cạnh vào 5 khe quanh ngôi sao đáy bằng các thế R U R' cơ bản.",
  },
  {
    stepNumber: 3,
    title: "S2L (Tầng giữa)",
    subtitle: "Second Two Layers",
    summary:
      "Giải tiếp 5 cạnh và 5 cặp góc-cạnh ở nửa thân trên cho đến khi chỉ còn lại mặt đỉnh Xám/Đen.",
  },
];

export const MEGAMINX_4LLL_CASES: MegaminxCase[] = [
  // EO
  {
    id: "mega-eo-adj",
    stage: "EO",
    code: "EO-01",
    name: "Lật 2 cạnh kề (3 cạnh đã đúng)",
    alg: "F U R U' R' F'",
    description:
      "3 cạnh đã tạo hình chữ V/mũ trên mặt Xám, còn 2 cạnh kề nhau chưa lật đúng mặt.",
    recognition: "Đặt 2 cạnh chưa đúng nằm ở vị trí Trước (F) và Phải (R).",
    diagram: "eo-adj",
  },
  {
    id: "mega-eo-opp",
    stage: "EO",
    code: "EO-02",
    name: "Lật 2 cạnh xa (cách nhau 1 cạnh)",
    alg: "F R U R' U' F'",
    description:
      "3 cạnh đã đúng tạo thành đường mũi tên, 2 cạnh chưa đúng nằm cách nhau.",
    recognition: "Đặt 2 cạnh chưa đúng ở bên Trái-Sau và Phải-Trước rồi thực hiện.",
    diagram: "eo-opp",
  },
  {
    id: "mega-eo-all",
    stage: "EO",
    code: "EO-03",
    name: "Lật cả 5 cạnh (Chấm đơn)",
    alg: "F R U R' U' F' U2 F U R U' R' F'",
    description:
      "Chỉ có tâm Xám ở giữa, chưa có cạnh nào ngửa lên. Thực hiện nối tiếp 2 công thức EO cơ bản.",
    recognition: "Không có cạnh nào hướng màu đỉnh lên trên.",
    diagram: "eo-all",
  },

  // EP
  {
    id: "mega-ep-3cycle",
    stage: "EP",
    code: "EP-01",
    name: "Hoán vị 3 cạnh (3-Cycle)",
    alg: "R U R' U R U2' R'",
    altAlgs: ["R2 U2' R2' U' R2 U2' R2'"],
    description:
      "2 cạnh kề đã đúng vị trí với tâm bên, 3 cạnh còn lại cần xoay vòng.",
    recognition: "Đặt 2 cạnh đã đúng ở phía Sau-Trái và Sau-Phải, xoay vòng 3 cạnh trước.",
    diagram: "ep-3cycle",
  },
  {
    id: "mega-ep-swap2",
    stage: "EP",
    code: "EP-02",
    name: "Đổi 2 cặp cạnh kề/xa",
    alg: "R U R' U' R' F R2 U' R' U' R U R' F'",
    altAlgs: ["R U R' F' R U R' U' R' F R2 U' R'"],
    description:
      "Chỉ có 1 cạnh đúng, 4 cạnh còn lại hoán vị thành 2 cặp (biến thể T-Perm trên Megaminx).",
    recognition: "1 cạnh khớp tâm bên, 4 cạnh còn lại đổi chéo từng đôi.",
    diagram: "ep-swap2",
  },

  // CO
  {
    id: "mega-co-sune",
    stage: "CO",
    code: "CO-01",
    name: "Sune (Xoay 3 góc cùng chiều)",
    alg: "R U R' U R U2' R'",
    description:
      "2 góc đã ngửa màu đỉnh, 3 góc còn lại cần xoay thuận chiều kim đồng hồ.",
    recognition: "Đặt góc đúng ở Trước-Trái, 3 góc cần xoay có sticker Xám hướng theo vòng.",
    diagram: "co-sune",
  },
  {
    id: "mega-co-antisune",
    stage: "CO",
    code: "CO-02",
    name: "Anti-Sune (Xoay 3 góc ngược chiều)",
    alg: "R U2 R' U' R U' R'",
    description:
      "Phiên bản ngược của Sune trên Megaminx: 2 góc đã đúng, 3 góc xoay ngược chiều.",
    recognition: "Đặt góc đúng ở Sau-Phải, thực hiện Anti-Sune để ngửa cả 3 góc.",
    diagram: "co-antisune",
  },
  {
    id: "mega-co-beginner",
    stage: "CO",
    code: "CO-03",
    name: "Cách xoay góc cho người mới",
    alg: "(R' D' R D) × 2 hoặc × 4",
    description:
      "Đưa từng góc chưa đúng vào vị trí Trước-Phải, lặp R' D' R D đến khi góc ngửa màu Xám lên, rồi xoay U (không xoay cả khối!) để đưa góc tiếp theo vào.",
    recognition: "Áp dụng được cho mọi trường hợp lệch 2, 3, 4 hoặc 5 góc.",
    diagram: "co-beginner",
  },

  // CP
  {
    id: "mega-cp-3cycle",
    stage: "CP",
    code: "CP-01",
    name: "Đổi 3 góc (3-Corner Cycle)",
    alg: "R' F R' B2 R F' R' B2 R2",
    altAlgs: ["R' D' R U R' D R U'"],
    description:
      "2 góc đã đứng đúng vị trí, 3 góc còn lại hoán vị vòng tròn (A-Perm trên Megaminx).",
    recognition: "2 góc kề hoặc cách nhau đã khớp 2 màu bên, 3 góc còn lại lệch vòng.",
    diagram: "cp-3cycle",
  },
  {
    id: "mega-cp-2pairs",
    stage: "CP",
    code: "CP-02",
    name: "Hoán vị 2 cặp góc đối xứng",
    alg: "R2 U2' R2' U' R2 U' R2' U2' R2",
    description:
      "1 góc đúng vị trí, 4 góc còn lại đổi chỗ theo 2 cặp đối xứng nhau.",
    recognition: "Chỉ 1 góc khớp hoàn toàn, 4 góc còn lại đổi chéo thành 2 cặp.",
    diagram: "cp-2pairs",
  },
];
