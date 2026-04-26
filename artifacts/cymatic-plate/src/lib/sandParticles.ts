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
  gridSize: number,
): SandParticle[] {
  const particles: SandParticle[] = [];
  let attempts = 0;

  while (particles.length < count && attempts < count * 20) {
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
        radius: 1.0 + Math.random() * 0.6,
      });
    }
  }

  return particles;
}

export interface SandUpdateOptions {
  field: Float32Array;
  mask: boolean[][];
  gridSize: number;
  fieldMax: number;
  strength: number;
  jitter: number;
  damping: number;
  settleThreshold: number;
}

export function updateSand(
  particles: SandParticle[],
  opts: SandUpdateOptions,
): void {
  const {
    field,
    mask,
    gridSize,
    fieldMax,
    strength,
    jitter,
    damping,
    settleThreshold,
  } = opts;
  const inv = fieldMax > 1e-6 ? 1 / fieldMax : 1;

  for (const p of particles) {
    const ix = Math.floor(p.x);
    const iy = Math.floor(p.y);

    if (!mask[iy]?.[ix]) {
      p.vx = 0;
      p.vy = 0;
      p.settled = true;
      continue;
    }

    const norm = field[iy * gridSize + ix] * inv;

    if (norm < settleThreshold) {
      p.vx *= 0.5;
      p.vy *= 0.5;
      p.settled = true;
    } else {
      p.settled = false;
      const x0 = Math.max(0, ix - 1);
      const x1 = Math.min(gridSize - 1, ix + 1);
      const y0 = Math.max(0, iy - 1);
      const y1 = Math.min(gridSize - 1, iy + 1);
      const gx = (field[iy * gridSize + x1] - field[iy * gridSize + x0]) * 0.5 * inv;
      const gy = (field[y1 * gridSize + ix] - field[y0 * gridSize + ix]) * 0.5 * inv;

      p.vx -= gx * strength;
      p.vy -= gy * strength;

      const j = jitter * norm;
      p.vx += (Math.random() - 0.5) * j;
      p.vy += (Math.random() - 0.5) * j;

      p.vx *= damping;
      p.vy *= damping;
    }

    const nx = p.x + p.vx;
    const ny = p.y + p.vy;
    const nix = Math.floor(nx);
    const niy = Math.floor(ny);
    if (mask[niy]?.[nix]) {
      p.x = nx;
      p.y = ny;
    } else {
      p.vx = -p.vx * 0.3;
      p.vy = -p.vy * 0.3;
    }
  }
}
