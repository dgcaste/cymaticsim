export const GRID = 180;

export interface CymaticEngine {
  width: number;
  height: number;
  current: Float32Array;
  previous: Float32Array;
  next: Float32Array;
  rms: Float32Array;
  mask: boolean[][];
  simTime: number;
  lastPulseTime: number;
  pulseCount: number;
  rmsSamples: number;
}

export function createEngine(
  width: number,
  height: number,
  mask: boolean[][],
): CymaticEngine {
  return {
    width,
    height,
    current: new Float32Array(width * height),
    previous: new Float32Array(width * height),
    next: new Float32Array(width * height),
    rms: new Float32Array(width * height),
    mask,
    simTime: 0,
    lastPulseTime: -1e9,
    pulseCount: 0,
    rmsSamples: 0,
  };
}

export function resetEngineState(eng: CymaticEngine, mask?: boolean[][]) {
  eng.current.fill(0);
  eng.previous.fill(0);
  eng.next.fill(0);
  eng.rms.fill(0);
  eng.simTime = 0;
  eng.lastPulseTime = -1e9;
  eng.pulseCount = 0;
  eng.rmsSamples = 0;
  if (mask) eng.mask = mask;
}

function stepPDE(eng: CymaticEngine, c2: number, damping: number) {
  const w = eng.width;
  const h = eng.height;
  const cur = eng.current;
  const prev = eng.previous;
  const next = eng.next;
  const mask = eng.mask;

  for (let y = 1; y < h - 1; y++) {
    const rowM = mask[y];
    const rowMN = mask[y - 1];
    const rowMS = mask[y + 1];
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      if (!rowM[x]) {
        next[i] = 0;
        continue;
      }
      const c = cur[i];
      const n = rowMN[x] ? cur[i - w] : 0;
      const s = rowMS[x] ? cur[i + w] : 0;
      const wL = rowM[x - 1] ? cur[i - 1] : 0;
      const e = rowM[x + 1] ? cur[i + 1] : 0;
      const lap = n + s + wL + e - 4 * c;
      next[i] = (2 * c - prev[i] + c2 * lap) * damping;
    }
  }

  const tmp = eng.previous;
  eng.previous = eng.current;
  eng.current = eng.next;
  eng.next = tmp;
}

function injectSoftSource(
  eng: CymaticEngine,
  sx: number,
  sy: number,
  value: number,
  radius: number,
) {
  const ix = Math.round(sx);
  const iy = Math.round(sy);
  const ceiled = Math.ceil(radius);
  const r2 = radius * radius * 0.5;
  for (let dy = -ceiled; dy <= ceiled; dy++) {
    for (let dx = -ceiled; dx <= ceiled; dx++) {
      const nx = ix + dx;
      const ny = iy + dy;
      if (nx < 1 || nx >= eng.width - 1 || ny < 1 || ny >= eng.height - 1) continue;
      if (!eng.mask[ny][nx]) continue;
      const d2 = dx * dx + dy * dy;
      const w = Math.exp(-d2 / r2);
      eng.current[ny * eng.width + nx] += value * w;
    }
  }
}

function injectImpulse(
  eng: CymaticEngine,
  sx: number,
  sy: number,
  amp: number,
  radius: number,
) {
  const ix = Math.round(sx);
  const iy = Math.round(sy);
  const ceiled = Math.ceil(radius * 1.5);
  const r2 = radius * radius;
  for (let dy = -ceiled; dy <= ceiled; dy++) {
    for (let dx = -ceiled; dx <= ceiled; dx++) {
      const nx = ix + dx;
      const ny = iy + dy;
      if (nx < 1 || nx >= eng.width - 1 || ny < 1 || ny >= eng.height - 1) continue;
      if (!eng.mask[ny][nx]) continue;
      const d2 = dx * dx + dy * dy;
      const w = Math.exp(-d2 / r2);
      eng.current[ny * eng.width + nx] += amp * w;
    }
  }
}

function updateRMS(eng: CymaticEngine, alpha: number) {
  const arr = eng.current;
  const rms = eng.rms;
  const n = arr.length;
  const oneMinusAlpha = 1 - alpha;
  for (let i = 0; i < n; i++) {
    const v = arr[i];
    rms[i] = Math.sqrt(oneMinusAlpha * rms[i] * rms[i] + alpha * v * v);
  }
}

export interface ContinuousParams {
  speakerX: number;
  speakerY: number;
  frequency: number;
  amplitude: number;
  speed: number;
  damping: number;
  dt: number;
  subSteps: number;
  rmsAlpha: number;
}

export function stepContinuous(eng: CymaticEngine, p: ContinuousParams) {
  const c2 = (p.speed * p.dt) ** 2;
  const omega = 2 * Math.PI * p.frequency * 6e-5;

  for (let s = 0; s < p.subSteps; s++) {
    const drive = p.amplitude * Math.sin(omega * eng.simTime);
    injectSoftSource(eng, p.speakerX, p.speakerY, drive, 2.0);
    stepPDE(eng, c2, p.damping);
    eng.simTime += p.dt;
  }

  updateRMS(eng, p.rmsAlpha);
  eng.rmsSamples++;
}

export interface PulsedParams {
  speed: number;
  damping: number;
  dt: number;
  subSteps: number;
}

export function stepPulsed(eng: CymaticEngine, p: PulsedParams) {
  const c2 = (p.speed * p.dt) ** 2;
  for (let s = 0; s < p.subSteps; s++) {
    stepPDE(eng, c2, p.damping);
    eng.simTime += p.dt;
  }
}

export function triggerPulse(
  eng: CymaticEngine,
  sx: number,
  sy: number,
  amplitude: number,
  radius: number,
) {
  injectImpulse(eng, sx, sy, amplitude, radius);
  eng.lastPulseTime = eng.simTime;
  eng.pulseCount++;
}

export function getMax(arr: Float32Array): number {
  let max = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > max) max = arr[i];
  }
  return max;
}

export function getAbsMax(arr: Float32Array): number {
  let max = 0;
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i] < 0 ? -arr[i] : arr[i];
    if (v > max) max = v;
  }
  return max;
}
