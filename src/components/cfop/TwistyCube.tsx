"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type StickeringMode = "full" | "F2L" | "OLL" | "PLL" | "Cross";

interface TwistyCubeProps {
  alg: string;
  setupAlg?: string;
  facelets?: string;
  stickering?: StickeringMode;
  tempo?: number;
  loop?: boolean;
  autoPlay?: boolean;
  height?: number;
  showControls?: boolean;
  orientation?: "cfop" | "wca";
  onTempoChange?: (tempo: number) => void;
}

interface ParsedMove {
  raw: string;
  axis: "x" | "y" | "z";
  layers: number[];
  angle: number; // radians
}

const MUTED_HEX = 0x27272a;
const BODY_HEX = 0x111114;

function parseAlg(algStr: string): ParsedMove[] {
  if (!algStr || !algStr.trim()) return [];
  const cleaned = algStr.replace(/[()[\]]/g, " ").trim();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const moves: ParsedMove[] = [];

  for (const tok of tokens) {
    const match = tok.match(/^([RLUDFBMESxyz]|Rw|Lw|Uw|Dw|Fw|Bw)(2'|2|')?$/);
    if (!match) continue;

    const face = match[1];
    const mod = match[2] ?? "";

    let mult = 1;
    if (mod === "'") mult = -1;
    else if (mod === "2" || mod === "2'") mult = 2;

    let axis: "x" | "y" | "z" = "y";
    let layers: number[] = [];
    let baseAngle = -Math.PI / 2;

    switch (face) {
      case "R":
        axis = "x";
        layers = [1];
        baseAngle = -Math.PI / 2;
        break;
      case "r":
      case "Rw":
        axis = "x";
        layers = [0, 1];
        baseAngle = -Math.PI / 2;
        break;
      case "L":
        axis = "x";
        layers = [-1];
        baseAngle = Math.PI / 2;
        break;
      case "l":
      case "Lw":
        axis = "x";
        layers = [-1, 0];
        baseAngle = Math.PI / 2;
        break;
      case "M":
        axis = "x";
        layers = [0];
        baseAngle = Math.PI / 2;
        break;
      case "x":
        axis = "x";
        layers = [-1, 0, 1];
        baseAngle = -Math.PI / 2;
        break;

      case "U":
        axis = "y";
        layers = [1];
        baseAngle = -Math.PI / 2;
        break;
      case "u":
      case "Uw":
        axis = "y";
        layers = [0, 1];
        baseAngle = -Math.PI / 2;
        break;
      case "D":
        axis = "y";
        layers = [-1];
        baseAngle = Math.PI / 2;
        break;
      case "d":
      case "Dw":
        axis = "y";
        layers = [-1, 0];
        baseAngle = Math.PI / 2;
        break;
      case "E":
        axis = "y";
        layers = [0];
        baseAngle = Math.PI / 2;
        break;
      case "y":
        axis = "y";
        layers = [-1, 0, 1];
        baseAngle = -Math.PI / 2;
        break;

      case "F":
        axis = "z";
        layers = [1];
        baseAngle = -Math.PI / 2;
        break;
      case "f":
      case "Fw":
        axis = "z";
        layers = [0, 1];
        baseAngle = -Math.PI / 2;
        break;
      case "B":
        axis = "z";
        layers = [-1];
        baseAngle = Math.PI / 2;
        break;
      case "b":
      case "Bw":
        axis = "z";
        layers = [-1, 0];
        baseAngle = Math.PI / 2;
        break;
      case "S":
        axis = "z";
        layers = [0];
        baseAngle = -Math.PI / 2;
        break;
      case "z":
        axis = "z";
        layers = [-1, 0, 1];
        baseAngle = -Math.PI / 2;
        break;
    }

    moves.push({
      raw: tok,
      axis,
      layers,
      angle: baseAngle * mult,
    });
  }

  return moves;
}

function invertMove(m: ParsedMove): ParsedMove {
  return {
    ...m,
    angle: -m.angle,
  };
}

