/**
 * Desktop bridge — the *only* module that talks to the Tauri shell.
 *
 * Design rules:
 *  1. `npm run dev` (a plain browser) must never load Tauri code, so every
 *     Tauri import is dynamic and only reached once `isDesktop` is true.
 *  2. Nothing here is required for the app to work: every export degrades to a
 *     no-op in the browser, and `capabilities.desktop` stays `false`, so the
 *     desktop-only settings section is not rendered at all on the web.
 *  3. No filesystem, shell, process or network access is used — only the
 *     commands exported by `src-tauri/src/lib.rs`.
 */

export interface WindowPrefs {
  /** Close button hides to tray (true) or quits (false). */
  closeToTray: boolean;
  launchAssistant: boolean;
  startMinimized: boolean;
}

export interface ShellInfo {
  desktop: boolean;
  platform: string;
  version: string;
  mainVisible: boolean;
  assistantVisible: boolean;
  autostartEnabled: boolean;
  prefs: WindowPrefs;
}

export const DEFAULT_WINDOW_PREFS: WindowPrefs = {
  closeToTray: true,
  launchAssistant: false,
  startMinimized: false,
};

/**
 * True only inside the Tauri webview. The IPC bridge object is injected by the
 * Rust runtime before any script runs, so this check is synchronous and safe.
 */
export function detectDesktop(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { __TAURI_INTERNALS__?: unknown; __TAURI__?: unknown };
  return Boolean(w.__TAURI_INTERNALS__ || w.__TAURI__);
}

type Invoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

let invokeFn: Invoke | null = null;

async function getInvoke(): Promise<Invoke | null> {
  if (!detectDesktop()) return null;
  if (invokeFn) return invokeFn;
  try {
    const mod = await import('@tauri-apps/api/core');
    invokeFn = mod.invoke as Invoke;
    return invokeFn;
  } catch {
    return null;
  }
}

/** Every command is wrapped so a shell hiccup can never break the UI. */
async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  const invoke = await getInvoke();
  if (!invoke) return null;
  try {
    return await invoke<T>(cmd, args);
  } catch (error) {
    console.warn(`[diako] desktop command "${cmd}" failed`, error);
    return null;
  }
}

/** Structured shell state, or `null` in a browser. */
export async function readShellInfo(): Promise<ShellInfo | null> {
  return call<ShellInfo>('shell_info');
}

export async function showMainWindow(): Promise<void> {
  await call('show_main_window');
}

export async function hideMainWindow(): Promise<void> {
  await call('hide_main_window');
}

export async function quitApp(): Promise<void> {
  await call('quit_app');
}

export async function showAssistant(): Promise<void> {
  await call('show_assistant_window');
}

export async function hideAssistant(): Promise<void> {
  await call('hide_assistant_window');
}

export async function pushWindowPrefs(prefs: WindowPrefs): Promise<void> {
  await call('set_window_prefs', { prefs });
}

export async function setAutostart(enabled: boolean): Promise<boolean | null> {
  return call<boolean>('set_autostart', { enabled });
}

export async function readAutostart(): Promise<boolean | null> {
  return call<boolean>('autostart_status');
}

/**
 * Subscribe to a shell event (`diako://open-settings`, `diako://window-prefs`).
 * Returns an unsubscribe function; in a browser it is a no-op.
 */
export async function onShellEvent<T>(name: string, handler: (payload: T) => void): Promise<() => void> {
  if (!detectDesktop()) return () => {};
  try {
    const mod = await import('@tauri-apps/api/event');
    const unlisten = await mod.listen<T>(name, (event) => handler(event.payload));
    return unlisten;
  } catch {
    return () => {};
  }
}

// ---------------------------------------------------------------------------
// Window controls (custom titlebar). Guarded: the browser has no window API.
// ---------------------------------------------------------------------------

export async function windowMinimize(): Promise<void> {
  if (!detectDesktop()) return;
  try {
    const mod = await import('@tauri-apps/api/window');
    await mod.getCurrentWindow().minimize();
  } catch {
    /* ignore */
  }
}

export async function windowToggleMaximize(): Promise<void> {
  if (!detectDesktop()) return;
  try {
    const mod = await import('@tauri-apps/api/window');
    await mod.getCurrentWindow().toggleMaximize();
  } catch {
    /* ignore */
  }
}

export async function windowClose(): Promise<void> {
  if (!detectDesktop()) return;
  try {
    const mod = await import('@tauri-apps/api/window');
    await mod.getCurrentWindow().close();
  } catch {
    /* ignore */
  }
}

/** Drag an undecorated window (used by the orb and the titlebar). */
export async function windowStartDragging(): Promise<void> {
  if (!detectDesktop()) return;
  try {
    const mod = await import('@tauri-apps/api/window');
    await mod.getCurrentWindow().startDragging();
  } catch {
    /* ignore */
  }
}

/** True when the current window is the floating orb surface. */
export function isAssistantSurface(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('surface') === 'assistant';
}
