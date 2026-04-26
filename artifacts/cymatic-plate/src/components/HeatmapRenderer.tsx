import { useEffect, useRef, useCallback } from "react";
import { buildAmplitudeGrid } from "@/lib/waveSimulation";
import type { SimConfig } from "@/lib/waveSimulation";

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

export function HeatmapRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const GRID = 200;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { grid, mask } = buildAmplitudeGrid(config, GRID, timeRef.current);
    const imageData = ctx.createImageData(GRID, GRID);
    const data = imageData.data;

    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = y * GRID + x;
        const pIdx = idx * 4;

        if (!mask[y][x]) {
          data[pIdx] = 14;
          data[pIdx + 1] = 16;
          data[pIdx + 2] = 22;
          data[pIdx + 3] = 255;
          continue;
        }

        const val = grid[idx];
        const [r, g, b] = heatmapColor(val);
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

    const sx = (config.speakerX / GRID) * canvas.width;
    const sy = (config.speakerY / GRID) * canvas.height;
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 100, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx, sy, 10 + Math.sin(timeRef.current * 5) * 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 100, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [config]);

  useEffect(() => {
    if (!running) {
      render();
      return;
    }

    const loop = () => {
      timeRef.current += 0.016;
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
      style={{ imageRendering: "auto" }}
    />
  );
}

function heatmapColor(val: number): [number, number, number] {
  const t = (val + 1) / 2;
  if (t < 0.2) {
    const s = t / 0.2;
    return [
      Math.round(5 + s * 20),
      Math.round(5 + s * 5),
      Math.round(50 + s * 80),
    ];
  } else if (t < 0.4) {
    const s = (t - 0.2) / 0.2;
    return [
      Math.round(25 + s * 30),
      Math.round(10 + s * 80),
      Math.round(130 + s * 80),
    ];
  } else if (t < 0.5) {
    const s = (t - 0.4) / 0.1;
    return [
      Math.round(55 + s * 10),
      Math.round(90 + s * 120),
      Math.round(210 - s * 50),
    ];
  } else if (t < 0.6) {
    const s = (t - 0.5) / 0.1;
    return [
      Math.round(65 - s * 50),
      Math.round(210 + s * 30),
      Math.round(160 - s * 140),
    ];
  } else if (t < 0.8) {
    const s = (t - 0.6) / 0.2;
    return [
      Math.round(15 + s * 240),
      Math.round(240 - s * 200),
      Math.round(20 + s * 10),
    ];
  } else {
    const s = (t - 0.8) / 0.2;
    return [
      Math.round(255),
      Math.round(40 + s * 215),
      Math.round(30 + s * 225),
    ];
  }
}