export function TwistyCube({
  alg,
  setupAlg = "",
  facelets,
  stickering = "full",
  tempo = 1,
  loop = false,
  autoPlay = false,
  height = 280,
  showControls = true,
  orientation = "cfop",
  onTempoChange,
}: TwistyCubeProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [localTempo, setLocalTempo] = useState(tempo);
  const [stepIdx, setStepIdx] = useState(0);

  const parsedAlg = useMemo(() => parseAlg(alg), [alg]);
  const parsedSetup = useMemo(() => parseAlg(setupAlg), [setupAlg]);

  const engineRef = useRef<{
    cubies: THREE.Group[];
    cubeRoot: THREE.Group;
    pivot: THREE.Group;
    currentStep: number;
    isPlaying: boolean;
    tempo: number;
    animState: {
      move: ParsedMove;
      progress: number;
      selected: THREE.Group[];
      onComplete: () => void;
    } | null;
    applyInstantMove: (move: ParsedMove) => void;
    resetToSetup: () => void;
    queueNextStep: () => void;
  } | null>(null);

  useEffect(() => {
    setLocalTempo(tempo);
  }, [tempo]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.tempo = localTempo;
    }
  }, [localTempo]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    container.replaceChildren();
    setPlaying(false);
    setStepIdx(0);

    const width = container.clientWidth || 320;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(4.6, 3.8, 5.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 12;

    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight1.position.set(6, 10, 8);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.35);
    dirLight2.position.set(-6, -8, -5);
    scene.add(dirLight2);

    const cubeRoot = new THREE.Group();
    const pivot = new THREE.Group();
    scene.add(cubeRoot);
    scene.add(pivot);

    const palette =
      orientation === "cfop"
        ? {
            U: 0xffd500,
            D: 0xffffff,
            F: 0x009b48,
            B: 0x0045ad,
            R: 0xb90000,
            L: 0xff5900,
          }
        : {
            U: 0xffffff,
            D: 0xffd500,
            F: 0x009b48,
            B: 0x0045ad,
            R: 0xb90000,
            L: 0xff5900,
          };

    const bodyGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: BODY_HEX,
      roughness: 0.45,
      metalness: 0.05,
    });
    const stickerGeo = new THREE.PlaneGeometry(0.84, 0.84);

    const getFaceletIndex = (
      x: number,
      y: number,
      z: number,
      face: "U" | "D" | "F" | "B" | "R" | "L"
    ): number => {
      const colX = x + 1;
      const rowY = 1 - y;
      const rowZFromBack = z + 1;

      switch (face) {
        case "U":
          return 0 + rowZFromBack * 3 + colX;
        case "R":
          return 9 + rowY * 3 + (1 - z);
        case "F":
          return 18 + rowY * 3 + colX;
        case "D":
          return 27 + (1 - z) * 3 + colX;
        case "L":
          return 36 + rowY * 3 + rowZFromBack;
        case "B":
          return 45 + rowY * 3 + (1 - x);
      }
    };

    const getStickerColor = (
      x: number,
      y: number,
      z: number,
      face: "U" | "D" | "F" | "B" | "R" | "L"
    ): number => {
      if (facelets && facelets.length === 54) {
        const ch = facelets[getFaceletIndex(x, y, z, face)] as
          | "U"
          | "D"
          | "F"
          | "B"
          | "R"
          | "L"
          | "X";
        if (ch === "X") return MUTED_HEX;
        return palette[ch] ?? MUTED_HEX;
      }

      const baseHex = palette[face];
      if (stickering === "full" || stickering === "PLL") return baseHex;

      if (stickering === "Cross") {
        const isCenter = Math.abs(x) + Math.abs(y) + Math.abs(z) === 1;
        const isBottomEdge = y === -1 && (x === 0 || z === 0);
        return isCenter || isBottomEdge ? baseHex : MUTED_HEX;
      }

      if (stickering === "F2L") {
        if (face === "U") return MUTED_HEX;
        return baseHex;
      }

      if (stickering === "OLL") {
        if (y === 1 && face !== "U") return MUTED_HEX;
        return baseHex;
      }

      return baseHex;
    };

    const cubies: THREE.Group[] = [];

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubie = new THREE.Group();
          cubie.position.set(x, y, z);

          const body = new THREE.Mesh(bodyGeo, bodyMat);
          cubie.add(body);

          const addSticker = (
            face: "U" | "D" | "F" | "B" | "R" | "L",
            pos: [number, number, number],
            rot: [number, number, number]
          ) => {
            const mat = new THREE.MeshStandardMaterial({
              color: getStickerColor(x, y, z, face),
              roughness: 0.25,
              metalness: 0.02,
            });
            const mesh = new THREE.Mesh(stickerGeo, mat);
            mesh.position.set(...pos);
            mesh.rotation.set(...rot);
            cubie.add(mesh);
          };

          if (y === 1) addSticker("U", [0, 0.486, 0], [-Math.PI / 2, 0, 0]);
          if (y === -1) addSticker("D", [0, -0.486, 0], [Math.PI / 2, 0, 0]);
          if (z === 1) addSticker("F", [0, 0, 0.486], [0, 0, 0]);
          if (z === -1) addSticker("B", [0, 0, -0.486], [0, Math.PI, 0]);
          if (x === 1) addSticker("R", [0.486, 0, 0], [0, Math.PI / 2, 0]);
          if (x === -1) addSticker("L", [-0.486, 0, 0], [0, -Math.PI / 2, 0]);

          cubeRoot.add(cubie);
          cubies.push(cubie);
        }
      }
    }

    const snapCubie = (c: THREE.Group) => {
      c.position.set(
        Math.round(c.position.x),
        Math.round(c.position.y),
        Math.round(c.position.z)
      );
      const euler = new THREE.Euler().setFromQuaternion(c.quaternion, "XYZ");
      const snapAngle = (a: number) =>
        Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
      euler.set(snapAngle(euler.x), snapAngle(euler.y), snapAngle(euler.z));
      c.quaternion.setFromEuler(euler);
    };

    const applyInstantMove = (move: ParsedMove) => {
      const selected = cubies.filter((c) =>
        move.layers.includes(Math.round(c.position[move.axis]))
      );
      pivot.rotation.set(0, 0, 0);
      pivot.updateMatrixWorld();
      selected.forEach((c) => pivot.attach(c));
      pivot.rotation[move.axis] = move.angle;
      pivot.updateMatrixWorld();
      selected.forEach((c) => {
        cubeRoot.attach(c);
        snapCubie(c);
      });
      pivot.rotation.set(0, 0, 0);
    };

    const resetToSetup = () => {
      let idx = 0;
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const c = cubies[idx++];
            c.position.set(x, y, z);
            c.rotation.set(0, 0, 0);
            c.quaternion.identity();
          }
        }
      }
      if (!facelets) {
        for (const m of parsedSetup) {
          applyInstantMove(m);
        }
      }
    };

    resetToSetup();

    const startAnimatedMove = (move: ParsedMove, onComplete: () => void) => {
      const selected = cubies.filter((c) =>
        move.layers.includes(Math.round(c.position[move.axis]))
      );
      pivot.rotation.set(0, 0, 0);
      pivot.updateMatrixWorld();
      selected.forEach((c) => pivot.attach(c));

      if (engineRef.current) {
        engineRef.current.animState = {
          move,
          progress: 0,
          selected,
          onComplete,
        };
      }
    };

    const queueNextStep = () => {
      const eng = engineRef.current;
      if (!eng) return;

      if (eng.currentStep >= parsedAlg.length) {
        if (loop && eng.isPlaying) {
          setTimeout(() => {
            if (!engineRef.current?.isPlaying) return;
            eng.resetToSetup();
            eng.currentStep = 0;
            setStepIdx(0);
            eng.queueNextStep();
          }, 600);
        } else {
          eng.isPlaying = false;
          setPlaying(false);
        }
        return;
      }

      const move = parsedAlg[eng.currentStep];
      startAnimatedMove(move, () => {
        eng.currentStep += 1;
        setStepIdx(eng.currentStep);
        if (eng.isPlaying) {
          eng.queueNextStep();
        }
      });
    };

    engineRef.current = {
      cubies,
      cubeRoot,
      pivot,
      currentStep: 0,
      isPlaying: false,
      tempo: localTempo,
      animState: null,
      applyInstantMove,
      resetToSetup,
      queueNextStep,
    };

    if (autoPlay && parsedAlg.length > 0) {
      setTimeout(() => {
        if (!engineRef.current) return;
        engineRef.current.isPlaying = true;
        setPlaying(true);
        engineRef.current.queueNextStep();
      }, 250);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const eng = engineRef.current;
      if (eng && eng.animState) {
        const { move, selected, onComplete } = eng.animState;
        const speed = 3.8 * eng.tempo;
        eng.animState.progress = Math.min(1, eng.animState.progress + dt * speed);

        const t = eng.animState.progress;
        const eased = 1 - Math.pow(1 - t, 3);
        pivot.rotation[move.axis] = move.angle * eased;

        if (eng.animState.progress >= 1) {
          pivot.rotation[move.axis] = move.angle;
          pivot.updateMatrixWorld();
          selected.forEach((c) => {
            cubeRoot.attach(c);
            snapCubie(c);
          });
          pivot.rotation.set(0, 0, 0);
          eng.animState = null;
          onComplete();
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth || 320;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      bodyGeo.dispose();
      bodyMat.dispose();
      stickerGeo.dispose();
      container.replaceChildren();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedAlg, parsedSetup, facelets, stickering, height, autoPlay, loop, orientation]);

  const finishCurrentAnimImmediately = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || !eng.animState) return;
    const { move, selected } = eng.animState;
    eng.pivot.rotation[move.axis] = move.angle;
    eng.pivot.updateMatrixWorld();
    selected.forEach((c) => {
      eng.cubeRoot.attach(c);
      c.position.set(
        Math.round(c.position.x),
        Math.round(c.position.y),
        Math.round(c.position.z)
      );
      const euler = new THREE.Euler().setFromQuaternion(c.quaternion, "XYZ");
      const snap = (a: number) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
      euler.set(snap(euler.x), snap(euler.y), snap(euler.z));
      c.quaternion.setFromEuler(euler);
    });
    eng.pivot.rotation.set(0, 0, 0);
    eng.animState = null;
    eng.currentStep += 1;
    setStepIdx(eng.currentStep);
  }, []);

  const handleStart = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.isPlaying = false;
    eng.animState = null;
    setPlaying(false);
    eng.resetToSetup();
    eng.currentStep = 0;
    setStepIdx(0);
  };

  const handleEnd = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.isPlaying = false;
    eng.animState = null;
    setPlaying(false);
    eng.resetToSetup();
    for (const m of parsedAlg) {
      eng.applyInstantMove(m);
    }
    eng.currentStep = parsedAlg.length;
    setStepIdx(parsedAlg.length);
  };

  const handlePlayPause = () => {
    const eng = engineRef.current;
    if (!eng || parsedAlg.length === 0) return;

    if (playing) {
      eng.isPlaying = false;
      setPlaying(false);
    } else {
      if (eng.currentStep >= parsedAlg.length) {
        eng.resetToSetup();
        eng.currentStep = 0;
        setStepIdx(0);
      }
      eng.isPlaying = true;
      setPlaying(true);
      if (!eng.animState) {
        eng.queueNextStep();
      }
    }
  };

  const handleStep = (dir: -1 | 1) => {
    const eng = engineRef.current;
    if (!eng || parsedAlg.length === 0) return;

    eng.isPlaying = false;
    setPlaying(false);
    if (eng.animState) {
      finishCurrentAnimImmediately();
    }

    if (dir === 1 && eng.currentStep < parsedAlg.length) {
      const m = parsedAlg[eng.currentStep];
      eng.applyInstantMove(m);
      eng.currentStep += 1;
      setStepIdx(eng.currentStep);
    } else if (dir === -1 && eng.currentStep > 0) {
      eng.currentStep -= 1;
      const m = invertMove(parsedAlg[eng.currentStep]);
      eng.applyInstantMove(m);
      setStepIdx(eng.currentStep);
    }
  };

  const cycleTempo = () => {
    const speeds = [0.5, 1, 1.5];
    const next = speeds[(speeds.indexOf(localTempo) + 1) % speeds.length];
    setLocalTempo(next);
    onTempoChange?.(next);
  };

  return (
    <div className="flex w-full flex-col items-center">
      <div
        className="relative w-full cursor-grab overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 active:cursor-grabbing"
        style={{ height: `${height}px` }}
      >
        <div ref={mountRef} className="h-full w-full" />

        {parsedAlg.length > 0 && (
          <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-md bg-black/50 px-2 py-0.5 font-mono text-[11px] text-zinc-300 backdrop-blur-sm">
            {stepIdx}/{parsedAlg.length}
          </div>
        )}
      </div>

      <p className="mt-2 text-xs text-[var(--text-muted)]">
        <i className="fa-solid fa-hand-pointer mr-1.5" />
        Kéo khối để xoay 360°
      </p>

      {showControls && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleStart}
            title="Về đầu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <i className="fa-solid fa-backward-fast" />
          </button>

          <button
            type="button"
            onClick={() => handleStep(-1)}
            title="Lùi 1 bước"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <i className="fa-solid fa-backward-step" />
          </button>

          <button
            type="button"
            onClick={handlePlayPause}
            title={playing ? "Tạm dừng" : "Phát"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-primary)] text-sm text-[var(--accent-contrast)] shadow-sm transition hover:opacity-90"
          >
            <i className={playing ? "fa-solid fa-pause" : "fa-solid fa-play"} />
          </button>

          <button
            type="button"
            onClick={() => handleStep(1)}
            title="Tiến 1 bước"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <i className="fa-solid fa-forward-step" />
          </button>

          <button
            type="button"
            onClick={handleEnd}
            title="Về cuối"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <i className="fa-solid fa-forward-fast" />
          </button>

          <div className="mx-1 h-5 w-px bg-[var(--border-subtle)]" />

          <button
            type="button"
            onClick={cycleTempo}
            title="Tốc độ mô phỏng"
            className="flex h-9 min-w-[46px] items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            {localTempo}x
          </button>
        </div>
      )}
    </div>
  );
}

export default TwistyCube;