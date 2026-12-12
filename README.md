# DIAKO AI — JADE CORE

> A cinematic personal AI command center. **Visual prototype / Phase 0.**

DIAKO is a long-term personal assistant project, intended to ship as a Windows desktop
application (Tauri 2). This repository currently contains the **visual and interaction
prototype**: the full interface, the animated 3D core, and a simulation layer that makes
every surface explorable without any real AI, microphone, or OS automation.

**Nothing in this build talks to a real model, microphone, or operating system.** Every
number marked `demo` / `نمایشی` is generated locally and labelled as such in the UI.

---

## Two builds, one codebase

| Mode | Command | What you get |
| --- | --- | --- |
| **Web** (unchanged) | `npm run dev` | The v0.2 cinematic prototype in a browser |
| **Windows desktop** | `npm run desktop:dev` / `npm run desktop:build` | The same experience in a native Tauri 2 window, plus tray, floating orb and optional startup |

> **v0.3 status:** the Tauri 2 shell is implemented and statically verified, but **no
> Windows installer has been built** — this development environment has no Rust
> toolchain. See [`docs/DESKTOP.md`](docs/DESKTOP.md) for the full status, the Windows
> prerequisites and exact build commands.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-check + production bundle into dist/
npm run preview    # serve the production bundle
```

Requirements: Node.js 20+ (developed on Node 22). No API keys, no paid services, no
local models.

```bash
npm run desktop:dev     # native Tauri window with HMR (needs Rust + WebView2)
npm run desktop:build   # NSIS installer (Windows only)
npm run desktop:check   # static Rust↔TS contract checks, no Rust required
```

---

## Visual references

`docs/preview/` holds design-reference stills for the identity and the four core
registers — see `docs/preview/README.md`. The running app *is* the specification; the
stills communicate the intended direction to collaborators.

---

## What is implemented

### Design identity — JADE CORE
- Deep black background, dark-jade glass surfaces, emerald highlights and bright-jade
  energy effects. **No blue or purple accents** anywhere in the palette.
- Custom design tokens (`src/index.css` → `@theme`): `void`, `jade-950…100`, `ember`
  (warning only), `alarm` (critical only).
- Glass panels with HUD corner brackets, hairline dividers, micro-labels, tabular
  numerals and atmospheric lighting.
- Persian typography via **Vazirmatn** (variable) and a technical display face
  (**Orbitron**) for HUD labels, numerals and the Latin wordmark.

### The core (the centrepiece)
`src/core/jadeCoreScene.ts` — a hand-built Three.js scene:
- Procedural icosahedral **energy shell** with GLSL simplex-noise displacement, fresnel
  rim, flowing vein and banding patterns.
- Three orbital **energy rings** (with soft volumetric twins), instanced HUD tick ring,
  rotating arc segments, and volumetric pulse rings.
- **Waveform halo**: 72 instanced bars around the core that react to the active state.
- **1 500 GPU particles** (reduced on low quality) with additive glow, plus a dense dust
  torus orbiting the shell.
- Three orbiting satellites, horizon glow plane, gradient dome with dithered black
  gradients (no banding), pointer parallax, breathing camera.
- Post-processing: **UnrealBloom** + ACES tone mapping.
- Six damped visual states with their own colour identity — `IDLE #40D6A0`,
  `LISTENING #35D9E8`, `THINKING #A78BFA`, `SPEAKING #6CA8FF`, `EXECUTING #FFB85C`,
  `WARNING #FF6175` — applied to the core shells, rings, particles, waveform, dome haze
  and HUD readouts only. Jade stays the brand: the shell is never repainted. Each state
  also carries a glyph and a `/0N` index, so status is never colour alone.
- Per-state lighting: low-intensity rim/key lights and tinted ambient haze; bloom is
  damped (0.60–0.88 × 0.92) and exposure settles at `1.08 + energy × 0.1`, so nothing
  blows out to white.
- **WebGL2 detection** before init (context is intentionally released after probing),
  plus a **pure SVG/CSS fallback** with the same states if WebGL2 is missing or the
  context is lost.
