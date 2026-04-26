export interface WaveGrid {
  current: Float32Array;
  previous: Float32Array;
  width: number;
  height: number;
}

export function createWaveGrid(width: number, height: number): WaveGrid {
  return {
    current: new Float32Array(width * height),
    previous: new Float32Array(width * height),
    width,
    height,
  };
}

export function stepWaveGrid(
  grid: WaveGrid,
  mask: boolean[][],
  damping: number = 0.998,
  speed: number = 0.5
): void {
  const { current, previous, width, height } = grid;
  const next = new Float32Array(width * height);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (!mask[y] || !mask[y][x]) {
        next[y * width + x] = 0;
        continue;
      }

      const c = current[y * width + x];
      const n = mask[y - 1]?.[x] ? current[(y - 1) * width + x] : c;
      const s = mask[y + 1]?.[x] ? current[(y + 1) * width + x] : c;
      const w = mask[y]?.[x - 1] ? current[y * width + (x - 1)] : c;
      const e = mask[y]?.[x + 1] ? current[y * width + (x + 1)] : c;

      const laplacian = n + s + w + e - 4 * c;
      const prev = previous[y * width + x];

      next[y * width + x] = (2 * c - prev + speed * speed * laplacian) * damping;
    }
  }

  grid.previous.set(grid.current);
  grid.current.set(next);
}

export function exciteWaveGrid(
  grid: WaveGrid,
  sx: number,
  sy: number,
  amplitude: number,
  radius: number = 3
): void {
  const { current, width, height } = grid;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = Math.round(sx) + dx;
      const ny = Math.round(sy) + dy;
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= radius) {
          current[ny * width + nx] += amplitude * Math.exp(-dist * dist / (radius * 0.5));
        }
      }
    }
  }
}
