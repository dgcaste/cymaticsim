import { useEffect, useRef, useCallback } from "react";
import { createMask, cmToCells } from "@/lib/waveSimulation";
import {
  GRID,
  createEngine,
  resetEngineState,
  stepContinuous,
  getMax,
} from "@/lib/cymaticEngine";
import {
  createSandParticles,
  updateSand,
  type SandParticle,
} from "@/lib/sandParticles";
import type { SimConfig } from "@/lib/waveSimulation";

const PARTICLE_COUNT = 2200;

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
}

export function SandRenderer({ config, running, canvasSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const engineRef = useRef(
    createEngine(GRID, GRID, createMask("circle", GRID, cmToCells(80, GRID))),
  );
  const particlesRef = useRef<SandParticle[]>([]);

  useEffect(() => {
    const cells = cmToCells(config.sizeCm, GRID);
    const mask = createMask(config.shape, GRID, cells);
    engineRef.current = createEngine(GRID, GRID, mask);
    particlesRef.current = createSandParticles(PARTICLE_COUNT, mask, GRID);
  }, [config.shape, config.sizeCm]);

  useEffect(() => {
    resetEngineState(engineRef.current);
    particlesRef.current = createSandParticles(
      PARTICLE_COUNT,
      engineRef.current.mask,
      GRID,
    );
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

    ctx.fillStyle = "#0a0e16";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#13182a";
    ctx.beginPath();
    const cellSize = canvas.width / GRID;
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (eng.mask[y][x]) {
          ctx.rect(x * cellSize, y * cellSize, cellSize + 0.5, cellSize + 0.5);
        }
      }
    }
    ctx.fill();

    const scale = canvas.width / GRID;
    for (const p of particlesRef.current) {
      const px = p.x * scale;
      const py = p.y * scale;
      ctx.beginPath();
      ctx.arc(px, py, p.radius * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = p.settled ? "#f5e6c0" : "rgba(245,230,192,0.6)";
      ctx.fill();
    }

    drawSpeaker(ctx, config.speakerX, config.speakerY, canvas.width, canvas.height);

    if (eng.rmsSamples < 50) {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "11px Inter, sans-serif";
      ctx.fillText("Sand settling…", 10, 18);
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
      data-testid="canvas-sand"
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
