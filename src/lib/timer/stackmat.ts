"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type StackmatStatus =
  | "disconnected"
  | "waiting"
  | "idle"
  | "hand"
  | "ready"
  | "running"
  | "stopped"
  | "lost"
  | "error";

export interface StackmatPacket {
  rawStatus: string;
  status: Exclude<StackmatStatus, "disconnected" | "waiting" | "lost" | "error">;
  timeMs: number;
}

export interface StackmatPacketEvent {
  rawStatus: string;
  status: Exclude<StackmatStatus, "disconnected" | "waiting" | "lost" | "error">;
  timeMs: number;
  isRunning: boolean;
}

interface UseStackmatOptions {
  onPacket?: (event: StackmatPacketEvent) => void;
  onStart?: () => void;
  onStop?: (timeMs: number) => void;
  onReset?: () => void;
}

const VALID_STATUS_CHARS = new Set(["I", "A", "S", " ", "L", "R", "C"]);

function mapStatusChar(
  ch: string,
): Exclude<StackmatStatus, "disconnected" | "waiting" | "lost" | "error"> {
  switch (ch) {
    case "A":
      return "ready";
    case "S":
      return "running";
    case "L":
    case "R":
      return "hand";
    case " ":
      return "stopped";
    case "I":
    case "C":
    default:
      return "idle";
  }
}

/**
 * Giải mã 1 gói tin Stackmat (9 byte cho 5 chữ số hoặc 10 byte cho 6 chữ số).
 * Kiểm tra checksum: 64 + tổng các chữ số === byte checksum.
 */
export function parseStackmatPacket(bytes: number[]): StackmatPacket | null {
  // Hỗ trợ cả gói 9 byte (5 digits + checksum + \r/\n) và 10 byte (6 digits + checksum + \r/\n)
  for (const digitCount of [6, 5]) {
    const minLen = 1 + digitCount + 1; // status + digits + checksum
    if (bytes.length < minLen) continue;

    // Thử tìm vị trí bắt đầu hợp lệ trong buffer
    for (let start = 0; start <= bytes.length - minLen; start++) {
      const statusChar = String.fromCharCode(bytes[start]);
      if (!VALID_STATUS_CHARS.has(statusChar)) continue;

      let sum = 0;
      let validDigits = true;
      const digits: number[] = [];

      for (let i = 0; i < digitCount; i++) {
        const b = bytes[start + 1 + i];
        if (b < 48 || b > 57) {
          validDigits = false;
          break;
        }
        const d = b - 48;
        digits.push(d);
        sum += d;
      }
      if (!validDigits) continue;

      const checksumByte = bytes[start + 1 + digitCount];
      if (64 + sum !== checksumByte) continue;

      const minutes = digits[0];
      const seconds = digits[1] * 10 + digits[2];
      const millis =
        digitCount === 6
          ? digits[3] * 100 + digits[4] * 10 + digits[5]
          : (digits[3] * 10 + digits[4]) * 10;

      const timeMs = (minutes * 60 + seconds) * 1000 + millis;
      return {
        rawStatus: statusChar,
        status: mapStatusChar(statusChar),
        timeMs,
      };
    }
  }
  return null;
}

/**
 * Bộ giải mã UART RS-232 1200 baud (1 start bit, 8 data bits LSB-first, 1 stop bit).
 * Chạy song song cho cả cực tín hiệu thuận và đảo pha.
 */
class UartDecoder {
  private state: "idle" | "start" | "data" | "stop" = "idle";
  private sampleCounter = 0;
  private bitIndex = 0;
  private currentByte = 0;
  private buffer: number[] = [];
  private readonly samplesPerBit: number;
  private readonly inverted: boolean;

  constructor(sampleRate: number, inverted: boolean) {
    this.samplesPerBit = sampleRate / 1200;
    this.inverted = inverted;
  }

  processSample(
    sample: number,
    midpoint: number,
    onPacket: (pkt: StackmatPacket) => void,
  ) {
    const bit = this.inverted ? (sample < midpoint ? 1 : 0) : sample > midpoint ? 1 : 0;

    if (this.state === "idle") {
      if (bit === 0) {
        this.state = "start";
        this.sampleCounter = 0.5 * this.samplesPerBit;
      }
      return;
    }

    this.sampleCounter -= 1;
    if (this.sampleCounter > 0) return;

    if (this.state === "start") {
      if (bit === 0) {
        this.state = "data";
        this.bitIndex = 0;
        this.currentByte = 0;
        this.sampleCounter += this.samplesPerBit;
      } else {
        this.state = "idle";
      }
      return;
    }

    if (this.state === "data") {
      this.currentByte |= bit << this.bitIndex;
      this.bitIndex += 1;
      if (this.bitIndex >= 8) {
        this.state = "stop";
      }
      this.sampleCounter += this.samplesPerBit;
      return;
    }

    if (this.state === "stop") {
      if (bit === 1) {
        const b = this.currentByte;
        if (b === 10 || b === 13) {
          if (this.buffer.length >= 7) {
            const pkt = parseStackmatPacket(this.buffer);
            if (pkt) onPacket(pkt);
          }
          this.buffer = [];
        } else {
          this.buffer.push(b);
          if (this.buffer.length >= 12) {
            const pkt = parseStackmatPacket(this.buffer);
            if (pkt) {
              onPacket(pkt);
              this.buffer = [];
            } else {
              this.buffer.shift();
            }
          }
        }
      } else {
        // Framing error: reset buffer
        this.buffer = [];
      }
      this.state = "idle";
    }
  }
}

