import { useEffect, useRef, useCallback } from "react";
import { buildAmplitudeGrid, createMask } from "@/lib/waveSimulation";
import type { SimConfig } from "@/lib/waveSimulation";
import { createSandParticles, updateSandParticles } from "@/lib/sandParticles";

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

const GRID = 150;
const PARTICLE_COUNT = 2500;

export function SandRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const particlesRef = useRef(createSandParticles(
    PARTICLE_COUNT,
    createMask(config.shape, GRID, config.size),
    GRID
  ));
  const maskRef = useRef(createMask(config.shape, GRID, config.size));

  useEffect(() => {
    const mask = createMask(config.shape, GRID, config.size);
    maskRef.current = mask;
    particlesRef.current = createSandParticles(PARTICLE_COUNT, mask, GRID);
  }, [config.shape, config.size]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mask = maskRef.current;
    const { grid } = buildAmplitudeGrid(config, GRID, timeRef.current);

    updateSandParticles(particlesRef.current, grid, mask, GRID, 0.15);

    const scale = canvas.width / GRID;

    ctx.fillStyle = "rgb(14, 16, 22)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!mask[y][x]) continue;
        ctx.fillStyle = "rgba(28, 32, 48, 0.8)";
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    for (const p of particlesRef.current) {
      if (!mask[Math.floor(p.y)]?.[Math.floor(p.x)]) continue;

      const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const brightness = p.settled ? 0.65 : Math.min(1, 0.65 + spd * 0.4);
      const alpha = p.settled ? 0.9 : 0.7;

      const r = Math.round(195 + brightness * 30);
      const g = Math.round(170 + brightness * 20);
      const b = Math.round(100 + brightness * 15);

      ctx.beginPath();
      ctx.arc(p.x * scale, p.y * scale, p.radius * scale * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.fill();
    }

    const sx = (config.speakerX / GRID) * canvas.width;
    const sy = (config.speakerY / GRID) * canvas.height;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 220, 50, 0.85)";
    ctx.fill();

    const pulse = Math.sin(timeRef.current * 8) * 0.5 + 0.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + pulse * 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 220, 50, ${0.5 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [config]);

  useEffect(() => {
    if (!running) {
      render();
      return;
    }

    const loop = () => {
      timeRef.current += 0.02;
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
