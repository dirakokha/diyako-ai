# DIAKO AI — Design System (JADE CORE)

The visual language is a promise: this is not a dashboard, it is a command center with a
living intelligence at its centre. These rules exist so future screens stay coherent.

## 1. Palette

| Token | Hex | Use |
| --- | --- | --- |
| `void` | `#020706` | page background, deepest layer |
| `void-2` | `#03100b` | inset wells |
| `jade-950` | `#04140f` | panel base |
| `jade-900` | `#062018` | raised surfaces |
| `jade-700` | `#0c4334` | glass tint |
| `jade-500` | `#17795d` | secondary strokes |
| `jade-400` | `#2aa87f` | particle mid-tone |
| `jade-300` | `#43d8a4` | primary accent, meters |
| `jade-200` | `#7ff5cc` | active labels, hover |
| `jade-100` | `#b8ffe4` | primary text on dark |
| `ember` | `#ffb357` | **warning only** |
| `alarm` | `#ff6f5e` | **critical only** |

Rules:
- **Jade is the brand.** The shell, panels and chrome are jade at all times; state colour
  never repaints the interface. A state tint is allowed on the core, orbital rings,
  particles, waveform, the state readout (HUD chip, TopBar chip, fallback) and a soft
  ambient aura — nowhere else.
- **Per-state accents are the only sanctioned exception** to the "no blue/purple" rule
  (see §5). They are semantic signals, not decoration.
- Accents are earned: a surface is dark until state demands light.
- Warning/critical colours replace jade, never accompany it in the same element.

## 2. Typography

Four families, each with exactly one job:

| Token | Family | Job |
| --- | --- | --- |
| `--font-sans` | Vazirmatn Variable | Persian UI and body copy — **default** |
| `--font-latin` | Inter Variable | English UI (`html[lang='en']`) |
| `--font-display` | Orbitron → Vazirmatn → Inter | decorative Latin HUD labels, brand wordmark |
| `--font-mono` | JetBrains Mono | technical numerals, IDs, timings (`.num`) |

Only the Latin subsets ship (Inter latin + latin-ext, JetBrains latin, Vazirmatn arabic +
latin); Cyrillic/Greek/Vietnamese faces are excluded from the bundle.

**Scale — one set of steps, no in-between sizes:**

| Step | Size | Use |
| --- | --- | --- |
| micro | 9px | glyph rails, corner ticks, counters |
| caption | 10px | micro-labels, meta rows |
| small | 11px | secondary body, chips |
| base | 12px | panel body, list rows |
| lead | 13px | primary body, drawer copy |
| title | 14px | input text, panel titles |
| display | 16–19px | section headers, numerals 16–26px |

- **RTL rule:** no letter-spacing on Persian anywhere. `html[dir='rtl']` neutralises every
  tracking utility as a safety net; `.micro-label` and `.font-display` swap to Vazirmatn
  with tracking off. Only the Latin `.wordmark` keeps its wide tracking in Persian mode.
- **Leading:** Persian long copy uses `.prose-fa` (1.95), English drops to 1.7. Never mix
  `leading-*` utilities into Persian paragraphs — use the class.
- Mixed content: `dir="auto"` on every string that may mix scripts; `.num` isolates LTR
  digits (tabular, zero-slash) inside RTL sentences.

## 3. Surface hierarchy

1. `Background` — radial glows, perspective grid, scanlines, slow light sweep.
2. `glass` — primary panel: jade gradient, 1px jade border, inner top highlight.
3. `glass-soft` — secondary cards inside panels.
4. `bare` — inset wells for readouts and lists.

Every panel gets HUD corner brackets (8px, jade/50) unless it is a bare well.

## 4. Motion

- Entrances: 0.32s, cubic-bezier(0.22, 1, 0.36, 1); opacity + 12px translate + slight blur.
- Section changes use `AnimatePresence mode="wait"`; reduced motion drops to a 0.12s fade.
- The core is damped (never snaps), driven by frame-rate independent damping.
- Ambient loops (rings, particles, breathing) are slow — 9s to 60s periods.
- Nothing bounces; nothing spins fast except the thinking state, deliberately.

## 5. Core states

Single source of truth: `src/lib/stateColors.ts` (CSS, HUD, fallback and 3D scene all
read from it). `src/core/jadeCoreScene.ts` holds the matching `STATE_PROFILES` for the
renderer (base tint, inner shell tint, bloom, energy).

