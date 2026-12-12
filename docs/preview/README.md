# DIAKO AI — Preview gallery

These images are **design references for the intended visual direction**, not browser
screenshots. This repository's prototype renders live in the browser at
`http://localhost:5173` (`npm run dev`).

| File | What it shows |
| --- | --- |
| `emblem.png` | The JADE CORE emblem — hexagonal cage, icosahedral interior, single mint core. The in-app logo (`Sidebar.tsx`) is an SVG refinement of this mark, so it stays crisp and license-free. |
| `core-states.png` | The four emotional registers of the core: idle, thinking, speaking, warning (amber). |
| `command-center.png` | Intended Command Center composition: the core as the hero, HUD framing, dock below, telemetry cards. |

Palette discipline is absolute in all references: deep black, dark jade, emerald, pale
mint, and warm ember **only** for warning states. No blue, no purple.

The live implementation differs from these stills in one important way: the core,
rings, particles and bloom are generated in real time by `src/core/jadeCoreScene.ts`,
driven by the actual UI state.
