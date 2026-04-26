import { useState } from "react";
import type { PlateShape, SpeakerPosition, VisualizationMode, SimConfig } from "@/lib/waveSimulation";
import { getSpeakerPixelPos } from "@/lib/waveSimulation";

interface Props {
  config: SimConfig;
  running: boolean;
  onConfigChange: (c: Partial<SimConfig>) => void;
  onToggleRunning: () => void;
  onReset: () => void;
}

const SHAPES: { value: PlateShape; label: string }[] = [
  { value: "circle", label: "Circle" },
  { value: "square", label: "Square" },
  { value: "rectangle", label: "Rectangle" },
  { value: "triangle", label: "Triangle" },
  { value: "hexagon", label: "Hexagon" },
];

const SPEAKER_POSITIONS: { value: SpeakerPosition; label: string }[] = [
  { value: "center", label: "Center" },
  { value: "edge-top", label: "Edge (Top)" },
  { value: "edge-bottom", label: "Edge (Bottom)" },
  { value: "edge-left", label: "Edge (Left)" },
  { value: "edge-right", label: "Edge (Right)" },
  { value: "corner", label: "Corner" },
];

const MODES: { value: VisualizationMode; label: string; description: string }[] = [
  { value: "heatmap", label: "Amplitude", description: "Heatmap of wave amplitude" },
  { value: "sand", label: "Sand", description: "Sand grains migrating to nodes" },
  { value: "water", label: "Water", description: "Water surface simulation" },
  { value: "timelapse", label: "Time-lapse", description: "Wave propagation & reflections" },
];

const PRESET_FREQUENCIES = [
  { label: "50 Hz", value: 50 },
  { label: "110 Hz", value: 110 },
  { label: "220 Hz", value: 220 },
  { label: "440 Hz", value: 440 },
  { label: "880 Hz", value: 880 },
  { label: "1760 Hz", value: 1760 },
];

export function ControlPanel({ config, running, onConfigChange, onToggleRunning, onReset }: Props) {
  const [speakerPreset, setSpeakerPreset] = useState<SpeakerPosition>("center");

  const handleSpeakerPreset = (pos: SpeakerPosition) => {
    setSpeakerPreset(pos);
    const GRID = 160;
    const [sx, sy] = getSpeakerPixelPos(pos, GRID, config.shape, config.size);
    onConfigChange({ speakerX: sx, speakerY: sy });
  };

  return (
    <div className="flex flex-col gap-5 h-full overflow-y-auto pr-1">
      <div>
        <SectionLabel>Plate Shape</SectionLabel>
        <div className="grid grid-cols-5 gap-1.5">
          {SHAPES.map(s => (
            <button
              key={s.value}
              onClick={() => onConfigChange({ shape: s.value })}
              data-testid={`shape-${s.value}`}
              className={`py-2 rounded-md text-xs font-medium transition-all ${
                config.shape === s.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <SectionLabel>Plate Size <span className="text-muted-foreground font-normal">{config.size}%</span></SectionLabel>
        <input
          type="range"
          min={40}
          max={95}
          step={5}
          value={config.size}
          onChange={e => onConfigChange({ size: parseInt(e.target.value) })}
          className="w-full accent-primary"
          data-testid="slider-size"
        />
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>Small</span><span>Large</span>
        </div>
      </div>

      <div>
        <SectionLabel>Speaker Position</SectionLabel>
        <div className="grid grid-cols-2 gap-1.5 mb-2">
          {SPEAKER_POSITIONS.map(sp => (
            <button
              key={sp.value}
              onClick={() => handleSpeakerPreset(sp.value)}
              data-testid={`speaker-${sp.value}`}
              className={`py-2 rounded-md text-xs font-medium transition-all ${
                speakerPreset === sp.value
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Or click the plate to position speaker</p>
      </div>

      <div>
        <SectionLabel>Frequency <span className="text-muted-foreground font-normal">{config.frequency} Hz</span></SectionLabel>
        <input
          type="range"
          min={20}
          max={2000}
          step={10}
          value={config.frequency}
          onChange={e => onConfigChange({ frequency: parseInt(e.target.value) })}
          className="w-full accent-primary"
          data-testid="slider-frequency"
        />
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>20 Hz</span><span>2000 Hz</span>
        </div>
        <div className="grid grid-cols-3 gap-1 mt-2">
          {PRESET_FREQUENCIES.map(f => (
            <button
              key={f.value}
              onClick={() => onConfigChange({ frequency: f.value })}
              data-testid={`freq-${f.value}`}
              className={`py-1.5 rounded text-xs font-medium transition-all ${
                config.frequency === f.value
                  ? "bg-primary/20 text-primary border border-primary/40"
                  : "bg-secondary/50 text-secondary-foreground hover:bg-secondary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <SectionLabel>Visualization</SectionLabel>
        <div className="grid grid-cols-2 gap-1.5">
          {MODES.map(m => (
            <button
              key={m.value}
              onClick={() => onConfigChange({ mode: m.value })}
              data-testid={`mode-${m.value}`}
              className={`py-2.5 px-2 rounded-md text-left transition-all ${
                config.mode === m.value
                  ? "bg-primary/15 border border-primary/50 text-primary"
                  : "bg-secondary border border-transparent text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              <div className="text-xs font-semibold">{m.label}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{m.description}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 mt-auto pt-2 border-t border-border">
        <button
          onClick={onToggleRunning}
          data-testid="btn-play-pause"
          className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all ${
            running
              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          }`}
        >
          {running ? "Pause" : "Play"}
        </button>
        <button
          onClick={onReset}
          data-testid="btn-reset"
          className="px-4 py-2.5 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-all"
        >
          Reset
        </button>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
      {children}
    </p>
  );
}
