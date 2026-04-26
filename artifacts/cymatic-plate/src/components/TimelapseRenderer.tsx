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

export function TimelapseRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const frameRef = useRef(0);
  const waveGridRef = useRef(createWaveGrid(GRID, GRID));
  const maskRef = useRef(createMask(config.shape, GRID, config.size));
  const pulseCountRef = useRef(0);

  useEffect(() => {
    maskRef.current = createMask(config.shape, GRID, config.size);
    waveGridRef.current = createWaveGrid(GRID, GRID);
    frameRef.current = 0;
    pulseCountRef.current = 0;
  }, [config.shape, config.size, config.speakerX, config.speakerY]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mask = maskRef.current;
    const waveGrid = waveGridRef.current;
    const frame = frameRef.current;

    const pulsePeriod = Math.max(30, Math.round(180 / (config.frequency / 100)));
    if (frame % pulsePeriod === 0) {
      exciteWaveGrid(waveGrid, config.speakerX, config.speakerY, 2.5, 3);
      pulseCountRef.current++;
    }

    for (let i = 0; i < 2; i++) {
      stepWaveGrid(waveGrid, mask, 0.9985, 0.42);
    }

    const imageData = ctx.createImageData(GRID, GRID);
    const data = imageData.data;
    const maxAmp = 0.8;

    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = y * GRID + x;
        const pIdx = idx * 4;

        if (!mask[y][x]) {
          data[pIdx] = 8;
          data[pIdx + 1] = 10;
          data[pIdx + 2] = 16;
          data[pIdx + 3] = 255;
          continue;
        }

        const h = waveGrid.current[idx];
        const norm = Math.max(-1, Math.min(1, h / maxAmp));

        const [r, g, b] = timelapseColor(norm);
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

    drawEdgeReflections(ctx, waveGrid.current, mask, canvas.width, canvas.height);

    const sx = (config.speakerX / GRID) * canvas.width;
    const sy = (config.speakerY / GRID) * canvas.height;

    const pulseFade = Math.max(0, 1 - ((frame % pulsePeriod) / pulsePeriod) * 1.5);
    if (pulseFade > 0) {
      ctx.beginPath();
      ctx.arc(sx, sy, 5 + (1 - pulseFade) * 20, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 100, ${pulseFade * 0.8})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 220, 50, 0.9)";
    ctx.fill();

    ctx.fillStyle = "rgba(180, 200, 255, 0.7)";
    ctx.font = "11px Inter, sans-serif";
    ctx.fillText(`Pulse #${pulseCountRef.current}`, 8, canvas.height - 8);

    frameRef.current++;
  }, [config]);

  useEffect(() => {
    if (!running) {
      render();
      return;
    }

    const loop = () => {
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

function timelapseColor(norm: number): [number, number, number] {
  if (norm > 0) {
    const t = norm;
    return [
      Math.round(10 + t * 245),
      Math.round(40 + t * 200),
      Math.round(200 - t * 50),
    ];
  } else {
    const t = -norm;
    return [
      Math.round(10 + t * 100),
      Math.round(40 - t * 20),
      Math.round(200 - t * 100),
    ];
  }
}

function drawEdgeReflections(
  ctx: CanvasRenderingContext2D,
  grid: Float32Array,
  mask: boolean[][],
  W: number,
  H: number
): void {
  const GW = mask[0].length;
  const GH = mask.length;
  const scaleX = W / GW;
  const scaleY = H / GH;

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let y = 1; y < GH - 1; y++) {
    for (let x = 1; x < GW - 1; x++) {
      if (!mask[y][x]) continue;

      const isEdge =
        !mask[y - 1]?.[x] || !mask[y + 1]?.[x] ||
        !mask[y]?.[x - 1] || !mask[y]?.[x + 1];

      if (isEdge) {
        const h = grid[y * GW + x];
        const absH = Math.abs(h);
        if (absH > 0.3) {
          ctx.globalAlpha = absH * 0.35;
          ctx.fillStyle = h > 0 ? "rgba(100, 180, 255, 1)" : "rgba(180, 80, 255, 1)";
          ctx.fillRect(x * scaleX - 1, y * scaleY - 1, scaleX + 2, scaleY + 2);
        }
      }
    }
  }

  ctx.restore();
}
