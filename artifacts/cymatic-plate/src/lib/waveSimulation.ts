export type PlateShape = "circle" | "square" | "triangle" | "rectangle" | "hexagon";
export type SpeakerPosition = "center" | "edge-top" | "edge-bottom" | "edge-left" | "edge-right" | "corner";
export type VisualizationMode = "heatmap" | "sand" | "water" | "timelapse";

export interface SimConfig {
  shape: PlateShape;
  size: number;
  speakerX: number;
  speakerY: number;
  frequency: number;
  mode: VisualizationMode;
}

export function createMask(
  shape: PlateShape,
  gridSize: number,
  size: number
): boolean[][] {
  const mask: boolean[][] = Array.from({ length: gridSize }, () =>
    new Array(gridSize).fill(false)
  );
  const cx = gridSize / 2;
  const cy = gridSize / 2;
  const r = (size / 2) * (gridSize / 100);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      mask[y][x] = isInsidePlate(shape, nx, ny);
    }
  }
  return mask;
}

function isInsidePlate(shape: PlateShape, nx: number, ny: number): boolean {
  switch (shape) {
    case "circle":
      return nx * nx + ny * ny <= 1;
    case "square":
      return Math.abs(nx) <= 1 && Math.abs(ny) <= 1;
    case "rectangle":
      return Math.abs(nx) <= 1 && Math.abs(ny) <= 0.6;
    case "triangle": {
      return (
        ny >= -0.85 &&
        nx * Math.sqrt(3) + ny <= 1.7 &&
        -nx * Math.sqrt(3) + ny <= 1.7
      );
    }
    case "hexagon": {
      const q = Math.abs(nx);
      const p = Math.abs(ny);
      return q <= 1 && p <= Math.sqrt(3) / 2 && q * 0.5 + p * (Math.sqrt(3) / 2) <= Math.sqrt(3) / 2 * 1.15;
    }
    default:
      return nx * nx + ny * ny <= 1;
  }
}

export function computeChladniAmplitude(
  x: number,
  y: number,
  cx: number,
  cy: number,
  sx: number,
  sy: number,
  frequency: number,
  time: number,
  gridSize: number
): number {
  const dx = (x - cx) / (gridSize / 2);
  const dy = (y - cy) / (gridSize / 2);

  const sdx = sx / gridSize - 0.5;
  const sdy = sy / gridSize - 0.5;

  const normX = dx - sdx * 0.3;
  const normY = dy - sdy * 0.3;

  const k = Math.sqrt(frequency) * 0.28;

  const m = Math.round(k * 0.9);
  const n = Math.round(k * 1.1);
  const m2 = Math.round(k * 1.3);
  const n2 = Math.round(k * 0.7);

  const wave1 = Math.cos(m * Math.PI * normX) * Math.cos(n * Math.PI * normY);
  const wave2 = Math.cos(m2 * Math.PI * normX) * Math.cos(n2 * Math.PI * normY);

  const speakerOffset = (sdx * dx + sdy * dy) * 0.8;
  const phaseShift = speakerOffset * Math.PI;

  const radial = Math.sin(k * Math.PI * Math.sqrt(dx * dx + dy * dy) + phaseShift - time);

  const combined = (wave1 + wave2) * 0.5 + radial * 0.35 * Math.cos(time * 0.3);

  return Math.max(-1, Math.min(1, combined * 1.2));
}

export function getSpeakerPixelPos(
  position: SpeakerPosition,
  gridSize: number,
  shape: PlateShape,
  size: number,
  customX?: number,
  customY?: number
): [number, number] {
  if (customX !== undefined && customY !== undefined) {
    return [customX, customY];
  }

  const cx = gridSize / 2;
  const cy = gridSize / 2;
  const r = (size / 2) * (gridSize / 100) * 0.75;

  switch (position) {
    case "center": return [cx, cy];
    case "edge-top": return [cx, cy - r];
    case "edge-bottom": return [cx, cy + r];
    case "edge-left": return [cx - r, cy];
    case "edge-right": return [cx + r, cy];
    case "corner": return [cx + r * 0.7, cy - r * 0.7];
    default: return [cx, cy];
  }
}

export function buildAmplitudeGrid(
  config: SimConfig,
  gridSize: number,
  time: number
): { grid: Float32Array; mask: boolean[][] } {
  const { shape, size, speakerX, speakerY, frequency } = config;
  const mask = createMask(shape, gridSize, size);
  const grid = new Float32Array(gridSize * gridSize);
  const cx = gridSize / 2;
  const cy = gridSize / 2;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!mask[y][x]) continue;
      const amp = computeChladniAmplitude(x, y, cx, cy, speakerX, speakerY, frequency, time, gridSize);
      grid[y * gridSize + x] = amp;
    }
  }

  return { grid, mask };
}
