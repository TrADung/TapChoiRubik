"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import {
  WCA_PALETTE,
  WcaFace,
  sampleCell,
} from "@/lib/colorDetect";
import { solveFromCameraFaces } from "@/lib/solvers/kociemba";
import { OrientationGuide } from "@/components/common/OrientationGuide";

type FaceColors = [
  WcaFace, WcaFace, WcaFace,
  WcaFace, WcaFace, WcaFace,
  WcaFace, WcaFace, WcaFace
];

interface CubeScanned {
  F?: FaceColors;
  R?: FaceColors;
  B?: FaceColors;
  L?: FaceColors;
  U?: FaceColors;
  D?: FaceColors;
}

const SCAN_ORDER: Array<{
  face: WcaFace;
  nameVi: string;
  instruction: string;
}> = [
  { face: "F", nameVi: "Xanh lá",    instruction: "Đặt mặt tâm XANH LÁ vào khung (Đỉnh Trắng)" },
  { face: "R", nameVi: "Đỏ",         instruction: "Xoay sang phải → tâm ĐỎ vào khung" },
  { face: "B", nameVi: "Xanh dương", instruction: "Xoay sang phải → tâm XANH DƯƠNG vào khung" },
  { face: "L", nameVi: "Cam",        instruction: "Xoay sang phải → tâm CAM vào khung" },
  { face: "U", nameVi: "Trắng",      instruction: "Ngửa mặt trên → tâm TRẮNG vào khung (Trước Xanh lá)" },
  { face: "D", nameVi: "Vàng",       instruction: "Lật mặt đáy → tâm VÀNG vào khung (Trước Xanh dương)" },
];

const WCA_HEX: Record<WcaFace, string> = {
  U: "#FFFFFF",
  D: "#FFD500",
  F: "#009B48",
  R: "#B90000",
  B: "#0045AD",
  L: "#FF5900",
};

