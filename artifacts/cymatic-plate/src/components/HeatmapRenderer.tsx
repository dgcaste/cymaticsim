import { useEffect, useRef, useCallback } from "react";
import { createMask, cmToCells } from "@/lib/waveSimulation";
import {
  GRID,
  createEngine,
  resetEngineState,
  stepContinuous,
  getMax,
} from "@/lib/cymaticEngine";
import type { SimConfig } from "@/lib/waveSimulation";

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

export function HeatmapRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number>(0);
  const engineRef = useRef(
    createEngine(GRID, GRID, createMask("circle", GRID, cmToCells(80, GRID))),
  );

  useEffect(() => {
    const cells = cmToCells(config.sizeCm, GRID);
    const mask = createMask(config.shape, GRID, cells);
    engineRef.current = createEngine(GRID, GRID, mask);
  }, [config.shape, config.sizeCm]);

  useEffect(() => {
    resetEngineState(engineRef.current);
  }, [config.speakerX, config.speakerY, config.frequency]);

  const render = useCallback(() => {
    const eng = engineRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (running) {
      stepContinuous(eng, {
        speakerX: config.speakerX,
        speakerY: config.speakerY,
        frequency: config.frequency,
        amplitude: 1.0,
        speed: 0.5,
        damping: 0.998,
        dt: 1.0,
        subSteps: 5,
        rmsAlpha: 0.04,
      });
    }

    const maxRms = getMax(eng.rms) || 1;

    if (!offscreenRef.current) {
      const oc = document.createElement("canvas");
      oc.width = GRID;
      oc.height = GRID;
      offscreenRef.current = oc;
    }
    const offscreen = offscreenRef.current;
    const offCtx = offscreen.getContext("2d")!;
    const imageData = offCtx.createImageData(GRID, GRID);
    const data = imageData.data;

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

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);

    drawSpeaker(ctx, config.speakerX, config.speakerY, canvas.width, canvas.height);

    if (eng.rmsSamples < 50) {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "11px Inter, sans-serif";
      ctx.fillText("Converging…", 10, 18);
    }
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
      data-testid="canvas-heatmap"
    />
  );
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
