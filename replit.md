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
A fully client-side physics simulation app for exploring Chladni/cymatic patterns on vibrating plates. Uses a real driven 2D wave PDE (not a synthetic formula) so patterns settle to a steady state and respect plate edges.

**Features:**
- 5 plate shapes: circle, square, rectangle, triangle, hexagon
- Plate size in real units: 10–100 cm slider
- Speaker position: presets (center, edges, corner) or click-to-place anywhere on the plate (clamped to nearest interior point)
- Frequency range: 20–2000 Hz with preset shortcuts
- 4 visualization modes:
  - **Amplitude Heatmap**: time-averaged RMS of a continuously-driven wave field (inferno colormap). Stable steady state.
  - **Sand Simulation**: particles descend the gradient of the RMS field and settle on nodal minima. Grains have a physical radius and cannot overlap (spatial-hash collision pass), so they spread along nodal lines instead of clumping into dots.
  - **Water Bowl**: live displacement of the driven field with directional shading, like light on a rippling surface.
  - **Time-lapse**: same continuous sinusoidal driving as the discrete modes, but stepped at a rate scaled by the time-dilation slider (1× to 1000× slower). RMS alpha is also scaled so the heatmap and sand sub-renderers slowly build up but converge to the same steady-state patterns as the discrete modes. Sub-renderer picker (heatmap/sand/water) chooses what to draw.

**Controls:**
- Sand grain count slider (200–4000), shown only when the active mode draws sand.

**Architecture:**
- `src/lib/cymaticEngine.ts` — driven wave PDE engine. 180×180 Float32Array buffers (prev/cur/next) with rotation, Dirichlet boundary (mask-aware 5-point Laplacian), soft sinusoidal source for continuous mode, Gaussian impulse for pulsed mode, RMS accumulator for steady-state. CFL-stable at speed=0.5 / dt=1.
- `src/lib/waveSimulation.ts` — `SimConfig` types, plate-shape masks, `cmToCells` size mapping (10–100 cm → 18–92% of grid), speaker presets, `nearestInsidePoint` for click-to-place clamping.
- `src/lib/sandParticles.ts` — particle system moving down the field gradient (toward minima) with damping and a settle threshold; particles stay put once on a node.
- `src/components/HeatmapRenderer.tsx` — RMS field, inferno colormap.
- `src/components/SandRenderer.tsx` — sand particles over RMS gradient.
- `src/components/WaterRenderer.tsx` — live displacement with directional shading.
- `src/components/TimelapseRenderer.tsx` — pulse triggered on a real-time clock (decoupled from sim-time so dilation only changes propagation speed, not pulse rate). Sub-renderer dispatches to a heatmap/water/sand drawing pass.
- `src/components/PlateCanvas.tsx` — mode dispatch + click-to-place speaker.
- `src/components/ControlPanel.tsx` — all controls including cm slider, log-scale time-dilation slider with presets, and the time-lapse sub-renderer picker (only shown in time-lapse mode).
- `src/components/InfoPanel.tsx` — mode-specific stats (frequency, wavelength, plate size, half-waves across).
- `src/pages/SimulatorPage.tsx` — main page, responsive layout.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