| State | Colour | Glyph | # | Contrast on void | Behaviour |
| --- | --- | --- | --- | --- | --- |
| IDLE | `#40D6A0` | ◉ | /01 | 10.95 (AAA) | slow drift, calm breathing |
| LISTENING | `#35D9E8` | ◍ | /02 | 11.82 (AAA) | reactive waveform, steady pulse |
| THINKING | `#A78BFA` | ◌ | /03 | 7.45 (AAA) | fast ring spin, dense particles |
| SPEAKING | `#6CA8FF` | ◈ | /04 | 8.38 (AAA) | large waveform amplitude |
| EXECUTING | `#FFB85C` | ▣ | /05 | 11.84 (AAA) | scanning arcs, steady rotation |
| WARNING | `#FF6175` | ▲ | /06 | 6.97 (AA) | faster pulses, alarm tint |

**Status is never colour alone.** Every state surface carries a glyph *and* a text label
*and* a `/0N` index (HUD readout, state rail, TopBar chip, WebGL fallback, State Lab).
All six pass WCAG AA for normal text; five pass AAA.

**Where colour may appear:** core shells + rim lights, orbital rings and ticks,
satellites, particle/dust tint, waveform, dome haze, floor glow, HUD state readout, the
`App` ambient aura, and the settings/State-Lab swatches. Never on nav, buttons, panel
borders or body text.

States are triggered by real interaction (send message → THINKING → SPEAKING; simulated
mic → LISTENING; permission grant → EXECUTING → success; thermal alert/emergency stop →
WARNING) and can be previewed directly in **State Lab** (`nav.states`, key `7`) or the
settings drawer grid. Transitions are damped in `tick()`, never snapped.

## 5b. Sound design

Original synthesis only — no samples, no downloaded or copyrighted audio.
`src/lib/sound.ts` is a small WebAudio engine (sine/triangle oscillators plus band-passed
noise), soft-limited by a `DynamicsCompressor` (−18 dB, 4:1) at `volume × 0.5`, with a
90 ms global minimum spacing per event.

| Event | Cue |
| --- | --- |
| `startup` | 220 → 330 → 495 Hz fifth stack + 880/1320 shimmer + noise sweep |
| `listening` | 784 → 1175 Hz rising pair |
| `thinking` | 146.83 Hz floor + 220 Hz (+8¢) + 1740 Hz air |
| `speaking` | 392 / 523.25 / 659.25 Hz triad |
| `success` | 659.25 → 987.77 → 1318.5 Hz arpeggio |
| `warning` | 233.08 + 246.94 (beating) + 466.16 Hz |

Rules:
- **No autoplay.** The `AudioContext` is only created/resumed from a real user gesture
  (first `pointerdown`/`keydown`); the boot cue waits for both sequence completion and an
  unlocked context, then fires once.
- Global toggle + volume slider in Settings; mute quick-toggle in the TopBar.
- Assistant *voice* playback is a separate concern and must never be routed through this
  bus — `voicePlaybackImplemented` stays `false` until real TTS exists.

## 5c. Desktop surfaces (v0.3)

The Windows shell adds three surfaces, all built from the existing primitives:

| Surface | Composition |
| --- | --- |
| **Custom titlebar** | 36px bar, state dot, `DIAKO` wordmark, 3 ghost window buttons; drag region is the bar itself |
| **Desktop settings** | Same `SettingRow` rhythm as the drawer: title 12px, description 10px/relaxed, control right-aligned |
| **Floating orb** | CSS/SVG only — radial gradients, a conic sweep masked to a ring, a dashed inner ring and a glyph core. No WebGL |

Rules:
- The titlebar is *chrome*, not content: it never takes jade more than the dot, and it
  renders only inside the Tauri runtime, so the web build keeps its full-bleed layout.
- The orb mirrors the six state identities but at a fraction of the cost: it is a 128px
  window and must never mount the three.js scene.
- Desktop-only settings are hidden — not disabled — in a browser, replaced by one
  explanatory line. A web user must never see a control that cannot work.

## 6. Honesty rules

1. Anything simulated is labelled (`demo`, `simulated`, `نمایشی`, `شبیه‌سازی‌شده`).
2. No fake backend, no fake network calls, no fake permissions.
3. The UI never claims a capability it does not have; hints explain what will replace the
   simulation.

## 7. Layout

- Fixed shell: 248px sidebar (≥1024px), 56px top bar, scrollable section area.
- Command Center: hero stage (flexible) → dock → quick actions → telemetry grid.
- Other sections: 12-column grid, cards of 2–6 columns; drawers overlay at the end edge
  (RTL-aware logical properties only: `start`/`end`, never `left`/`right`).
- Mobile (<1024px): sidebar hidden, bottom nav with seven sections (`States` uses
  the short label `nav.statesShort` to fit).
- State Lab: full-bleed core stage + identity catalogue (behaviour bars, swatches, hint).
