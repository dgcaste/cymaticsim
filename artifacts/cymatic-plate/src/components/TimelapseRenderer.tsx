import { useEffect, useRef, useCallback } from "react";
import type { MutableRefObject } from "react";
import { createMask, cmToCells } from "@/lib/waveSimulation";
import {
  GRID,
  createEngine,
  resetEngineState,
  stepContinuous,
  getMax,
  getAbsMax,
  type CymaticEngine,
} from "@/lib/cymaticEngine";
import {
  createSandParticles,
  updateSand,
  type SandParticle,
} from "@/lib/sandParticles";
import type { SimConfig, TimelapseRender } from "@/lib/waveSimulation";

const TARGET_SIM_STEPS_PER_SEC = 300;
const BASE_RMS_ALPHA = 0.04;

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

export function TimelapseRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number>(0);
  const engineRef = useRef(
    createEngine(GRID, GRID, createMask("circle", GRID, cmToCells(80, GRID))),
  );
  const stepAccumRef = useRef(0);
  const particlesRef = useRef<SandParticle[]>([]);
  const peakRef = useRef(0.5);
  const lastFrameClockRef = useRef(0);
  const elapsedSimStepsRef = useRef(0);

  useEffect(() => {
    const cells = cmToCells(config.sizeCm, GRID);
    const mask = createMask(config.shape, GRID, cells);
    engineRef.current = createEngine(GRID, GRID, mask);
    particlesRef.current = createSandParticles(config.sandCount, mask, GRID);
    stepAccumRef.current = 0;
    peakRef.current = 0.5;
    lastFrameClockRef.current = 0;
    elapsedSimStepsRef.current = 0;
  }, [config.shape, config.sizeCm]);

  useEffect(() => {
    resetEngineState(engineRef.current);
    particlesRef.current = createSandParticles(
      config.sandCount,
      engineRef.current.mask,
      GRID,
    );
    stepAccumRef.current = 0;
    peakRef.current = 0.5;
    lastFrameClockRef.current = 0;
    elapsedSimStepsRef.current = 0;
  }, [
    config.speakerX,
    config.speakerY,
    config.frequency,
    config.timelapseRender,
    config.sandCount,
  ]);

  const render = useCallback(() => {
    const eng = engineRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const now = performance.now();
    if (lastFrameClockRef.current === 0) lastFrameClockRef.current = now;
    const realDt = Math.min(100, now - lastFrameClockRef.current);
    lastFrameClockRef.current = now;

    if (running) {
      stepAccumRef.current +=
        (realDt / 1000) * TARGET_SIM_STEPS_PER_SEC * config.timeDilation;
      const steps = Math.min(80, Math.floor(stepAccumRef.current));
      stepAccumRef.current -= steps;

      if (steps > 0) {
        const rmsAlpha = BASE_RMS_ALPHA * Math.min(1, config.timeDilation * 4);
        stepContinuous(eng, {
          speakerX: config.speakerX,
          speakerY: config.speakerY,
          frequency: config.frequency,
          amplitude: 1.0,
          speed: 0.5,
          damping: 0.998,
          dt: 1.0,
          subSteps: steps,
          rmsAlpha,
        });
        elapsedSimStepsRef.current += steps;

        if (config.timelapseRender === "sand") {
          const fieldMax = getMax(eng.rms) || 1;
          updateSand(particlesRef.current, {
            field: eng.rms,
            mask: eng.mask,
            gridSize: GRID,
            fieldMax,
            strength: 1.4,
            jitter: 0.45,
            damping: 0.82,
            settleThreshold: 0.07,
          });
        }
      }
    }

    const absMax = getAbsMax(eng.current);
    peakRef.current = peakRef.current * 0.92 + Math.max(absMax, 0.05) * 0.08;

    if (config.timelapseRender === "heatmap") {
      renderHeatmap(ctx, eng, offscreenRef, canvas.width, canvas.height);
    } else if (config.timelapseRender === "water") {
      renderWater(ctx, eng, peakRef.current, offscreenRef, canvas.width, canvas.height);
    } else {
      renderSandField(ctx, eng, particlesRef.current, canvas.width, canvas.height);
    }

    drawSpeaker(ctx, config.speakerX, config.speakerY, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(180,200,255,0.75)";
    ctx.font = "11px Inter, sans-serif";
    const speedTxt = config.timeDilation >= 1 ? "1×" : `${(1 / config.timeDilation).toFixed(0)}× slower`;
    const elapsedSec = (elapsedSimStepsRef.current / TARGET_SIM_STEPS_PER_SEC).toFixed(1);
    ctx.fillText(`Sim t = ${elapsedSec}s · ${speedTxt}`, 10, canvas.height - 10);
  }, [config, running]);

  useEffect(() => {
    const loop = () => {
      render();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [render]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasSize}
      height={canvasSize}
      className="rounded-lg w-full h-full"
      data-testid="canvas-timelapse"
    />
  );
}

function ensureOffscreen(
  ref: MutableRefObject<HTMLCanvasElement | null>,
): HTMLCanvasElement {
  if (!ref.current) {
    const oc = document.createElement("canvas");
    oc.width = GRID;
    oc.height = GRID;
    ref.current = oc;
  }
  return ref.current;
}

function renderHeatmap(
  ctx: CanvasRenderingContext2D,
  eng: CymaticEngine,
  offscreenRef: MutableRefObject<HTMLCanvasElement | null>,
  W: number,
  H: number,
) {
  const offscreen = ensureOffscreen(offscreenRef);
  const offCtx = offscreen.getContext("2d")!;
  const imageData = offCtx.createImageData(GRID, GRID);
  const data = imageData.data;
  const maxRms = getMax(eng.rms) || 1;

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const idx = y * GRID + x;
      const pIdx = idx * 4;
      if (!eng.mask[y][x]) {
        data[pIdx] = 14;
        data[pIdx + 1] = 16;
        data[pIdx + 2] = 22;
        data[pIdx + 3] = 255;
        continue;
      }
      const norm = eng.rms[idx] / maxRms;
      const [r, g, b] = infernoColor(norm);
      data[pIdx] = r;
      data[pIdx + 1] = g;
      data[pIdx + 2] = b;
      data[pIdx + 3] = 255;
    }
  }
  offCtx.putImageData(imageData, 0, 0);

  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(offscreen, 0, 0, W, H);
}

