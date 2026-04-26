import { useState, useCallback, useEffect, useMemo } from "react";
import type { SimConfig, PlateShape, VisualizationMode } from "@/lib/waveSimulation";
import {
  getSpeakerPixelPos,
  cmToCells,
  createMask,
  nearestInsidePoint,
} from "@/lib/waveSimulation";
import { GRID } from "@/lib/cymaticEngine";
import { PlateCanvas } from "@/components/PlateCanvas";
import { ControlPanel } from "@/components/ControlPanel";
import { InfoPanel } from "@/components/InfoPanel";

const defaultConfig = (): SimConfig => {
  const [sx, sy] = getSpeakerPixelPos("center", GRID, cmToCells(40, GRID));
  return {
    shape: "circle" as PlateShape,
    sizeCm: 40,
    speakerX: sx,
    speakerY: sy,
    frequency: 440,
    mode: "heatmap" as VisualizationMode,
    timeDilation: 0.1,
    timelapseRender: "heatmap",
    sandCount: 1500,
  };
};

export default function SimulatorPage() {
  const [config, setConfig] = useState<SimConfig>(defaultConfig);
  const [running, setRunning] = useState(true);
  const [canvasSize, setCanvasSize] = useState(500);

  useEffect(() => {
    const updateSize = () => {
      const w = window.innerWidth;
      if (w < 768) {
        setCanvasSize(Math.min(w - 32, 400));
      } else if (w < 1200) {
        setCanvasSize(460);
      } else {
        setCanvasSize(540);
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const mask = useMemo(
    () => createMask(config.shape, GRID, cmToCells(config.sizeCm, GRID)),
    [config.shape, config.sizeCm],
  );

  const handleConfigChange = useCallback((partial: Partial<SimConfig>) => {
    setConfig(prev => {
      const next = { ...prev, ...partial };
      if (partial.shape !== undefined || partial.sizeCm !== undefined) {
        const newMask = createMask(
          next.shape,
          GRID,
          cmToCells(next.sizeCm, GRID),
        );
        const [sx, sy] = nearestInsidePoint(newMask, GRID, next.speakerX, next.speakerY);
        next.speakerX = sx;
        next.speakerY = sy;
      }
      return next;
    });
  }, []);

  const handleSpeakerClick = useCallback(
    (x: number, y: number) => {
      const [sx, sy] = nearestInsidePoint(mask, GRID, x, y);
      setConfig(prev => ({ ...prev, speakerX: sx, speakerY: sy }));
    },
    [mask],
  );

  const handleReset = useCallback(() => {
    setConfig(defaultConfig());
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            Cymatic Plate Simulator
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time wave PDE on a clamped plate · Chladni patterns settle into steady state
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${running ? "bg-emerald-400 animate-pulse" : "bg-muted-foreground"}`} />
          <span className="text-xs text-muted-foreground">{running ? "Running" : "Paused"}</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row gap-0">
        <aside className="w-full lg:w-80 xl:w-96 border-b lg:border-b-0 lg:border-r border-border p-5 flex flex-col">
          <ControlPanel
            config={config}
            running={running}
            onConfigChange={handleConfigChange}
            onToggleRunning={() => setRunning(r => !r)}
            onReset={handleReset}
          />
        </aside>

        <div className="flex-1 flex flex-col items-center justify-start p-6 gap-6 overflow-auto">
          <div
            className="rounded-xl border border-border bg-card overflow-hidden shadow-lg relative"
            style={{ width: canvasSize, height: canvasSize, minWidth: canvasSize, minHeight: canvasSize }}
          >
            <PlateCanvas
              config={config}
              running={running}
              canvasSize={canvasSize}
              onSpeakerClick={handleSpeakerClick}
            />
          </div>

          <div className="w-full" style={{ maxWidth: canvasSize }}>
            <InfoPanel config={config} />
          </div>

          <FrequencyGuide currentFreq={config.frequency} onSelect={f => handleConfigChange({ frequency: f })} />
        </div>
      </main>
    </div>
  );
}

const NOTABLE_FREQUENCIES = [
  { freq: 50, label: "Rumble", note: "Deep resonance, large nodal regions" },
  { freq: 110, label: "Low A", note: "Simple low-mode pattern" },
  { freq: 220, label: "A3", note: "Moderate complexity" },
  { freq: 432, label: "432 Hz", note: "Classic Chladni demo frequency" },
  { freq: 440, label: "A4 Concert", note: "Standard tuning" },
  { freq: 528, label: "528 Hz", note: "Solfeggio frequency" },
  { freq: 880, label: "A5", note: "High harmonic, fine nodal lines" },
  { freq: 1200, label: "1.2 kHz", note: "Complex interference" },
  { freq: 1760, label: "A6", note: "Very fine Chladni figures" },
];

function FrequencyGuide({
  currentFreq,
  onSelect,
}: {
  currentFreq: number;
  onSelect: (f: number) => void;
}) {
  return (
    <div className="w-full rounded-xl border border-border bg-card p-4" style={{ maxWidth: 540 }}>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
        Notable Frequencies
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {NOTABLE_FREQUENCIES.map(nf => (
          <button
            key={nf.freq}
            onClick={() => onSelect(nf.freq)}
            data-testid={`notable-freq-${nf.freq}`}
            className={`text-left px-3 py-2 rounded-lg text-xs transition-all border ${
              currentFreq === nf.freq
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-transparent bg-secondary/30 text-secondary-foreground hover:bg-secondary/60"
            }`}
          >
            <span className="font-semibold">{nf.label}</span>
            <span className="text-muted-foreground ml-1.5">{nf.freq} Hz</span>
            <div className="text-[10px] text-muted-foreground mt-0.5">{nf.note}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
