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

  while (particles.length < count && attempts < count * 30) {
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
        radius: 0.6 + Math.random() * 0.4,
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

  resolveCollisions(particles, mask, 2);
}

function resolveCollisions(
  particles: SandParticle[],
  mask: boolean[][],
  passes: number,
): void {
  if (particles.length === 0) return;
  let maxR = 0;
  for (const p of particles) if (p.radius > maxR) maxR = p.radius;
  const cellSize = maxR * 2;
  const keyMul = 100003;

  for (let pass = 0; pass < passes; pass++) {
    const grid = new Map<number, number[]>();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const gx = Math.floor(p.x / cellSize);
      const gy = Math.floor(p.y / cellSize);
      const k = gx * keyMul + gy;
      let cell = grid.get(k);
      if (!cell) {
        cell = [];
        grid.set(k, cell);
      }
      cell.push(i);
    }

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      const gx = Math.floor(a.x / cellSize);
      const gy = Math.floor(a.y / cellSize);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cell = grid.get((gx + dx) * keyMul + (gy + dy));
          if (!cell) continue;
          for (const j of cell) {
            if (j <= i) continue;
            const b = particles[j];
            const ddx = b.x - a.x;
            const ddy = b.y - a.y;
            const minDist = a.radius + b.radius;
            const d2 = ddx * ddx + ddy * ddy;
            if (d2 >= minDist * minDist) continue;
            let dist = Math.sqrt(d2);
            let nx: number, ny: number;
            if (dist < 1e-4) {
              const ang = Math.random() * Math.PI * 2;
              nx = Math.cos(ang);
              ny = Math.sin(ang);
              dist = 0.001;
            } else {
              nx = ddx / dist;
              ny = ddy / dist;
            }
            const overlap = minDist - dist;
            const push = overlap * 0.5;
            const ax = a.x - nx * push;
            const ay = a.y - ny * push;
            const bx = b.x + nx * push;
            const by = b.y + ny * push;
            if (mask[Math.floor(ay)]?.[Math.floor(ax)]) {
              a.x = ax;
              a.y = ay;
            }
            if (mask[Math.floor(by)]?.[Math.floor(bx)]) {
              b.x = bx;
              b.y = by;
            }
          }
        }
      }
    }
  }
}
