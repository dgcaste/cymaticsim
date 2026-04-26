# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Cymatic Plate Simulator (`artifacts/cymatic-plate`)
A fully client-side physics simulation app for exploring Chladni/cymatic patterns on vibrating plates.

**Features:**
- 5 plate shapes: circle, square, rectangle, triangle, hexagon
- Adjustable plate size (40–95%)
- Speaker position: presets (center, edges, corner) or click-to-place anywhere on the plate
- Frequency range: 20–2000 Hz with preset shortcuts
- 4 visualization modes:
  - **Amplitude Heatmap**: steady-state wave amplitude using Chladni standing wave formula
  - **Sand Simulation**: particle-based Chladni figure formation (2500 particles migrating to nodal lines)
  - **Water Bowl**: 2D finite-difference wave PDE simulation on the plate surface
  - **Time-lapse**: wave propagation + reflections from pulsed excitation in super slow motion

**Architecture:**
- `src/lib/waveSimulation.ts` — core Chladni amplitude formula, plate masks, speaker positioning
- `src/lib/wavePhysics.ts` — 2D finite-difference wave PDE grid (for water/timelapse modes)
- `src/lib/sandParticles.ts` — particle system moving along amplitude gradients
- `src/components/HeatmapRenderer.tsx` — canvas heatmap with color mapping
- `src/components/SandRenderer.tsx` — canvas particle renderer
- `src/components/WaterRenderer.tsx` — canvas water surface with reflections/highlights
- `src/components/TimelapseRenderer.tsx` — pulsed wave propagation with edge reflection highlighting
- `src/components/PlateCanvas.tsx` — mode dispatch + click-to-place speaker
- `src/components/ControlPanel.tsx` — all simulator controls
- `src/components/InfoPanel.tsx` — frequency/mode info display
- `src/pages/SimulatorPage.tsx` — main page, responsive layout

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
