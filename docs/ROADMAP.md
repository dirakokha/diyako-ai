# DIAKO AI — Roadmap & Architecture Notes

This file records what is intentionally *not* built yet, and how the prototype is
structured to accept it. Phase 0 is the visual/interaction layer; the following phases
must not require a rewrite of the UI.

## Phase map

| Phase | Scope | State |
| --- | --- | --- |
| 0 | Visual identity, core, all six sections, bilingual UI, simulation layer | **done (v0.1 → v0.2)** |
| 1 | Tauri 2 shell, tray, floating orb, optional startup, NSIS packaging | **implemented in v0.3 — installer not yet compiled**, see `DESKTOP.md` |
| 2 | Host bridge: real CPU/GPU/RAM telemetry from the Rust side | pending |
| 3 | Local voice loop: wake word, STT, TTS (offline models) | pending |
| 4 | Real memory store (local DB) + retrieval-augmented answers | pending |
| 5 | Permission broker: OS-level grants, audit log, emergency stop | pending |

## Boundaries that keep the refactor cheap

1. **`src/core/jadeCoreScene.ts`** is framework-free. It accepts `{quality, reduceMotion}`
   and exposes `setState`, `setQuality`, `setReduceMotion`, `pause`, `resume`, `dispose`.
2. **State providers** (`src/state/*`) own all simulation. Each exposes a small,
   promise-friendly interface (`send`, `setProfile`, `setEnabled`, `recall`). Replacing a
   provider with a Tauri `invoke()` adapter should not touch any component.
3. **`src/data/demoData.ts`** is the only place seed content lives.
4. **`src/i18n/dictionary.ts`** is typed: adding a key to Persian forces the English
   translation at compile time.

## What v0.3 actually landed

The desktop shell is no longer a sketch; it exists in `src-tauri/`:

* frameless main window + custom titlebar, tray menu, close-to-tray, single instance;
* a lazily-created transparent floating orb window with no second WebGL context;
* `tauri-plugin-autostart` wired to an explicit, default-off toggle that reports the real
  registry state;
* two least-privilege capability files (no fs/shell/process/http/os access) and a
  restrictive CSP;
* `src/lib/desktop.ts`, the single bridge module, inert in a browser so the web build is
  unchanged.

**Not done:** compiling the crate, producing the NSIS installer, code signing, and an
auto-updater. The next machine with a Rust toolchain should run `npm run desktop:build`
and treat that first `cargo build` as the real verification gate.

## Tauri 2 integration sketch

```
src-tauri/
  tauri.conf.json      # frontendDist: "../dist"
  src/main.rs          # tauri::Builder, plugin registration
  src/telemetry.rs     # sysinfo / NVML sampling, emitted as events
  src/memory.rs        # sqlite (rusqlite), embeddings later
  src/voice.rs         # cpal + whisper.cpp / piper bindings
  src/permissions.rs   # capability broker + audit log
```

Frontend expectations:
- `listen('diako://telemetry', …)` replaces the interval in `SystemContext`.
- `invoke('chat_send', {text})` replaces `ChatContext.send`, keeping the same optimistic
  message flow.
- `invoke('memory_*')` replaces the memory reducer; the `MemoryNote` shape is the contract.
- Voice states map 1:1 onto the existing `CoreState` union.

## Performance budget

- 60fps target on integrated GPUs at 1600×900; the scene degrades once if it measures
  <40fps, and ships a `light` mode (no bloom, ≤650 particles).
- Single canvas, one animation loop, no per-frame React state updates.
- Charts are plain SVG; no chart or 3D library beyond Three.js.

## Accessibility commitments

- `prefers-reduced-motion` respected at OS level and via a UI toggle.
- Focus-visible rings on all interactive elements; logical properties for RTL.
- Core state changes announced through `aria-live`; toggles use `role="switch"`.
- Colour is never the only signal for risk — risk is always labelled in text.

## Open design questions

- Should the core keep a persistent "presence" in every section (miniature core in the
  top bar) once real inference latency exists?
- How much of the Command Center should become user-configurable (card arrangement)?
- Persian numeral style: `Intl` currently returns Latin digits for `fa-IR`; decide whether
  to force Eastern Arabic numerals globally for brand consistency.
- Voice visualization: replace the waveform halo with a true STT spectrum once the audio
  pipeline exists.
