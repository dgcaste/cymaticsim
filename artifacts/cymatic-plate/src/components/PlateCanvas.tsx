import { HeatmapRenderer } from "./HeatmapRenderer";
import { SandRenderer } from "./SandRenderer";
import { WaterRenderer } from "./WaterRenderer";
import { TimelapseRenderer } from "./TimelapseRenderer";
import type { SimConfig, VisualizationMode } from "@/lib/waveSimulation";
import { GRID } from "@/lib/cymaticEngine";

interface Props {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
  onSpeakerClick: (x: number, y: number) => void;
}

export function PlateCanvas({ config, running, canvasSize, onSpeakerClick }: Props) {
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    onSpeakerClick(relX * GRID, relY * GRID);
  };

  return (
    <div
      className="relative cursor-crosshair"
      style={{ width: canvasSize, height: canvasSize }}
      onClick={handleClick}
      data-testid="plate-canvas"
    >
      <ModeRenderer config={config} running={running} canvasSize={canvasSize} mode={config.mode} />
      <div className="absolute bottom-2 right-2 text-xs text-white/40 pointer-events-none select-none">
        click to move speaker
      </div>
    </div>
  );
}

function ModeRenderer({
  config,
  running,
  canvasSize,
  mode,
}: {
  config: SimConfig;
  running: boolean;
  canvasSize: number;
  mode: VisualizationMode;
}) {
  switch (mode) {
    case "heatmap":
      return <HeatmapRenderer config={config} running={running} canvasSize={canvasSize} />;
    case "sand":
      return <SandRenderer config={config} running={running} canvasSize={canvasSize} />;
    case "water":
      return <WaterRenderer config={config} running={running} canvasSize={canvasSize} />;
    case "timelapse":
      return <TimelapseRenderer config={config} running={running} canvasSize={canvasSize} />;
  }
}
