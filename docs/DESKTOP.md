# DIAKO AI — Desktop Edition (v0.3)

The v0.2 web prototype, packaged as a native Windows application with a system tray,
a floating assistant orb and optional launch-at-startup.

**The web build is unchanged.** `npm run dev` still serves the full cinematic
experience in a browser, and every desktop-only surface is inert there.

---

## 1. Status of this build — read this first

| Item | State |
| --- | --- |
| Tauri 2 integration (config, Rust shell, capabilities, icons) | **Implemented and statically verified** |
| Web build (`npm run dev` / `npm run build`) | **Verified** — typecheck, production build, jsdom UI suite |
| Windows NSIS `.exe` installer | **Not built in this environment** |
| `cargo check` / native compile of the Rust crate | **Not run** — no Rust toolchain available |

**Why the installer was not produced.** The development container is Debian Linux with
no `rustc`, no `cargo`, no `webkit2gtk-4.1` and no `rsvg2`, and outbound access to
`static.rust-lang.org` and `crates.io` is blocked, so the toolchain cannot be installed
either. Cross-compiling a Windows binary would additionally require the MSVC linker and
the Windows SDK, which are not present.

Consequently:

* The Rust source has **not** been through a compiler. It was written against the
  published Tauri 2 API (each call site checked against the official v2 documentation)
  and validated by a static analyser — see §6 — but treat the first `cargo build` on a
  Windows machine as the real compile gate.
* **No Windows installer is included in this repository and none should be assumed to
  exist.** Build it on Windows with the commands in §5.

---

## 2. What the desktop shell does

### Main window
* Frameless (`decorations: false`) with a **custom titlebar** (`src/components/shell/TitleBar.tsx`)
  that restores drag, minimise, maximise and close. It renders only when the Tauri IPC
  bridge is detected, so the browser build keeps its original full-bleed layout.
* 1440 × 900 default, minimum 1024 × 680, resizable, centred.
* Dark `#020706` background so there is no white flash before the webview paints.

### System tray
Menu: **Open DIAKO AI · Show floating assistant · Hide floating assistant ·
Launch floating assistant (check) · Open settings · Start minimized (check) ·
Quit DIAKO AI**.

* Left-click the tray icon toggles the main window; the menu stays on right-click.
* **Closing the main window hides it**; only Quit terminates the process.
* `RunEvent::ExitRequested` is cancelled while the process still has a reason to live,
  and `app.exit(0)` (Quit, or the in-app quit button) is allowed through.

### Floating assistant
* A **separate window** (`assistant`), created lazily on first use — a user who never
  enables it pays no memory cost.
* Transparent, frameless, always-on-top, skipped from the taskbar, 128 × 128, not resizable.
* Draggable anywhere on its body; a movement threshold of ~4 px distinguishes a drag
  from a click, so a plain click still opens the panel.
* **It does not run three.js.** The orb is CSS + SVG (layered radial gradients, a rotating
  conic sweep, a dashed ring). Verified in the test suite: the orb surface renders
  **0 canvas elements**, so a second WebGL context is never created.
* Click → compact panel with **Open DIAKO** and **Hide**.

> **Transparency note (Windows):** Tauri implements `transparent: true` on Windows by
> enabling the WebView2 transparent-composition path. It works on Windows 10 1803+ and
> Windows 11. If a given GPU/driver combination renders an opaque or black rectangle, the
> orb is still fully usable — set `"transparent": false` in
> `src-tauri/src/lib.rs` (`show_assistant`) and the window falls back to a solid jade
> panel. This is called out because it cannot be tested without Windows hardware.

### Windows startup
* Uses `tauri-plugin-autostart`, which writes the standard per-user `Run` registry entry.
* **Disabled by default.** Nothing is registered until the user flips the switch.
* The toggle reads the **real** OS state (`is_enabled`) rather than trusting local storage,
  and reports the truth back to the UI. If the shell refuses the change, the UI shows the
  actual state and a warning toast instead of pretending it succeeded.

### Single instance
`tauri-plugin-single-instance` is registered **first** in the builder. A second launch
forwards to the running process (bringing the main window back) and exits, so the tray
icon and orb can never be duplicated.

---

## 3. Settings integration

The existing drawer gained a **Desktop** section (`src/components/shell/DesktopSettings.tsx`)
that matches the v0.2 visual language — same rows, switches, micro-labels and typescale:

| Control | Behaviour |
| --- | --- |
| Run at Windows startup | Toggle; reflects real registry state, "read from Windows" caption |
| Launch floating assistant | Shows/hides the orb; mirrored by the tray check item |
| Start minimized | Next launch starts in the tray, not with the window |
| Close button behaviour | **Hide to tray** (default) or **Quit app** |
| System tray | Explanatory block + Quit button |
| Quit DIAKO | `app.exit(0)` |

In a browser this section collapses to a single line: *"These controls are available in
the Windows desktop build only."* No dead controls, no false affordances.

---

## 4. Security model (least privilege)

Two capability files, one per window:

* `src-tauri/capabilities/main.json` — `core:default`, window dragging/minimise/maximise/
  close/show/hide, and the three autostart permissions.