- **Original synthesised sound** (`src/lib/sound.ts`, WebAudio): startup, listening,
  thinking, speaking, success and warning cues built from oscillators and band-passed
  noise, soft-limited and rate-spaced. No samples, no downloaded assets. The context is
  created only from a user gesture, so nothing autoplays. Global toggle + volume slider
  in Settings, mute toggle in the top bar. Assistant voice playback stays separate.
- Performance: device-pixel-ratio caps, IntersectionObserver + visibilitychange pause,
  automatic single-step degradation if measured FPS < 40, `prefers-reduced-motion`
  support, and a `light` graphics mode (no bloom, fewer particles).

### Sections
1. **Command Center** — hero core stage with HUD (state rail, state readout, hint),
   command dock, quick commands, intent/telemetry, execution queue, routines, recents.
2. **Conversation** — threads, simulated reply library with keyword routing, thinking
   indicator, stop/clear, voice-mode affordance, message direction handled per bubble.
3. **Memory** — SVG memory lattice, search, category filters, pinned filter, importance
   bars, add note, forget + undo, detail drawer with connections.
4. **System Monitor** — CPU/GPU/RAM gauges, 60-second SVG sparklines, 16-core matrix
   (load/temperature views), VRAM, fan, network, processes, load profiles
   (idle/balanced/stress), pause, and a simulated thermal alert. Every value is clearly
   labelled simulated.
5. **Activity** — filterable timeline, status badges, expandable execution steps,
   approve/reject for pending items, demo export.
6. **Control Center** — autonomy levels (observer/advisor/authorised), permission
   matrix with risk levels and toggles, revoke-all, emergency stop, recent usage log.
7. **State Lab** — the QA surface for the state system: full-bleed core, all six states
   as a live rail, behaviour bars (flux/resonance/bloom), the exact palette with hex
   values, and the per-state hint. Reachable by key `7`.

### Shell & interaction
- Navigation sidebar (animated active indicator, collapsible), top bar with live clock,
  CPU/GPU readouts, language switch and notifications popover.
- Notification system with unread badge, toasts, and a settings drawer.
- **Boot sequence** with staged checks, progress ring, WebGL2 status, skip.
- Global command dock present on the Command Center; command palette shortcuts
  (`1`–`7`) switch sections, `Esc` closes overlays.
- Full keyboard focus states, ARIA roles/labels, `aria-live` for core state changes.
- Functional Persian ↔ English switch, RTL/LTR layout, `dir="auto"` on all user text,
  and a global RTL typography correction (letter-spacing is neutralised for the cursive
  Arabic script).
- **Four-family type system:** Vazirmatn for Persian, Inter for English, Orbitron for
  decorative Latin HUD labels only, JetBrains Mono (`.num`) for technical figures. One
  normalised scale (9/10/11/12/13/14px + display), Persian long copy on `.prose-fa`.
  Only the Latin font subsets are bundled (~283 kB of woff2 total, down from 409 kB).

---

## Architecture

```
src/
  core/jadeCoreScene.ts      Three.js scene (imperative, framework-free)
  components/
    core/                    JadeCore wrapper, fallback, HUD
    shell/                   Background, Sidebar, TopBar, CommandDock, Boot, Settings
    system/Sparkline.tsx     dependency-free SVG charts
    ui/                      primitives (Panel, Badge, Toggle, Meter…) + icons
  sections/                  one file per screen
  surfaces/AssistantSurface  the floating orb window (?surface=assistant)
  state/                     AppContext (UI/i18n/desktop), Chat, Memory, Permissions, System
  data/demoData.ts           clearly-scoped demo domain data
  i18n/dictionary.ts         full fa/en dictionary (Persian is the source of truth)
  lib/                       format (Intl), utils, sound (WebAudio), desktop (Tauri bridge)
src-tauri/                   the Windows desktop shell
  src/lib.rs                 tray, windows, single instance, autostart commands
  capabilities/              one least-privilege file per window
  icons/                     generated icon set (+ the generator script)
  scripts/check_shell.py     static contract checks (no Rust toolchain needed)
```

