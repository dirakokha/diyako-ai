# DIAKO AI — Preview gallery

These images are **design references for the intended visual direction**, not browser
screenshots. This repository's prototype renders live in the browser at
`http://localhost:5173` (`npm run dev`).

| File | What it shows |
| --- | --- |
| `emblem.png` | The JADE CORE emblem — hexagonal cage, icosahedral interior, single mint core. The in-app logo (`Sidebar.tsx`) is an SVG refinement of this mark, so it stays crisp and license-free. |
| `core-states.png` | The four emotional registers of the core: idle, thinking, speaking, warning (amber). |
| `command-center.png` | Intended Command Center composition: the core as the hero, HUD framing, dock below, telemetry cards. |
| `state-palette.png` | The v0.2 six-state colour identities as a strip (idle → warning). Reference for `src/lib/stateColors.ts`. |

Palette discipline: deep black, dark jade, emerald and pale mint are the product. The
only sanctioned non-jade accents are the six **state identity** colours introduced in
v0.2 (`#40D6A0`, `#35D9E8`, `#A78BFA`, `#6CA8FF`, `#FFB85C`, `#FF6175`). They appear on
the core, its rings, particles, waveform and state readouts — never on navigation,
buttons or body text. Stills predating v0.2 (`core-states.png`) show four registers and
therefore read slightly differently from the live app.

The live implementation differs from these stills in one important way: the core,
rings, particles and bloom are generated in real time by `src/core/jadeCoreScene.ts`,
driven by the actual UI state.
