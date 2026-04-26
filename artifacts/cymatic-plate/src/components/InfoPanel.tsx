import type { SimConfig } from "@/lib/waveSimulation";

interface Props {
  config: SimConfig;
}

const MODE_INFO: Record<string, { title: string; description: string }> = {
  heatmap: {
    title: "Amplitude Heatmap",
    description:
      "Time-averaged RMS amplitude from a driven wave PDE on the clamped plate. Cool colors indicate nodal lines (stationary points), warm colors indicate antinodes (maximum displacement). The pattern converges to a stable steady state once the driven oscillation balances damping.",
  },
  sand: {
    title: "Chladni Sand Pattern",
    description:
      "Sand grains slide down the gradient of vibration amplitude until they settle on nodal lines — the same physics behind Ernst Chladni's 18th-century experiments. The pattern stabilizes once the wave field reaches steady state.",
  },
  water: {
    title: "Water Bowl Simulation",
    description:
      "Live wave displacement on the plate, rendered as a water surface with directional shading. Crests catch the light; troughs go dark. Standing wave structure becomes visible as the bright/dark bands stop traveling and lock into place.",
  },
  timelapse: {
    title: "Wave Propagation Time-lapse",
    description:
      "A periodic impulse is fired at the speaker and the resulting wave is rendered in slow motion so you can watch it propagate, hit the boundary, reflect, and interfere with itself. Time dilation controls how slow; the sub-renderer controls what you see.",
  },
};

export function InfoPanel({ config }: Props) {
  const info = MODE_INFO[config.mode];
  const wavelengthAir = 343 / config.frequency;
  const halfWavesAcross = (2 * config.sizeCm * config.frequency) / 34300;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{info.title}</h3>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{info.description}</p>
      </div>

      <div className="border-t border-border pt-3 grid grid-cols-2 gap-3">
        <Stat label="Frequency" value={`${config.frequency} Hz`} />
        <Stat label="Wavelength (air)" value={`${wavelengthAir.toFixed(2)} m`} />
        <Stat label="Plate" value={`${config.shape.charAt(0).toUpperCase() + config.shape.slice(1)}, ${config.sizeCm} cm`} />
        <Stat label="½-waves across" value={halfWavesAcross.toFixed(1)} />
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
