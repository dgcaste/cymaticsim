import type { SimConfig } from "@/lib/waveSimulation";

interface Props {
  config: SimConfig;
}

const MODE_INFO: Record<string, { title: string; description: string }> = {
  heatmap: {
    title: "Amplitude Heatmap",
    description: "Shows the steady-state amplitude of vibration across the plate. Cool colors (blue/purple) indicate nodal lines where the plate is stationary. Hot colors (yellow/white) show antinodes — areas of maximum displacement.",
  },
  sand: {
    title: "Chladni Sand Pattern",
    description: "Sand particles migrate away from antinodes (high vibration zones) and collect at nodal lines (low vibration). The resulting patterns are called Chladni figures, discovered by Ernst Chladni in the 18th century.",
  },
  water: {
    title: "Water Bowl Simulation",
    description: "The plate acts as a bowl filled with water. The speaker excites waves that propagate outward, reflect off the boundaries, and interfere to form standing wave patterns on the water surface.",
  },
  timelapse: {
    title: "Wave Propagation Time-lapse",
    description: "Watch a single pulse travel outward from the speaker in super slow motion. Observe how waves reflect off the plate's edges and interfere with incoming waves to gradually build standing patterns.",
  },
};

export function InfoPanel({ config }: Props) {
  const info = MODE_INFO[config.mode];
  const wavelength = 343 / config.frequency;
  const modeDescription = getChladniMode(config.frequency);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{info.title}</h3>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{info.description}</p>
      </div>

      <div className="border-t border-border pt-3 grid grid-cols-2 gap-3">
        <Stat label="Frequency" value={`${config.frequency} Hz`} />
        <Stat label="Wavelength (air)" value={`${wavelength.toFixed(1)} m`} />
        <Stat label="Plate shape" value={config.shape.charAt(0).toUpperCase() + config.shape.slice(1)} />
        <Stat label="Mode family" value={modeDescription} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function getChladniMode(freq: number): string {
  if (freq < 80) return "Fundamental (m=1)";
  if (freq < 200) return "Second (m=2)";
  if (freq < 400) return "Third (m=3)";
  if (freq < 700) return "Fourth (m=4)";
  if (freq < 1100) return "Fifth (m=5)";
  if (freq < 1600) return "Sixth (m=6)";
  return "High-order mode";
}
