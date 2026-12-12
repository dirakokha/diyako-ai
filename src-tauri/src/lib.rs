//! DIAKO AI — JADE CORE desktop shell (v0.3).
//!
//! This crate is deliberately thin: it owns *windows, tray and startup*, and
//! nothing else. There is no filesystem, process, shell or network access in
//! this milestone, no OS automation, and no AI calls — the React app keeps its
//! existing simulated behaviour.
//!
//! Window roles
//! ------------
//! * `main`      — the cinematic command center (decorations off, custom titlebar).
//! * `assistant` — the floating orb: transparent, frameless, always on top.
//!
//! Closing `main` hides it (so the tray and the orb keep working). The only way
//! to terminate the process is the tray's Quit item or `app.exit(0)`.

use serde::{Deserialize, Serialize};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, RunEvent, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt as AutostartExt;

const MAIN: &str = "main";
const ASSISTANT: &str = "assistant";

/// Default logical size of the floating window. The webview is transparent and
/// only paints the orb, so this is also its clickable footprint.
const ASSISTANT_SIZE: f64 = 128.0;

// ---------------------------------------------------------------------------
// Settings mirror
// ---------------------------------------------------------------------------

/// Window policy the frontend can change at runtime. Kept in Rust memory so the
/// window-event handlers can read it without an IPC round trip.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct WindowPrefs {
    /// `true`  — the close button hides the window to the tray (default).
    /// `false` — the close button quits the application.
    pub close_to_tray: bool,
    /// Show the floating orb automatically at launch.
    pub launch_assistant: bool,
    /// Start with the main window hidden (tray only).
    pub start_minimized: bool,
}

impl Default for WindowPrefs {
    fn default() -> Self {
        // Every desktop-specific behaviour is opt-in except "close to tray",
        // which matches the milestone brief: the close button must not kill
        // the app, only Quit does.
        Self {
            close_to_tray: true,
            launch_assistant: false,
            start_minimized: false,
        }
    }
}

struct ShellState {
    prefs: std::sync::Mutex<WindowPrefs>,
    /// Menu handles needed to keep check marks in sync with the real state.
    tray: std::sync::Mutex<Option<TrayHandles>>,
    /// Holding the TrayIcon keeps it visible for the process lifetime.
    tray_icon: std::sync::Mutex<Option<tauri::tray::TrayIcon>>,
}

struct TrayHandles {
    assistant: CheckMenuItem<tauri::Wry>,
    start_minimized: CheckMenuItem<tauri::Wry>,
}

impl ShellState {
    fn prefs(&self) -> WindowPrefs {
        self.prefs.lock().map(|p| p.clone()).unwrap_or_default()
    }

    fn set_prefs(&self, next: WindowPrefs) {
        if let Ok(mut guard) = self.prefs.lock() {
            *guard = next.clone();
        }
        self.sync_menu(&next);
    }

    fn sync_menu(&self, prefs: &WindowPrefs) {
        if let Ok(guard) = self.tray.lock() {
            if let Some(handles) = guard.as_ref() {
                let _ = handles.assistant.set_checked(prefs.launch_assistant);
                let _ = handles.start_minimized.set_checked(prefs.start_minimized);
            }
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShellInfo {
    /// Always true here; the frontend uses it to decide whether desktop
    /// features should be rendered at all (web preview stays untouched).
    pub desktop: bool,
    pub platform: &'static str,
    pub version: &'static str,
    pub main_visible: bool,
    pub assistant_visible: bool,
    pub autostart_enabled: bool,
    pub prefs: WindowPrefs,
}

// ---------------------------------------------------------------------------
// Window helpers
// ---------------------------------------------------------------------------

fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn hide_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN) {
        let _ = window.hide();
    }
}

fn toggle_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(MAIN) {
        match window.is_visible() {
            Ok(true) => {
                let _ = window.hide();
            }
            _ => show_main(app),
        }
    }
}

/// Create (or reveal) the floating orb window.
///
/// The window is built lazily so a user who never enables the assistant pays
/// no memory cost, and it is reused rather than recreated so re-opening is
/// instant.
fn show_assistant(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(ASSISTANT) {
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }

    let window = WebviewWindowBuilder::new(app, ASSISTANT, WebviewUrl::App("index.html?surface=assistant".into()))
        .title("DIAKO Assistant")
        .inner_size(ASSISTANT_SIZE, ASSISTANT_SIZE)
        .min_inner_size(96.0, 96.0)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .focused(true)
        .visible(true)
        // The orb window is a single small surface; it needs no extra
        // privileges beyond what the capability file grants.
        .build()?;

    let _ = window.set_position(tauri::PhysicalPosition::new(900, 500));
    Ok(())
}

