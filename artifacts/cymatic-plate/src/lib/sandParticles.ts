export interface SandParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  settled: boolean;
  radius: number;
}

export function createSandParticles(
  count: number,
  mask: boolean[][],
  gridSize: number
): SandParticle[] {
  const particles: SandParticle[] = [];
  let attempts = 0;

  while (particles.length < count && attempts < count * 10) {
    attempts++;
    const x = Math.random() * gridSize;
    const y = Math.random() * gridSize;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (mask[iy]?.[ix]) {
      particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        settled: false,
        radius: 1.2 + Math.random() * 0.6,
      });
    }
  }

  return particles;
}

export function updateSandParticles(
  particles: SandParticle[],
  amplitudeGrid: Float32Array,
  mask: boolean[][],
  gridSize: number,
  strength: number
): void {
  for (const p of particles) {
    const ix = Math.floor(p.x);
    const iy = Math.floor(p.y);

    if (!mask[iy]?.[ix]) {
      p.settled = true;
      continue;
    }

    const amp = amplitudeGrid[iy * gridSize + ix] || 0;
    const absAmp = Math.abs(amp);

    if (absAmp < 0.05) {
      p.settled = true;
      p.vx *= 0.8;
      p.vy *= 0.8;
    } else {
      p.settled = false;

      const gx = getGradientX(amplitudeGrid, ix, iy, gridSize);
      const gy = getGradientY(amplitudeGrid, ix, iy, gridSize);

      const gradMag = Math.sqrt(gx * gx + gy * gy) + 0.001;
      const nx = -gy / gradMag;
      const ny = gx / gradMag;

      const jitter = 0.3;
      p.vx += (nx + (Math.random() - 0.5) * jitter) * strength * absAmp;
      p.vy += (ny + (Math.random() - 0.5) * jitter) * strength * absAmp;

      const maxSpeed = 1.5;
      const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (spd > maxSpeed) {
        p.vx = (p.vx / spd) * maxSpeed;
        p.vy = (p.vy / spd) * maxSpeed;
      }

      p.vx *= 0.92;
      p.vy *= 0.92;
    }

    const nx = p.x + p.vx;
    const ny = p.y + p.vy;
    const nix = Math.floor(nx);
    const niy = Math.floor(ny);

    if (mask[niy]?.[nix]) {
      p.x = nx;
      p.y = ny;
    } else {
      p.vx *= -0.3;
      p.vy *= -0.3;
    }
  }
}

function getGradientX(grid: Float32Array, x: number, y: number, size: number): number {
  const x0 = Math.max(0, x - 1);
  const x1 = Math.min(size - 1, x + 1);
  return (grid[y * size + x1] - grid[y * size + x0]) / 2;
}

function getGradientY(grid: Float32Array, x: number, y: number, size: number): number {
  const y0 = Math.max(0, y - 1);
  const y1 = Math.min(size - 1, y + 1);
  return (grid[y1 * size + x] - grid[y0 * size + x]) / 2;
}