* `src-tauri/capabilities/assistant.json` — `core:default`, drag/close/show/hide/set-position.
  **No autostart access.**

Deliberately **not** granted anywhere: `fs`, `shell`, `process`, `http`, `os`, `dialog`,
`global-shortcut`, or any asset-protocol scope. `assetProtocol.enable` is `false`.

The CSP is restrictive: `default-src 'self'`, `script-src 'self'`, no `unsafe-inline` for
scripts, `connect-src` limited to `'self' ipc: http://ipc.localhost`.
`style-src` allows `'unsafe-inline'` because Tailwind and Framer Motion set inline styles —
this is the one relaxation, and it is scoped to styles only.

The nine custom commands (`shell_info`, `show_main_window`, `hide_main_window`, `quit_app`,
`show_assistant_window`, `hide_assistant_window`, `set_window_prefs`, `set_autostart`,
`autostart_status`) are app-local and need no capability entries — this is Tauri's
documented behaviour for commands registered via `invoke_handler`.

**Not implemented in this milestone:** Windows automation, AI APIs, microphone access,
local models. The React app keeps its existing simulated behaviour and labelling.

---

## 5. Building the installer on Windows

### Prerequisites
1. **Windows 10/11 x64.**
2. **Rust** — install via [rustup](https://rustup.rs). The MSVC toolchain is used by default:
   ```powershell
   rustup default stable-msvc
   ```
3. **Visual Studio Build Tools 2022** with the **Desktop development with C++** workload
   (MSVC v143 linker + Windows 11 SDK). This is required by `link.exe`.
4. **WebView2 Runtime** — preinstalled on Windows 11; on Windows 10 install the
   Evergreen Runtime. The NSIS installer can bundle it (`webviewInstallMode`), but the
   default `downloadBootstrapper` mode needs internet at install time.
5. **Node.js 20+** and `npm`.

Verify:
```powershell
rustc --version      # 1.77+ (the plugins' docs recommend 1.94+)
cargo --version
node --version
```

### Build
```powershell
git clone https://github.com/dirakokha/diyako-ai.git
cd diyako-ai
npm install
npm run desktop:check      # optional static sanity checks
npm run desktop:build      # = tauri build --bundles nsis
```

Outputs:

| Path | What |
| --- | --- |
| `src-tauri/target/release/diako-ai.exe` | the application binary |
| `src-tauri/target/release/bundle/nsis/DIAKO AI_0.3.0_x64-setup.exe` | **NSIS installer** |

The NSIS installer is per-user (`installMode: "currentUser"`), so it installs without
administrator rights — appropriate for an app whose only privileged feature is a
per-user `Run` registry entry.

### Develop on Windows
```powershell
npm run desktop:dev     # starts Vite, then opens the native window with HMR
```

### Expected first-build friction
Because the crate has never been compiled (see §1), budget for ordinary first-build
issues — a renamed Tauri API, a borrow-checker complaint in a window handler. These are
compile-time and localised to `src-tauri/src/lib.rs`; nothing in them should require an
architectural change, and the TS side is independent of them.

---

## 6. How this was verified without Rust

| Check | Tool | Result |
| --- | --- | --- |
| TypeScript + React | `npx tsc --noEmit` | clean |
| Production build | `npx vite build` | exit 0, 1,105.74 kB / 308.10 kB gzip |
| Tauri config schema | `npx tauri info` | valid; plugins + CSP + windows parsed |
| Icon generation | `npx tauri icon` | ico/icns/png set produced |
| Rust ↔ TS contract | `npm run desktop:check` | 10 groups pass |
| Web mode regression | jsdom + `act` | boot, 7 sections, 6 states, settings, slider |
| Assistant surface | jsdom + `act` | orb renders, expands, 0 canvas elements |
| Desktop IPC contract | jsdom + mocked `__TAURI_INTERNALS__` | 9 commands exercised |
| Desktop UI | jsdom + mocked IPC | titlebar, 3 window controls, desktop settings, autostart round-trip |

`npm run desktop:check` (`src-tauri/scripts/check_shell.py`) is a **static guard-rail, not
a compiler**. It verifies bracket balance, that all 9 `#[tauri::command]` functions are in
`generate_handler!`, that every `invoke()` in TypeScript names a real command, that
emitted events have listeners, window labels, capability coverage, that no
filesystem/shell/process/http permission is granted, that plugins exist in `Cargo.toml`
and are initialised, that single-instance is registered first, and that nothing enables
autostart at boot.

---

## 7. Known limitations

1. **No compiled artefact.** No `.exe`, no installer. Build on Windows (§5).
2. **Rust not type-checked.** First `cargo build` is the real gate.
3. **Transparency untested on real Windows.** Mitigation described in §2.
4. **Autostart untested against a real registry.** Uses the official plugin.
5. **Still simulated.** No AI, no microphone, no OS automation — the previous milestone's
   demo behaviour is preserved and labelled.
6. **No auto-updater, no code signing.** Unsigned installers trigger SmartScreen.
7. **Windows 11 x64 is the target**; other platforms are not validated.