fn hide_assistant(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(ASSISTANT) {
        let _ = window.hide();
    }
}

// ---------------------------------------------------------------------------
// Commands (no capability entries needed: custom commands are app-local)
// ---------------------------------------------------------------------------

#[tauri::command]
fn shell_info(app: AppHandle, state: tauri::State<'_, ShellState>) -> ShellInfo {
    let autostart_enabled = app.autolaunch().is_enabled().unwrap_or(false);
    ShellInfo {
        desktop: true,
        platform: std::env::consts::OS,
        version: env!("CARGO_PKG_VERSION"),
        main_visible: app
            .get_webview_window(MAIN)
            .and_then(|w| w.is_visible().ok())
            .unwrap_or(false),
        assistant_visible: app
            .get_webview_window(ASSISTANT)
            .and_then(|w| w.is_visible().ok())
            .unwrap_or(false),
        autostart_enabled,
        prefs: state.prefs(),
    }
}

#[tauri::command]
fn show_main_window(app: AppHandle) {
    show_main(&app);
}

#[tauri::command]
fn hide_main_window(app: AppHandle) {
    hide_main(&app);
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn show_assistant_window(app: AppHandle, state: tauri::State<'_, ShellState>) -> Result<(), String> {
    show_assistant(&app).map_err(|e| e.to_string())?;
    let mut prefs = state.prefs();
    prefs.launch_assistant = true;
    state.set_prefs(prefs);
    Ok(())
}

#[tauri::command]
fn hide_assistant_window(app: AppHandle, state: tauri::State<'_, ShellState>) {
    hide_assistant(&app);
    let mut prefs = state.prefs();
    prefs.launch_assistant = false;
    state.set_prefs(prefs);
}

#[tauri::command]
fn set_window_prefs(app: AppHandle, state: tauri::State<'_, ShellState>, prefs: WindowPrefs) {
    // Apply the side effects before publishing the new value so the UI never
    // shows a state the shell has not reached.
    if prefs.launch_assistant {
        let _ = show_assistant(&app);
    } else {
        hide_assistant(&app);
    }
    state.set_prefs(prefs);
    let _ = app.emit("diako://window-prefs", state.prefs());
}

#[tauri::command]
fn set_autostart(app: AppHandle, enabled: bool) -> Result<bool, String> {
    let manager = app.autolaunch();
    let result = if enabled {
        manager.enable()
    } else {
        manager.disable()
    };
    result.map_err(|e| e.to_string())?;
    Ok(manager.is_enabled().unwrap_or(enabled))
}

#[tauri::command]
fn autostart_status(app: AppHandle) -> bool {
    app.autolaunch().is_enabled().unwrap_or(false)
}

// ---------------------------------------------------------------------------
// Tray
// ---------------------------------------------------------------------------

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open DIAKO AI", true, None::<&str>)?;
    let show_orb = MenuItem::with_id(app, "assistant-show", "Show floating assistant", true, None::<&str>)?;
    let hide_orb = MenuItem::with_id(app, "assistant-hide", "Hide floating assistant", true, None::<&str>)?;
    let settings = MenuItem::with_id(app, "settings", "Open settings", true, None::<&str>)?;
    let start_minimized = CheckMenuItem::with_id(
        app,
        "start-minimized",
        "Start minimized",
        true,
        false,
        None::<&str>,
    )?;
    let launcher = CheckMenuItem::with_id(
        app,
        "assistant-autostart",
        "Launch floating assistant",
        true,
        false,
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, "quit", "Quit DIAKO AI", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &open,
            &PredefinedMenuItem::separator(app)?,
            &show_orb,
            &hide_orb,
            &launcher,
            &PredefinedMenuItem::separator(app)?,
            &settings,
            &start_minimized,
            &PredefinedMenuItem::separator(app)?,
            &quit,
        ],
    )?;

    let mut tray = TrayIconBuilder::with_id("diako-tray")
        .tooltip("DIAKO AI — JADE CORE")
        .menu(&menu)
        .show_menu_on_left_click(false);

    // The bundled `icons/icon.png` is registered by tauri-build, so this is
    // present in release builds; if it is ever missing we still get a working
    // (title-less) tray rather than a panic.
    if let Some(icon) = app.default_window_icon().cloned() {
        tray = tray.icon(icon);
    }

    tray
        .on_tray_icon_event(|tray, event| {
            // Left click toggles the command center; the menu stays on right click.
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_main(tray.app_handle());
            }
        })
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "assistant-show" => {
                let _ = show_assistant(app);
                if let Some(state) = app.try_state::<ShellState>() {
                    let mut prefs = state.prefs();
                    prefs.launch_assistant = true;
                    state.set_prefs(prefs);
                }
            }
            "assistant-hide" => {
                hide_assistant(app);
                if let Some(state) = app.try_state::<ShellState>() {
                    let mut prefs = state.prefs();
                    prefs.launch_assistant = false;
                    state.set_prefs(prefs);
                }
            }
            "settings" => {
                show_main(app);
                // The frontend owns the drawer; ask it to open.
                let _ = app.emit("diako://open-settings", ());
            }
            "start-minimized" => {
                if let Some(state) = app.try_state::<ShellState>() {
                    let mut prefs = state.prefs();
                    prefs.start_minimized = !prefs.start_minimized;
                    state.set_prefs(prefs);
                }
            }
            "assistant-autostart" => {
                if let Some(state) = app.try_state::<ShellState>() {
                    let mut prefs = state.prefs();
                    prefs.launch_assistant = !prefs.launch_assistant;
                    if prefs.launch_assistant {
                        let _ = show_assistant(app);
                    } else {
                        hide_assistant(app);
                    }
                    state.set_prefs(prefs);
                }
            }
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;

    // Keep the handle alive for the lifetime of the process: dropping a tray
    // icon removes it from the notification area on some platforms.
    if let Some(state) = app.try_state::<ShellState>() {
        if let Ok(mut guard) = state.tray_icon.lock() {
            *guard = Some(tray);
        }
    }

    // Publish the handles so the commands can keep the check marks honest.
    if let Some(state) = app.try_state::<ShellState>() {
        if let Ok(mut guard) = state.tray.lock() {
            *guard = Some(TrayHandles {
                assistant: launcher,
                start_minimized,
            });
        }
    }

    Ok(())
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