export function useStackmat(options: UseStackmatOptions = {}) {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<StackmatStatus>("disconnected");
  const [timeMs, setTimeMs] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const lastPacketAtRef = useRef<number>(0);
  const prevStatusRef = useRef<string>("");
  const prevTimeMsRef = useRef<number>(0);
  const solveSavedForRunRef = useRef<boolean>(false);

  const cleanupAudio = useCallback(() => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    try {
      sourceRef.current?.disconnect();
    } catch {
      // ignore
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
    }
    processorRef.current = null;
    sourceRef.current = null;
    streamRef.current = null;
    audioCtxRef.current = null;
  }, []);

  const disconnect = useCallback(() => {
    cleanupAudio();
    prevStatusRef.current = "";
    prevTimeMsRef.current = 0;
    solveSavedForRunRef.current = false;
    lastPacketAtRef.current = 0;
    setEnabled(false);
    setStatus("disconnected");
    setErrorMessage(null);
  }, [cleanupAudio]);

  const connect = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setErrorMessage("Trình duyệt không hỗ trợ thu âm Micro (Web Audio API).");
      return;
    }

    cleanupAudio();
    setErrorMessage(null);
    setEnabled(true);
    setStatus("waiting");
    lastPacketAtRef.current = 0;
    prevStatusRef.current = "";
    prevTimeMsRef.current = 0;
    solveSavedForRunRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      sourceRef.current = source;

      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      const normalUart = new UartDecoder(ctx.sampleRate, false);
      const invertedUart = new UartDecoder(ctx.sampleRate, true);

      let envMin = -0.05;
      let envMax = 0.05;

      const handlePacket = (pkt: StackmatPacket) => {
        lastPacketAtRef.current = performance.now();

        const prevStatus = prevStatusRef.current;
        const prevTimeMs = prevTimeMsRef.current;
        prevStatusRef.current = pkt.rawStatus;
        prevTimeMsRef.current = pkt.timeMs;

        const isRunning =
          pkt.rawStatus === "S" || (pkt.timeMs > prevTimeMs && pkt.timeMs > 0);

        // Phát sự kiện gói tin đầy đủ để caller xử lý state machine chống stale closure
        optionsRef.current.onPacket?.({
          rawStatus: pkt.rawStatus,
          status: pkt.status,
          timeMs: pkt.timeMs,
          isRunning,
        });

        // 1. Đang chạy
        if (isRunning) {
          setTimeMs(pkt.timeMs);
          if (prevStatus !== "S") {
            solveSavedForRunRef.current = false;
            optionsRef.current.onStart?.();
          }
          setStatus("running");
          return;
        }

        // 2. Dừng từ trạng thái đang chạy
        if (prevStatus === "S" && !solveSavedForRunRef.current) {
          const finalMs = pkt.timeMs > 0 ? pkt.timeMs : prevTimeMs;
          if (finalMs > 0) {
            solveSavedForRunRef.current = true;
            setTimeMs(finalMs);
            setStatus("stopped");
            optionsRef.current.onStop?.(finalMs);
            return;
          }
        }

        // 3. Bấm Reset ('I', timeMs === 0): chỉ về idle, không reset timeMs
        if (pkt.rawStatus === "I" && pkt.timeMs === 0) {
          if (prevStatus !== "I") {
            optionsRef.current.onReset?.();
          }
          setStatus("idle");
          return;
        }

        // 4. Sẵn sàng 2 tay ('A'): đưa về 0.00
        if (pkt.rawStatus === "A") {
          solveSavedForRunRef.current = false;
          setTimeMs(0);
          setStatus("ready");
          return;
        }

        if (pkt.timeMs > 0) {
          setTimeMs(pkt.timeMs);
        }
        setStatus(pkt.status);
      };

      processor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        let bufMin = Infinity;
        let bufMax = -Infinity;
        for (let i = 0; i < input.length; i++) {
          const v = input[i];
          if (v < bufMin) bufMin = v;
          if (v > bufMax) bufMax = v;
        }

        // Ngưỡng biên độ thích nghi (adaptive threshold)
        envMin = envMin * 0.75 + bufMin * 0.25;
        envMax = envMax * 0.75 + bufMax * 0.25;

        if (envMax - envMin < 0.015) return;
        const midpoint = (envMin + envMax) * 0.5;

        for (let i = 0; i < input.length; i++) {
          const s = input[i];
          normalUart.processSample(s, midpoint, handlePacket);
          invertedUart.processSample(s, midpoint, handlePacket);
        }
      };

      source.connect(processor);
      // ScriptProcessorNode cần nối tới destination để onaudioprocess chạy trên một số trình duyệt
      const zeroGain = ctx.createGain();
      zeroGain.gain.value = 0;
      processor.connect(zeroGain);
      zeroGain.connect(ctx.destination);
    } catch (err) {
      cleanupAudio();
      setEnabled(false);
      setStatus("error");
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Bạn đã từ chối quyền Micro. Hãy cấp quyền Micro để đọc tín hiệu Stackmat."
          : "Không thể mở cổng Micro. Kiểm tra dây 3.5mm và thiết bị thu âm.";
      setErrorMessage(msg);
    }
  }, [cleanupAudio]);

  const toggle = useCallback(async () => {
    if (enabled) {
      disconnect();
    } else {
      await connect();
    }
  }, [enabled, disconnect, connect]);

  // Theo dõi mất tín hiệu khi đang bật nhưng quá 1.8s không nhận được gói tin hợp lệ
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (
        lastPacketAtRef.current > 0 &&
        performance.now() - lastPacketAtRef.current > 1800
      ) {
        setStatus("lost");
      }
    }, 500);
    return () => clearInterval(id);
  }, [enabled]);

  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, [cleanupAudio]);

  return {
    enabled,
    status,
    timeMs,
    errorMessage,
    connect,
    disconnect,
    toggle,
  };
}