function renderWater(
  ctx: CanvasRenderingContext2D,
  eng: CymaticEngine,
  peak: number,
  offscreenRef: MutableRefObject<HTMLCanvasElement | null>,
  W: number,
  H: number,
) {
  const offscreen = ensureOffscreen(offscreenRef);
  const offCtx = offscreen.getContext("2d")!;
  const imageData = offCtx.createImageData(GRID, GRID);
  const data = imageData.data;
  const norm = peak || 1;

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const idx = y * GRID + x;
      const pIdx = idx * 4;
      if (!eng.mask[y][x]) {
        data[pIdx] = 8;
        data[pIdx + 1] = 12;
        data[pIdx + 2] = 18;
        data[pIdx + 3] = 255;
        continue;
      }
      const v = eng.current[idx] / norm;
      const xPrev = x > 0 ? eng.current[idx - 1] / norm : v;
      const yPrev = y > 0 ? eng.current[idx - GRID] / norm : v;
      const slope = v - 0.6 * xPrev - 0.4 * yPrev;

      const baseR = 12;
      const baseG = 36;
      const baseB = 78;
      const highlight = Math.max(0, slope) * 220;
      const shadow = Math.max(0, -slope) * 50;
      const surfaceTint = Math.max(0, v) * 60;

      const r = Math.min(255, Math.max(0, baseR - shadow + highlight * 0.6));
      const g = Math.min(255, Math.max(0, baseG - shadow * 0.5 + highlight * 0.85 + surfaceTint));
      const b = Math.min(255, Math.max(0, baseB + surfaceTint * 1.2 + highlight * 0.9));

      data[pIdx] = r;
      data[pIdx + 1] = g;
      data[pIdx + 2] = b;
      data[pIdx + 3] = 255;
    }
  }
  offCtx.putImageData(imageData, 0, 0);

  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(offscreen, 0, 0, W, H);
}

function renderSandField(
  ctx: CanvasRenderingContext2D,
  eng: CymaticEngine,
  particles: SandParticle[],
  W: number,
  H: number,
) {
  ctx.fillStyle = "#0a0e16";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#13182a";
  ctx.beginPath();
  const cellSize = W / GRID;
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (eng.mask[y][x]) {
        ctx.rect(x * cellSize, y * cellSize, cellSize + 0.5, cellSize + 0.5);
      }
    }
  }
  ctx.fill();

  const scale = W / GRID;
  for (const p of particles) {
    const px = p.x * scale;
    const py = p.y * scale;
    ctx.beginPath();
    ctx.arc(px, py, p.radius * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = p.settled ? "#f5e6c0" : "rgba(245,230,192,0.65)";
    ctx.fill();
  }
}

function infernoColor(t: number): [number, number, number] {
  const v = Math.max(0, Math.min(1, t));
  if (v < 0.15) {
    const s = v / 0.15;
    return [Math.round(s * 50), Math.round(s * 8), Math.round(60 + s * 60)];
  }
  if (v < 0.35) {
    const s = (v - 0.15) / 0.2;
    return [Math.round(50 + s * 110), Math.round(8 + s * 22), Math.round(120 + s * 20)];
  }
  if (v < 0.55) {
    const s = (v - 0.35) / 0.2;
    return [Math.round(160 + s * 70), Math.round(30 + s * 35), Math.round(140 - s * 80)];
  }
  if (v < 0.78) {
    const s = (v - 0.55) / 0.23;
    return [Math.round(230 + s * 25), Math.round(65 + s * 110), Math.round(60 - s * 40)];
  }
  const s = (v - 0.78) / 0.22;
  return [255, Math.round(175 + s * 75), Math.round(20 + s * 200)];
}

function drawSpeaker(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  W: number,
  H: number,
) {
  const x = (sx / GRID) * W;
  const y = (sy / GRID) * H;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,225,90,0.95)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.stroke();
}
