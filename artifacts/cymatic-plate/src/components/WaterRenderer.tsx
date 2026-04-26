import { useEffect, useRef, useCallback } from "react";
import { createMask } from "@/lib/waveSimulation";
import type { SimConfig } from "@/lib/waveSimulation";
import { createWaveGrid, stepWaveGrid, exciteWaveGrid } from "@/lib/wavePhysics";

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

const GRID = 160;

export function WaterRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const waveGridRef = useRef(createWaveGrid(GRID, GRID));
  const maskRef = useRef(createMask(config.shape, GRID, config.size));

  useEffect(() => {
    maskRef.current = createMask(config.shape, GRID, config.size);
    waveGridRef.current = createWaveGrid(GRID, GRID);
  }, [config.shape, config.size]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mask = maskRef.current;
    const waveGrid = waveGridRef.current;

    const phase = timeRef.current * config.frequency * 0.08;
    const amplitude = Math.sin(phase) * 0.8;

    exciteWaveGrid(
      waveGrid,
      config.speakerX,
      config.speakerY,
      amplitude,
      2
    );

    for (let i = 0; i < 3; i++) {
      stepWaveGrid(waveGrid, mask, 0.998, 0.45);
    }

    const imageData = ctx.createImageData(GRID, GRID);
    const data = imageData.data;

    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = y * GRID + x;
        const pIdx = idx * 4;

        if (!mask[y][x]) {
          data[pIdx] = 10;
          data[pIdx + 1] = 12;
          data[pIdx + 2] = 18;
          data[pIdx + 3] = 255;
          continue;
        }

        const h = waveGrid.current[idx];
        const [r, g, b] = waterColor(h);
        data[pIdx] = r;
        data[pIdx + 1] = g;
        data[pIdx + 2] = b;
        data[pIdx + 3] = 255;
      }
    }

    const tmpCanvas = document.createElement("canvas");
    tmpCanvas.width = GRID;
    tmpCanvas.height = GRID;
    const tmpCtx = tmpCanvas.getContext("2d")!;
    tmpCtx.putImageData(imageData, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tmpCanvas, 0, 0, canvas.width, canvas.height);

    drawWaterHighlights(ctx, waveGrid.current, mask, canvas.width, canvas.height);

    const sx = (config.speakerX / GRID) * canvas.width;
    const sy = (config.speakerY / GRID) * canvas.height;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 220, 100, 0.8)";
    ctx.fill();
  }, [config]);

  useEffect(() => {
    if (!running) {
      render();
      return;
    }

    const loop = () => {
      timeRef.current += 1;
      render();
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [running, render]);

  return (
    <canvas
      ref={canvasRef}
      width={canvasSize}
      height={canvasSize}
      className="rounded-lg w-full h-full"
    />
  );
}

function waterColor(h: number): [number, number, number] {
  const clamped = Math.max(-1, Math.min(1, h));
  if (clamped >= 0) {
    const t = clamped;
    const r = Math.round(20 + t * 40);
    const g = Math.round(80 + t * 120);
    const b = Math.round(180 + t * 75);
    return [r, g, b];
  } else {
    const t = -clamped;
    const r = Math.round(5 + t * 15);
    const g = Math.round(30 + t * 50);
    const b = Math.round(90 + t * 90);
    return [r, g, b];
  }
}

function drawWaterHighlights(
  ctx: CanvasRenderingContext2D,
  grid: Float32Array,
  mask: boolean[][],
  W: number,
  H: number
): void {
  const scale = W / mask[0].length;
  ctx.save();
  for (let y = 1; y < mask.length - 1; y += 2) {
    for (let x = 1; x < mask[0].length - 1; x += 2) {
      if (!mask[y][x]) continue;
      const h = grid[y * mask[0].length + x];
      if (h > 0.5) {
        const t = (h - 0.5) / 0.5;
        ctx.globalAlpha = t * 0.4;
        ctx.fillStyle = "white";
        ctx.fillRect(x * scale, y * scale, scale * 2, scale * 2);
      }
    }
  }
  ctx.restore();
}