pub fn run() {
    let mut builder = tauri::Builder::default();

    // Must be registered first: a second launch forwards to the running
    // instance and exits, so tray/orb windows are never duplicated.
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
        show_main(app);
    }));

    builder = builder.plugin(tauri_plugin_autostart::Builder::new().build());

    builder
        .manage(ShellState {
            prefs: std::sync::Mutex::new(WindowPrefs::default()),
            tray: std::sync::Mutex::new(None),
            tray_icon: std::sync::Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            shell_info,
            show_main_window,
            hide_main_window,
            quit_app,
            show_assistant_window,
            hide_assistant_window,
            set_window_prefs,
            set_autostart,
            autostart_status,
        ])
        .setup(|app| {
            build_tray(app.handle())?;

            // Honour "start minimized"/"launch assistant" on first paint.
            if let Some(state) = app.try_state::<ShellState>() {
                let prefs = state.prefs();
                if prefs.start_minimized {
                    hide_main(app.handle());
                }
                if prefs.launch_assistant {
                    let _ = show_assistant(app.handle());
                }
            }

            #[cfg(debug_assertions)]
            if let Some(window) = app.get_webview_window(MAIN) {
                let _ = window.open_devtools();
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                let prefs = app
                    .try_state::<ShellState>()
                    .map(|s| s.prefs())
                    .unwrap_or_default();

                match window.label() {
                    // The orb is dismissed, never destroyed.
                    ASSISTANT => {
                        api.prevent_close();
                        let _ = window.hide();
                        if let Some(state) = app.try_state::<ShellState>() {
                            let mut prefs = state.prefs();
                            prefs.launch_assistant = false;
                            state.set_prefs(prefs);
                        }
                    }
                    MAIN => {
                        if prefs.close_to_tray {
                            api.prevent_close();
                            let _ = window.hide();
                        } else {
                            app.exit(0);
                        }
                    }
                    _ => {}
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("failed to build the DIAKO desktop shell")
        .run(|_app, event| {
            // Keep living in the tray when the last window goes away. An
            // explicit `app.exit(code)` carries a code and is allowed through,
            // so Quit always terminates.
            if let RunEvent::ExitRequested { api, code, .. } = event {
                if code.is_none() {
                    api.prevent_exit();
                }
            }
        });
}
