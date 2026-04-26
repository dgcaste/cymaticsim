import { useEffect, useRef, useCallback } from "react";
import { createMask, cmToCells } from "@/lib/waveSimulation";
import {
  GRID,
  createEngine,
  resetEngineState,
  stepContinuous,
  getAbsMax,
} from "@/lib/cymaticEngine";
import type { SimConfig } from "@/lib/waveSimulation";

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

export function WaterRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number>(0);
  const engineRef = useRef(
    createEngine(GRID, GRID, createMask("circle", GRID, cmToCells(80, GRID))),
  );
  const peakRef = useRef(0.5);

  useEffect(() => {
    const cells = cmToCells(config.sizeCm, GRID);
    const mask = createMask(config.shape, GRID, cells);
    engineRef.current = createEngine(GRID, GRID, mask);
    peakRef.current = 0.5;
  }, [config.shape, config.sizeCm]);

  useEffect(() => {
    resetEngineState(engineRef.current);
    peakRef.current = 0.5;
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
        amplitude: 1.4,
        speed: 0.5,
        damping: 0.998,
        dt: 1.0,
        subSteps: 5,
        rmsAlpha: 0.04,
      });
    }

    const absMax = getAbsMax(eng.current);
    peakRef.current = peakRef.current * 0.9 + Math.max(absMax, 0.05) * 0.1;
    const norm = peakRef.current || 1;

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

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);

    drawSpeaker(ctx, config.speakerX, config.speakerY, canvas.width, canvas.height);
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
      data-testid="canvas-water"
    />
  );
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