const TwistyCube = dynamic(
  () =>
    import("@/components/cfop/TwistyCube").then((m) => ({
      default: m.TwistyCube,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[165px] items-center justify-center text-xs text-zinc-500">
        <i className="fa-solid fa-spinner fa-spin mr-2" />
        Đang tải mô hình 3D…
      </div>
    ),
  }
);

export default function QuetCameraPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const hiddenRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const lastUiUpdate = useRef<number>(0);
  const stableStart = useRef<number | null>(null);
  const lastDetected = useRef<FaceColors | null>(null);
  const latestCenterRgbRef = useRef<[number, number, number] | null>(null);
  const whiteRef = useRef<[number, number, number] | undefined>(undefined);

  const [step, setStep] = useState(0);
  const [scanned, setScanned] = useState<CubeScanned>({});
  const [currentColors, setCurrentColors] = useState<FaceColors | null>(null);
  const [autoScan, setAutoScan] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [wbCalibrated, setWbCalibrated] = useState(false);
  const [solving, setSolving] = useState(false);
  const [solution, setSolution] = useState<string | null>(null);
  const [solvedFacelets, setSolvedFacelets] = useState<string | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [copiedSol, setCopiedSol] = useState(false);
  const [editMode, setEditMode] = useState<{ face: WcaFace; idx: number } | null>(null);

  const colorCount = useMemo(() => {
    const counts: Record<WcaFace, number> = { U: 0, D: 0, F: 0, R: 0, B: 0, L: 0 };
    const faces: WcaFace[] = ["U", "R", "F", "D", "L", "B"];
    for (const f of faces) {
      const faceColors = scanned[f];
      if (!faceColors) continue;
      for (const c of faceColors) {
        counts[c] = (counts[c] || 0) + 1;
      }
    }
    return counts;
  }, [scanned]);

  // ─── Khởi tạo Camera ───────────────────────────────────────────────────────
  const startCamera = useCallback(async (mode: "environment" | "user") => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setCameraReady(false);
    setCameraError(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Trình duyệt không hỗ trợ Camera hoặc trang chưa chạy trên HTTPS.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError("Bạn chưa cấp quyền truy cập Camera. Hãy bật quyền Camera trên thanh địa chỉ trình duyệt rồi bấm Thử lại.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError("Không tìm thấy thiết bị Camera trên máy này.");
      } else {
        setCameraError("Không thể mở Camera. Vui lòng kiểm tra xem camera có đang bị ứng dụng khác chiếm dụng không.");
      }
    }
  }, []);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [facingMode, startCamera]);

  // ─── Chụp lưu một mặt ──────────────────────────────────────────────────────
  const captureFaceColors = useCallback(
    (colors: FaceColors) => {
      const target = SCAN_ORDER[step]?.face;
      if (!target) return;

      const normalized = [...colors] as FaceColors;
      normalized[4] = target;

      if (target === "U" && latestCenterRgbRef.current) {
        whiteRef.current = latestCenterRgbRef.current;
        setWbCalibrated(true);
      }

      setSolvedFacelets(null);
      setSolution(null);
      setSolveError(null);

      setScanned((prev) => {
        const next = { ...prev, [target]: normalized };
        const nextIdx = SCAN_ORDER.findIndex((item) => !next[item.face]);
        if (nextIdx !== -1) {
          setStep(nextIdx);
        } else {
          setStep(SCAN_ORDER.length);
        }
        return next;
      });

      try {
        navigator.vibrate?.(45);
      } catch {
        // ignore
      }
    },
    [step]
  );

  // ─── Vòng lặp nhận diện 60 FPS ──────────────────────────────────────────────
  useEffect(() => {
    if (!cameraReady) return;

    const overlay = overlayRef.current;
    const hidden = hiddenRef.current;
    const video = videoRef.current;
    if (!overlay || !hidden || !video) return;

    const ctx = overlay.getContext("2d");
    const hctx = hidden.getContext("2d", { willReadFrequently: true });
    if (!ctx || !hctx) return;

    function loop(ts: number) {
      rafRef.current = requestAnimationFrame(loop);
      if (!video || !overlay || !hidden || !ctx || !hctx) return;
      if (video.readyState < 2) return;

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;

      if (overlay.width !== overlay.clientWidth || overlay.height !== overlay.clientHeight) {
        overlay.width = overlay.clientWidth;
        overlay.height = overlay.clientHeight;
      }
      if (hidden.width !== vw || hidden.height !== vh) {
        hidden.width = vw;
        hidden.height = vh;
      }

      const ow = overlay.width;
      const oh = overlay.height;

      const scale = Math.max(ow / vw, oh / vh);
      const drawW = vw * scale;
      const drawH = vh * scale;
      const offsetX = (ow - drawW) / 2;
      const offsetY = (oh - drawH) / 2;

      hctx.drawImage(video, 0, 0, vw, vh);
      const imageData = hctx.getImageData(0, 0, vw, vh);

      const gridSize = Math.min(ow, oh) * 0.56;
      const cellSize = gridSize / 3;
      const gx = (ow - gridSize) / 2;
      const gy = (oh - gridSize) / 2;

      ctx.clearRect(0, 0, ow, oh);

      const detected: WcaFace[] = [];
      const sampleRadius = Math.max(3, Math.round((cellSize * 0.14) / scale));

      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const cx = gx + (col + 0.5) * cellSize;
          const cy = gy + (row + 0.5) * cellSize;

          const vcx = (cx - offsetX) / scale;
          const vcy = (cy - offsetY) / scale;

          const res = sampleCell(
            imageData.data,
            vw,
            vh,
            vcx,
            vcy,
            sampleRadius,
            whiteRef.current
          );
          detected.push(res.color.face);

          const isCenter = row === 1 && col === 1;
          if (isCenter) {
            latestCenterRgbRef.current = res.rgb;
          }

          ctx.strokeStyle = isCenter ? "#FFFFFF" : "rgba(255,255,255,0.65)";
          ctx.lineWidth = isCenter ? 2.5 : 1.2;
          ctx.strokeRect(
            gx + col * cellSize + 2,
            gy + row * cellSize + 2,
            cellSize - 4,
            cellSize - 4
          );

          ctx.fillStyle = WCA_HEX[res.color.face];
          ctx.fillRect(gx + col * cellSize + 5, gy + row * cellSize + 5, 11, 11);
          ctx.strokeStyle = "rgba(0,0,0,0.6)";
          ctx.lineWidth = 1;
          ctx.strokeRect(gx + col * cellSize + 5, gy + row * cellSize + 5, 11, 11);

          ctx.beginPath();
          ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.fill();

          ctx.fillStyle = "rgba(0,0,0,0.65)";
          ctx.fillRect(
            gx + col * cellSize + 2,
            gy + (row + 1) * cellSize - 15,
            cellSize - 4,
            13
          );
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "600 9px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            res.color.nameVi,
            gx + (col + 0.5) * cellSize,
            gy + (row + 1) * cellSize - 5
          );
        }
      }

      const targetFace = SCAN_ORDER[step < SCAN_ORDER.length ? step : 0];
      ctx.strokeStyle = WCA_HEX[targetFace.face];
      ctx.lineWidth = 3.5;
      ctx.strokeRect(gx - 2, gy - 2, gridSize + 4, gridSize + 4);

      if (ts - lastUiUpdate.current > 100) {
        lastUiUpdate.current = ts;
        const faceColors = detected as FaceColors;
        setCurrentColors(faceColors);

        const same =
          lastDetected.current &&
          lastDetected.current.every((v, i) => v === faceColors[i]);
        if (same) {
          if (stableStart.current === null) stableStart.current = ts;
          else if (autoScan && step < SCAN_ORDER.length && ts - stableStart.current > 850) {
            stableStart.current = null;
            lastDetected.current = null;
            captureFaceColors(faceColors);
          }
        } else {
          stableStart.current = null;
          lastDetected.current = faceColors;
        }
      }
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [cameraReady, step, autoScan, captureFaceColors]);

  const handleCapture = () => {
    if (currentColors) captureFaceColors(currentColors);
  };

  const handleCalibrateWhite = () => {
    if (latestCenterRgbRef.current) {
      whiteRef.current = latestCenterRgbRef.current;
      setWbCalibrated(true);
    }
  };

  const toggleFlash = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({
        advanced: [{ torch: !flashOn } as MediaTrackConstraintSet],
      });
      setFlashOn((v) => !v);
    } catch {
      // Thiết bị không hỗ trợ đèn flash
    }
  };

  const switchCamera = () => {
    setFacingMode((m) => (m === "environment" ? "user" : "environment"));
  };

  // ─── Chuỗi 54 ô hiển thị trực tiếp lên khối 3D ─────────────────────────────
  const previewFacelets = useMemo(() => {
    if (solvedFacelets) return solvedFacelets;
    const order: WcaFace[] = ["U", "R", "F", "D", "L", "B"];
    return order
      .map((f) => (scanned[f] ? scanned[f]!.join("") : "XXXXXXXXX"))
      .join("");
  }, [scanned, solvedFacelets]);

  // ─── Giải khối Rubik bằng Kociemba (chạy nền qua Web Worker) ───────────────
  const handleSolve = async () => {
    setSolution(null);
    setSolveError(null);

    if (
      !scanned.U ||
      !scanned.R ||
      !scanned.F ||
      !scanned.D ||
      !scanned.L ||
      !scanned.B
    ) {
      setSolveError("Chưa quét đủ 6 mặt!");
      return;
    }

    const badColors = WCA_PALETTE.filter((c) => colorCount[c.face] !== 9);
    if (badColors.length > 0) {
      const detail = badColors
        .map((c) => `${c.nameVi} (${colorCount[c.face]}/9)`)
        .join(", ");
      setSolveError(
        `Số lượng ô màu chưa khớp 9 ô mỗi mặt: ${detail}. Bấm vào ô màu bên dưới để chỉnh lại.`
      );
      return;
    }

    setSolving(true);
    try {
      const { solution: sol, correctedFacelets } = await solveFromCameraFaces({
        U: scanned.U,
        R: scanned.R,
        F: scanned.F,
        D: scanned.D,
        L: scanned.L,
        B: scanned.B,
      });
      setSolvedFacelets(correctedFacelets);
      setSolution(sol || "Khối Rubik đã ở trạng thái giải xong!");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Không thể giải — vui lòng kiểm tra lại các ô màu bên dưới.";
      setSolveError(msg);
    } finally {
      setSolving(false);
    }
  };

  const handleReset = () => {
    setScanned({});
    setStep(0);
    setSolving(false);
    setSolution(null);
    setSolvedFacelets(null);
    setSolveError(null);
    lastDetected.current = null;
    stableStart.current = null;
  };

  const currentStep = SCAN_ORDER[step] ?? SCAN_ORDER[0];
  const allDone = Object.keys(scanned).length >= 6;

  return (
    <div className="flex h-[calc(100dvh-64px)] flex-col overflow-hidden bg-[var(--bg-primary)]">
      {/* ═══════════════ NỬA TRÊN: CAMERA ═══════════════ */}
      <div className="relative flex-1 overflow-hidden bg-black">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          playsInline
          muted
          autoPlay
        />

        <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" />
        <canvas ref={hiddenRef} className="hidden" />

        {/* Thông báo khi chưa cấp quyền Camera */}
        {cameraError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/90 px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <i className="fa-solid fa-video-slash text-lg" />
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-zinc-300">
              {cameraError}
            </p>
            <button
              type="button"
              onClick={() => startCamera(facingMode)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
            >
              <i className="fa-solid fa-rotate-right" />
              Thử mở lại Camera
            </button>
          </div>
        )}

        {/* Thanh đếm số lượng từng màu (chuẩn 9/9) */}
        <div className="absolute left-0 right-0 top-0 z-10 flex items-center gap-2 bg-black/65 px-3 py-2 backdrop-blur-sm">
          {WCA_PALETTE.map(({ face, hex }) => {
            const count = colorCount[face] ?? 0;
            const exact = count === 9;
            const over = count > 9;
            return (
              <div key={face} className="flex flex-col items-center gap-0.5">
                <div
                  className="h-4 w-4 rounded-sm border border-white/30"
                  style={{ backgroundColor: hex }}
                />
                <span
                  className={`font-mono text-[10px] font-bold tabular-nums ${
                    exact
                      ? "text-emerald-400"
                      : over
                        ? "text-red-400"
                        : "text-white"
                  }`}
                >
                  {count}/9
                </span>
              </div>
            );
          })}

          <div className="ml-auto flex items-center gap-2">
            {wbCalibrated && (
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                WB OK
              </span>
            )}
            <span className="text-[11px] font-semibold text-white/90">
              {Object.keys(scanned).length}/6 mặt
            </span>
          </div>
        </div>

        {/* Hướng dẫn mặt đang quét */}
        {!cameraError && (
          <div className="absolute bottom-14 left-0 right-0 z-10 flex justify-center px-3">
            <div
              className="rounded-full border-2 bg-black/70 px-4 py-1 text-center text-xs font-semibold text-white backdrop-blur-sm"
              style={{ borderColor: WCA_HEX[currentStep.face] }}
            >
              {allDone ? "Đã quét đủ 6 mặt — Bấm Giải Kociemba bên dưới" : currentStep.instruction}
            </div>
          </div>
        )}

        {/* Các nút công cụ camera bên phải */}
        {!cameraError && (
          <div className="absolute right-3 top-13 z-10 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleCalibrateWhite}
              title="Đặt ô tâm hiện tại làm chuẩn Trắng (cân bằng sáng)"
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs shadow ${
                wbCalibrated
                  ? "border-emerald-400 bg-emerald-400/20 text-emerald-300"
                  : "border-white/30 bg-black/50 text-white"
              }`}
            >
              <i className="fa-solid fa-eye-dropper" />
            </button>
            <button
              type="button"
              onClick={toggleFlash}
              title="Đèn Flash"
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs shadow ${
                flashOn
                  ? "border-yellow-400 bg-yellow-400/20 text-yellow-400"
                  : "border-white/30 bg-black/50 text-white"
              }`}
            >
              <i className="fa-solid fa-bolt" />
            </button>
            <button
              type="button"
              onClick={switchCamera}
              title="Đổi camera trước/sau"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/50 text-xs text-white shadow"
            >
              <i className="fa-solid fa-camera-rotate" />
            </button>
            <button
              type="button"
              onClick={() => setAutoScan((v) => !v)}
              title="Tự động chụp khi giữ yên 0.85s"
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs shadow ${
                autoScan
                  ? "border-emerald-400 bg-emerald-400/20 text-emerald-400"
                  : "border-white/30 bg-black/50 text-white"
              }`}
            >
              <i className="fa-solid fa-wand-magic-sparkles" />
            </button>
          </div>
        )}

        {/* Nút Chụp mặt hiện tại */}
        {!cameraError && (
          <button
            type="button"
            onClick={handleCapture}
            className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-white bg-black/65 px-5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-sm transition active:scale-95"
          >
            <i className="fa-solid fa-camera" />
            Chụp mặt {currentStep.nameVi}
          </button>
        )}
      </div>

      {/* ═══════════════ NỬA DƯỚI: 3D & KẾT QUẢ GIẢI ═══════════════ */}
      <div className="flex h-[50dvh] min-h-0 flex-col overflow-y-auto border-t border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
        {/* Khu vực 3D cập nhật trực tiếp theo 6 mặt đã quét */}
        <div className="shrink-0">
          <TwistyCube
            alg={solution && !solution.startsWith("Khối Rubik") ? solution : ""}
            facelets={previewFacelets}
            orientation="wca"
            height={165}
            showControls={Boolean(solution && !solution.startsWith("Khối Rubik"))}
            autoPlay={false}
          />
        </div>

        {/* Nút Giải / Lời giải & Tư thế cầm */}
        <div className="mt-2 flex flex-col items-center gap-2">
          {!solution ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleSolve}
                disabled={!allDone || solving}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--accent-contrast)] shadow transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <i
                  className={
                    solving
                      ? "fa-solid fa-spinner fa-spin"
                      : "fa-solid fa-wand-magic-sparkles"
                  }
                />
                {solving
                  ? "Đang tính lời giải..."
                  : allDone
                    ? "Giải Kociemba"
                    : `Còn thiếu ${6 - Object.keys(scanned).length} mặt`}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-red-400"
              >
                <i className="fa-solid fa-rotate-left" />
                Quét lại
              </button>
            </div>
          ) : (
            <div className="w-full rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  <i className="fa-solid fa-check-circle mr-1.5" />
                  Lời giải tối ưu ({solution.split(/\s+/).length} bước)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(solution);
                      setCopiedSol(true);
                      setTimeout(() => setCopiedSol(false), 1200);
                    }}
                    className="rounded-md border border-emerald-400/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
                  >
                    <i
                      className={
                        copiedSol
                          ? "fa-solid fa-check mr-1"
                          : "fa-solid fa-copy mr-1"
                      }
                    />
                    {copiedSol ? "Đã chép" : "Chép"}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300 hover:text-red-400"
                  >
                    Quét mới
                  </button>
                </div>
              </div>

              <p className="mt-1.5 font-mono text-xs font-bold tracking-wide text-[var(--text-primary)] sm:text-sm">
                {solution}
              </p>

              <OrientationGuide mode="wca" compact />
            </div>
          )}

          {solveError && (
            <p className="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-center text-xs text-red-400">
              {solveError}
            </p>
          )}
        </div>

        {/* Lưới 6 mặt đã quét (bấm vào từng mặt để quét lại, bấm vào từng ô để sửa màu) */}
        <div className="mt-3 flex justify-center gap-2 overflow-x-auto pb-1">
          {SCAN_ORDER.map(({ face, nameVi }, sIdx) => {
            const colors = scanned[face];
            const isCurrent = step === sIdx;
            return (
              <div
                key={face}
                className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 transition ${
                  isCurrent
                    ? "border-amber-400/60 bg-amber-500/10"
                    : "border-transparent"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStep(sIdx);
                    setSolution(null);
                    setSolvedFacelets(null);
                  }}
                  className="text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  title={`Bấm để quét lại mặt ${nameVi}`}
                >
                  {nameVi}
                </button>
                {colors ? (
                  <div className="grid grid-cols-3 gap-[1px] rounded-sm border border-zinc-700 bg-zinc-900 p-[1px]">
                    {colors.map((c, i) => (
                      <div
                        key={i}
                        className="h-3.5 w-3.5 cursor-pointer rounded-[1px] border border-black/40"
                        style={{ backgroundColor: WCA_HEX[c] }}
                        onClick={() => i !== 4 && setEditMode({ face, idx: i })}
                        title={i === 4 ? "Ô tâm cố định" : "Nhấn để sửa màu"}
                      />
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep(sIdx)}
                    className="flex h-[46px] w-[46px] items-center justify-center rounded-sm border border-dashed border-zinc-700 bg-zinc-900/50 text-zinc-600 hover:border-zinc-500"
                    title={`Chọn quét mặt ${nameVi}`}
                  >
                    <i className="fa-solid fa-plus text-[10px]" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ══ Modal sửa màu từng ô ═════════════════════════════════════════════ */}
      {editMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setEditMode(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-3 text-center text-xs font-bold text-[var(--text-primary)]">
              Sửa màu ô #{editMode.idx + 1} — Mặt {editMode.face}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {WCA_PALETTE.map(({ face, nameVi, hex }) => (
                <button
                  key={face}
                  type="button"
                  onClick={() => {
                    setScanned((prev) => {
                      const copy = { ...prev };
                      const f = [
                        ...(copy[editMode.face] ?? Array(9).fill("U")),
                      ] as FaceColors;
                      f[editMode.idx] = face;
                      copy[editMode.face] = f;
                      return copy;
                    });
                    setSolution(null);
                    setSolvedFacelets(null);
                    setSolveError(null);
                    setEditMode(null);
                  }}
                  className="flex flex-col items-center gap-1 rounded-xl border border-[var(--border-subtle)] p-2 transition hover:scale-105"
                >
                  <div
                    className="h-7 w-7 rounded-md border border-black/30"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                    {nameVi}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setEditMode(null)}
              className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Hủy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}