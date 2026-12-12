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
- **Never** use blue or purple as an accent.
- Accents are earned: a surface is dark until state demands light.
- Warning/critical colours replace jade, never accompany it in the same element.

## 2. Typography

- **Body / UI:** Vazirmatn Variable (Persian + Latin).
- **HUD / numerals / wordmark:** Orbitron (Latin only), with `num` for tabular figures.
- Scale: micro-label 10px/0.22em · body 11–13px · headline 24–30px · numerals 12–26px.
- **RTL rule:** letter-spacing is disabled for the cursive Arabic script (global CSS
  correction). Tracking is only used on Latin wordmarks and numerals.
- Mixed content: `dir="auto"` on every string that may contain a mix of scripts; `num`
  class isolates LTR digits inside RTL sentences.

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

| State | Energy | Behaviour |
| --- | --- | --- |
| IDLE | low | slow drift, dim bloom, calm breathing |
| LISTENING | medium | reactive waveform, steady pulse |
| THINKING | high | fast ring spin, dense particles, bright bloom |
| SPEAKING | medium-high | large waveform amplitude, frequent pulses |
| EXECUTING | medium-high | scanning arcs, steady rotations |
| WARNING | medium | palette shifts to ember, faster pulses |

States are triggered by real interaction (send message → THINKING → SPEAKING; simulated
mic → LISTENING; thermal alert/emergency stop → WARNING).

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
- Mobile (<1024px): sidebar hidden, bottom nav with six sections.
