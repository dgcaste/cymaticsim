export type PlateShape = "circle" | "square" | "triangle" | "rectangle" | "hexagon";
export type SpeakerPosition = "center" | "edge-top" | "edge-bottom" | "edge-left" | "edge-right" | "corner";
export type VisualizationMode = "heatmap" | "sand" | "water" | "timelapse";
export type TimelapseRender = "heatmap" | "sand" | "water";

export interface SimConfig {
  shape: PlateShape;
  sizeCm: number;
  speakerX: number;
  speakerY: number;
  frequency: number;
  mode: VisualizationMode;
  timeDilation: number;
  timelapseRender: TimelapseRender;
  sandCount: number;
}

export const MIN_SAND = 200;
export const MAX_SAND = 4000;

export const MIN_CM = 10;
export const MAX_CM = 100;

export function cmToCells(sizeCm: number, gridSize: number): number {
  const minCells = gridSize * 0.18;
  const maxCells = gridSize * 0.92;
  const t = (sizeCm - MIN_CM) / (MAX_CM - MIN_CM);
  return minCells + Math.max(0, Math.min(1, t)) * (maxCells - minCells);
}

export function createMask(
  shape: PlateShape,
  gridSize: number,
  diameterCells: number,
): boolean[][] {
  const mask: boolean[][] = Array.from({ length: gridSize }, () =>
    new Array(gridSize).fill(false),
  );
  const cx = gridSize / 2;
  const cy = gridSize / 2;
  const r = diameterCells / 2;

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
      return Math.abs(nx) <= 1 && Math.abs(ny) <= 0.62;
    case "triangle":
      return (
        ny >= -0.85 &&
        nx * Math.sqrt(3) + ny <= 1.7 &&
        -nx * Math.sqrt(3) + ny <= 1.7
      );
    case "hexagon": {
      const q = Math.abs(nx);
      const p = Math.abs(ny);
      return (
        q <= 1 &&
        p <= Math.sqrt(3) / 2 &&
        q * 0.5 + p * (Math.sqrt(3) / 2) <= (Math.sqrt(3) / 2) * 1.15
      );
    }
    default:
      return nx * nx + ny * ny <= 1;
  }
}

export function getSpeakerPixelPos(
  position: SpeakerPosition,
  gridSize: number,
  diameterCells: number,
): [number, number] {
  const cx = gridSize / 2;
  const cy = gridSize / 2;
  const r = (diameterCells / 2) * 0.82;

  switch (position) {
    case "center":
      return [cx, cy];
    case "edge-top":
      return [cx, cy - r];
    case "edge-bottom":
      return [cx, cy + r];
    case "edge-left":
      return [cx - r, cy];
    case "edge-right":
      return [cx + r, cy];
    case "corner":
      return [cx + r * 0.7, cy - r * 0.7];
    default:
      return [cx, cy];
  }
}

export function nearestInsidePoint(
  mask: boolean[][],
  gridSize: number,
  x: number,
  y: number,
): [number, number] {
  const ix = Math.max(0, Math.min(gridSize - 1, Math.floor(x)));
  const iy = Math.max(0, Math.min(gridSize - 1, Math.floor(y)));
  if (mask[iy]?.[ix]) return [x, y];

  let best: [number, number] | null = null;
  let bestDist = Infinity;
  const cx = gridSize / 2;
  const cy = gridSize / 2;
  const dirX = cx - x;
  const dirY = cy - y;
  const dirLen = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
  for (let t = 0; t <= 1; t += 0.02) {
    const tx = x + (dirX / dirLen) * t * dirLen;
    const ty = y + (dirY / dirLen) * t * dirLen;
    const tix = Math.floor(tx);
    const tiy = Math.floor(ty);
    if (mask[tiy]?.[tix]) {
      const d = (tx - x) ** 2 + (ty - y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = [tx, ty];
      }
    }
  }
  return best ?? [cx, cy];
}
