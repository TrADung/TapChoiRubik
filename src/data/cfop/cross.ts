import { CrossConcept } from "./types";

export const CROSS_CONCEPTS: CrossConcept[] = [
  {
    id: "cross-bottom",
    title: "Giải Cross úp đáy (White on Bottom)",
    badge: "Nền tảng",
    summary:
      "Luôn đặt mặt Trắng ở đáy (D) ngay từ lúc quan sát 15s (Inspection). Giải úp đáy giúp bạn nhìn thấy ngay các viên F2L ở tầng trên mà không cần lật khối (x2).",
    details: [
      "Tận dụng tối đa 15 giây quan sát để tính trước toàn bộ 4 viên cạnh Cross.",
      "99% trường hợp Cross trên 3x3 đều có thể giải trong ≤ 8 bước HTM.",
      "Luyện tập giải Cross nhắm mắt (blindfolded cross) để chuyển mắt sang tìm cặp F2L đầu tiên.",
    ],
    setup: "D' R2 F' D R'",
    alg: "R D' F R2 D",
  },
  {
    id: "cross-good-bad",
    title: "Nhận biết Cạnh tốt & Cạnh xấu (Good / Bad Edges)",
    badge: "Tư duy",
    summary:
      "Cạnh tốt (Good Edge) là cạnh có thể đưa về đúng vị trí Cross chỉ bằng các bước R, L, U, D (không cần F/B). Cạnh xấu (Bad Edge) bị lật sai hướng nên bắt buộc phải dùng 1 bước F hoặc B để sửa hướng.",
    details: [
      "Mẹo nhận biết nhanh: Khi mặt Trắng ở đáy, nếu màu Trắng của viên cạnh hướng lên U hoặc xuống D -> thường là cạnh tốt (hoặc dễ chèn).",
      "Nếu màu Trắng hướng ra mặt F/B khi nằm ở tầng giữa, nó là cạnh tốt đối với F/B; nếu nằm ở tầng U với mặt Trắng hướng ra ngoài (F/R/B/L), chỉ cần 1 bước F/R/B/L để đưa xuống.",
      "Luôn dùng cạnh tốt để giải phóng hoặc chèn kèm cạnh xấu nhằm tiết kiệm bước xoay.",
    ],
    setup: "F R' F' D' R2",
    alg: "R2 D F R F'",
  },
  {
    id: "cross-relative",
    title: "Xếp Cross tương đối (Relative Cross)",
    badge: "Tăng tốc",
    summary:
      "Không nhất thiết phải đưa từng viên cạnh về đúng tâm màu ngay lập tức. Hãy xếp 4 viên cạnh theo đúng thứ tự màu tương đối (Xanh lá - Đỏ - Xanh dương - Cam theo chiều kim đồng hồ), sau đó chỉ cần 1 bước D / D' / D2 để khớp toàn bộ.",
    details: [
      "Thứ tự chuẩn WCA khi nhìn từ trên xuống (Trắng ở đáy): Xanh lá (F) -> Cam (L) -> Xanh dương (B) -> Đỏ (R) theo chiều kim đồng hồ.",
      "Giúp giảm trung bình 1.5 - 2 bước xoay so với việc chỉnh từng tâm.",
      "Rất hiệu quả khi giải 2-3 cạnh liên tiếp trên cùng một trục D.",
    ],
    setup: "D R' F D' L2",
    alg: "L2 D F' R D'",
  },
  {
    id: "cross-xcross",
    title: "Kỹ thuật X-Cross (Cross + 1 F2L)",
    badge: "Nâng cao",
    summary:
      "X-Cross (Extended Cross) là kỹ thuật giải xong Cross đồng thời hoàn thành luôn cặp F2L đầu tiên (thường nhờ 1 góc hoặc 1 cặp đã ghép sẵn khi scramble).",
    details: [
      "Tìm kiếm góc trắng hoặc cặp cạnh-góc đã ghép sẵn trong lúc Inspection.",
      "Bảo toàn cặp đã ghép bằng cách chèn các cạnh Cross còn lại qua các khe trống hoặc dùng Keyhole (D / D').",
      "Giúp tiết kiệm 5–7 bước và chuyển thẳng vào F2L thứ 2.",
    ],
    setup: "R U R' D' F2 R' F2",
    alg: "F2 R F2 D R U' R'",
  },
];