**Stack:** React 19 · TypeScript · Vite 7 · Tailwind CSS 4 · Three.js · Motion
(`motion/react`) · Fontsource. No state library, no chart library, no UI kit.

**i18n:** a single typed dictionary with a `MessageKey` union, so a missing English key
is a compile error. Numbers, dates and relative times use `Intl` for `fa-IR` / `en-GB`.

**Simulation boundaries are explicit:** `data/demoData.ts` (seed content),
`state/SystemContext.tsx` (telemetry generator), `state/ChatContext.tsx` (reply
library). Nothing else invents data.

---

## Desktop shell (Tauri 2)

`src-tauri/` is a real Tauri 2 application, not a sketch:

- **Main window** — frameless with a custom titlebar (drag / minimise / maximise / close)
  that renders only when the Tauri bridge is present.
- **System tray** — open, show/hide floating assistant, launch-at-startup toggle,
  open settings, start minimized, quit. Closing the window hides it; only Quit exits.
- **Floating assistant** — a second, transparent, always-on-top window with a CSS/SVG orb
  (no second WebGL context). Click for a panel with *Open DIAKO* and *Hide*.
- **Startup** — optional, off by default, driven by `tauri-plugin-autostart` and always
  reporting the real OS state.
- **Single instance** — `tauri-plugin-single-instance` registered first.
- **Least privilege** — per-window capability files; no `fs`, `shell`, `process`, `http`,
  `os` or `dialog` permissions, and a restrictive CSP.

The web build is untouched: `src/lib/desktop.ts` detects the Tauri runtime and every
integration is inert in a browser, so `npm run dev` behaves exactly as it did in v0.2.

Full details, prerequisites and build commands: [`docs/DESKTOP.md`](docs/DESKTOP.md).

---

## Known limitations (deliberate)

- **No real AI.** Replies come from a small pre-written library, selected by keywords.
  There is no model, no streaming inference, no API call.
- **No microphone.** "Listening" is a simulated state with a synthetic transcript; no
  `getUserMedia` request is made.
- **No Windows automation or real permissions.** Control Center toggles are UI state
  only; no OS permission is requested or granted.
- **System metrics are synthetic** (seeded random walks shaped by load profiles).
- Memory and preferences persist only in memory for the session; language, motion and
  quality preferences persist via `localStorage`.
- Notification content is static seed data.
- Boot sequence runs once per browser session (`sessionStorage`).
- No automated visual regression suite; verified with TypeScript, production build and
  server-render smoke tests (see below).
- **No Windows installer is included.** This environment has no Rust toolchain, so the
  Tauri crate has not been compiled and no `.exe` was produced — see `docs/DESKTOP.md`.

## Verification

```bash
npx tsc --noEmit      # strict type-check, zero errors
npm run build         # production bundle (self-contained, offline-safe)
```

During development the build was checked three ways:

1. **Strict TypeScript** — zero errors.
2. **Server-render smoke test** — all six sections rendered to string in both locales.
3. **Headless DOM interaction harness** (jsdom): boot dismissal, navigation across all
   six sections, sending a chat message and receiving the simulated reply, memory
   forget + undo, memory note creation, memory detail drawer, permission toggles,
   sidebar collapse, and the Persian ↔ English switch — all passing with no runtime
   exceptions.

No headless browser (Chromium) could be launched in the build sandbox, so no pixel-level
screenshot regression suite exists yet; see the roadmap for the visual QA step.

**Desktop additions (v0.3)** are covered by `npm run desktop:check` (static Rust ↔
TypeScript contract checks) and three jsdom suites: web-mode regression, the assistant
orb surface, and the full desktop IPC contract against a mocked `__TAURI_INTERNALS__`.
The Rust crate itself has **not** been compiled here.

## Project docs

- `docs/DESIGN_SYSTEM.md` — palette, typography, motion, HUD rules, honesty rules.
- `docs/ROADMAP.md` — phase plan, Tauri integration sketch, performance budget.
- `docs/DESKTOP.md` — desktop build: tray, orb, startup, security model, Windows
  prerequisites, installer commands, and an honest list of what was not verified.
- `docs/preview/` — design-reference stills.
