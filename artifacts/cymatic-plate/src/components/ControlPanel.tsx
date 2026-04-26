import type {
  PlateShape,
  SpeakerPosition,
  VisualizationMode,
  SimConfig,
  TimelapseRender,
} from "@/lib/waveSimulation";
import {
  getSpeakerPixelPos,
  cmToCells,
  MIN_CM,
  MAX_CM,
  MIN_SAND,
  MAX_SAND,
} from "@/lib/waveSimulation";
import { GRID } from "@/lib/cymaticEngine";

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
  { value: "heatmap", label: "Amplitude", description: "Steady-state RMS heatmap" },
  { value: "sand", label: "Sand", description: "Grains settle on nodal lines" },
  { value: "water", label: "Water", description: "Live wave displacement" },
  { value: "timelapse", label: "Time-lapse", description: "Slow pulse + reflections" },
];

const TIMELAPSE_SUBMODES: { value: TimelapseRender; label: string }[] = [
  { value: "heatmap", label: "Heatmap" },
  { value: "sand", label: "Sand" },
  { value: "water", label: "Water" },
];

const PRESET_FREQUENCIES = [
  { label: "50 Hz", value: 50 },
  { label: "110 Hz", value: 110 },
  { label: "220 Hz", value: 220 },
  { label: "440 Hz", value: 440 },
  { label: "880 Hz", value: 880 },
  { label: "1760 Hz", value: 1760 },
];

const DILATION_PRESETS = [
  { label: "1×", value: 1 },
  { label: "10×", value: 0.1 },
  { label: "50×", value: 0.02 },
  { label: "200×", value: 0.005 },
  { label: "1000×", value: 0.001 },
];

function activeSpeakerPreset(config: SimConfig): SpeakerPosition | null {
  const cells = cmToCells(config.sizeCm, GRID);
  for (const sp of SPEAKER_POSITIONS) {
    const [tx, ty] = getSpeakerPixelPos(sp.value, GRID, cells);
    if (Math.abs(tx - config.speakerX) < 1.5 && Math.abs(ty - config.speakerY) < 1.5) {
      return sp.value;
    }
  }
  return null;
}

export function ControlPanel({ config, running, onConfigChange, onToggleRunning, onReset }: Props) {
  const activePreset = activeSpeakerPreset(config);

  const handleSpeakerPreset = (pos: SpeakerPosition) => {
    const cells = cmToCells(config.sizeCm, GRID);
    const [sx, sy] = getSpeakerPixelPos(pos, GRID, cells);
    onConfigChange({ speakerX: sx, speakerY: sy });
  };

  const dilationToSlider = (d: number) => Math.log10(d);
  const sliderToDilation = (v: number) => Math.pow(10, v);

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
        <SectionLabel>
          Plate Size <span className="text-muted-foreground font-normal">{config.sizeCm} cm</span>
        </SectionLabel>
        <input
          type="range"
          min={MIN_CM}
          max={MAX_CM}
          step={1}
          value={config.sizeCm}
          onChange={e => onConfigChange({ sizeCm: parseInt(e.target.value) })}
          className="w-full accent-primary"
          data-testid="slider-size"
        />
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>{MIN_CM} cm</span>
          <span>{MAX_CM} cm</span>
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
                activePreset === sp.value
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {activePreset === null ? "Custom — click anywhere on the plate to reposition" : "Or click the plate to reposition"}
        </p>
      </div>

      <div>
        <SectionLabel>
          Frequency <span className="text-muted-foreground font-normal">{config.frequency} Hz</span>
        </SectionLabel>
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
          <span>20 Hz</span>
          <span>2000 Hz</span>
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

      {(config.mode === "sand" ||
        (config.mode === "timelapse" && config.timelapseRender === "sand")) && (
        <div>
          <SectionLabel>
            Sand Grains{" "}
            <span className="text-muted-foreground font-normal">{config.sandCount}</span>
          </SectionLabel>
          <input
            type="range"
            min={MIN_SAND}
            max={MAX_SAND}
            step={50}
            value={config.sandCount}
            onChange={e => onConfigChange({ sandCount: parseInt(e.target.value) })}
            className="w-full accent-primary"
            data-testid="slider-sand-count"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>{MIN_SAND} (sparse)</span>
            <span>{MAX_SAND} (dense)</span>
          </div>
        </div>
      )}

      {config.mode === "timelapse" && (
        <div className="border border-border rounded-lg p-3 space-y-3 bg-secondary/20">
          <div>
            <SectionLabel>
              Time Dilation{" "}
              <span className="text-muted-foreground font-normal">
                {config.timeDilation >= 1 ? "1×" : `${(1 / config.timeDilation).toFixed(0)}× slower`}
              </span>
            </SectionLabel>
            <input
              type="range"
              min={-3}
              max={0}
              step={0.05}
              value={dilationToSlider(config.timeDilation)}
              onChange={e =>
                onConfigChange({ timeDilation: sliderToDilation(parseFloat(e.target.value)) })
              }
              className="w-full accent-primary"
              data-testid="slider-dilation"
            />
            <div className="grid grid-cols-5 gap-1 mt-2">
              {DILATION_PRESETS.map(d => (
                <button
                  key={d.value}
                  onClick={() => onConfigChange({ timeDilation: d.value })}
                  data-testid={`dilation-${d.value}`}
                  className={`py-1 rounded text-[10px] font-medium transition-all ${
                    Math.abs(config.timeDilation - d.value) < 1e-6
                      ? "bg-primary/20 text-primary border border-primary/40"
                      : "bg-secondary/50 text-secondary-foreground hover:bg-secondary"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <SectionLabel>Render As</SectionLabel>
            <div className="grid grid-cols-3 gap-1.5">
              {TIMELAPSE_SUBMODES.map(sm => (
                <button
                  key={sm.value}
                  onClick={() => onConfigChange({ timelapseRender: sm.value })}
                  data-testid={`timelapse-${sm.value}`}
                  className={`py-1.5 rounded text-xs font-medium transition-all ${
                    config.timelapseRender === sm.value
                      ? "bg-primary/20 text-primary border border-primary/40"
                      : "bg-secondary/50 text-secondary-foreground hover:bg-secondary"
                  }`}
                >
                  {sm.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
