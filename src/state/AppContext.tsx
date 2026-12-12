import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Direction, Locale } from '../lib/format';
import { dictionaries, type MessageKey } from '../i18n/dictionary';
import { soundEngine, type SoundEvent } from '../lib/sound';
import {
  DEFAULT_WINDOW_PREFS,
  detectDesktop,
  onShellEvent,
  pushWindowPrefs,
  readAutostart,
  readShellInfo,
  setAutostart,
  showAssistant,
  hideAssistant,
  quitApp,
  type WindowPrefs,
} from '../lib/desktop';

export type SectionId =
  | 'command'
  | 'conversation'
  | 'memory'
  | 'system'
  | 'activity'
  | 'control'
  | 'states';

export type CoreState =
  | 'IDLE'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'EXECUTING'
  | 'WARNING';

export const CORE_STATES: CoreState[] = [
  'IDLE',
  'LISTENING',
  'THINKING',
  'SPEAKING',
  'EXECUTING',
  'WARNING',
];

export interface NotificationItem {
  id: string;
  titleKey: MessageKey;
  bodyKey: MessageKey;
  tone: 'info' | 'warn' | 'success';
  time: number;
  read: boolean;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'warn' | 'success';
}

interface Settings {
  reduceMotion: boolean;
  quality: 'high' | 'low';
  sound: boolean;
  /** 0..1 — interface effects only; assistant voice is a separate bus. */
  volume: number;
  demoMode: boolean;
}

interface AppContextValue {
  locale: Locale;
  dir: Direction;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  section: SectionId;
  navigate: (section: SectionId) => void;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  coreState: CoreState;
  setCoreState: (state: CoreState) => void;
  autoCycle: boolean;
  setAutoCycle: (on: boolean) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  markAllRead: () => void;
  pushNotification: (n: Omit<NotificationItem, 'id' | 'time' | 'read'>) => void;
  toasts: ToastItem[];
  toast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  emergencyStop: boolean;
  setEmergencyStop: (on: boolean) => void;
  reducedMotionOS: boolean;
  /** Plays an interface sound if enabled and the audio graph is unlocked. */
  playSound: (event: SoundEvent) => void;
  soundReady: boolean;
  /** Unlocks Web Audio from a user gesture (required by browser policy). */
  enableAudio: () => void;
  /**
   * Desktop (Tauri) integration. `desktop.available` is false in a browser, so
   * the web build never renders — or needs — any of this.
   */
  desktop: DesktopState;
  /** Opens the settings drawer; also driven by the tray's "Open settings". */
  settingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
}

export interface DesktopState {
  available: boolean;
  platform: string;
  version: string;
  /** Mirrors of the Rust window policy. */
  prefs: WindowPrefs;
  /** Real state of the OS login item — never assumed. */
  autostart: boolean;
  autostartBusy: boolean;
  assistantVisible: boolean;
  setPref: <K extends keyof WindowPrefs>(key: K, value: WindowPrefs[K]) => void;
  toggleAutostart: (next: boolean) => Promise<void>;
  showAssistantWindow: () => void;
  hideAssistantWindow: () => void;
  quit: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'diako.prefs.v1';

function loadSettings(): { locale: Locale; settings: Settings } {
  const fallback = {
    locale: 'fa' as Locale,
    settings: { reduceMotion: false, quality: 'high' as const, sound: true, volume: 0.45, demoMode: true },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<{ locale: Locale; settings: Settings }>;
    return {
      locale: parsed.locale === 'en' ? 'en' : 'fa',
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return fallback;
  }
}

const initialNotifications = (): NotificationItem[] => {
  const now = Date.now();
  return [
    { id: 'n1', titleKey: 'notif.n2', bodyKey: 'notif.n2b', tone: 'warn', time: now - 120_000, read: false },
    { id: 'n2', titleKey: 'notif.n1', bodyKey: 'notif.n1b', tone: 'success', time: now - 20 * 60_000, read: false },
    { id: 'n3', titleKey: 'notif.n3', bodyKey: 'notif.n3b', tone: 'warn', time: now - 48 * 60_000, read: true },
    { id: 'n4', titleKey: 'notif.n5', bodyKey: 'notif.n5b', tone: 'info', time: now - 3 * 3_600_000, read: true },
    { id: 'n5', titleKey: 'notif.n4', bodyKey: 'notif.n4b', tone: 'info', time: now - 6 * 3_600_000, read: true },
  ];
};

export function AppProvider({ children }: { children: ReactNode }) {
  const boot = useMemo(loadSettings, []);
  const [locale, setLocaleState] = useState<Locale>(boot.locale);
  const [settings, setSettings] = useState<Settings>(boot.settings);
  const [section, setSection] = useState<SectionId>('command');
  const [coreState, setCoreStateRaw] = useState<CoreState>('IDLE');
  const [autoCycle, setAutoCycle] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [emergencyStop, setEmergencyStop] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [desktopAvailable, setDesktopAvailable] = useState(false);
  const [platform, setPlatform] = useState('');
  const [shellVersion, setShellVersion] = useState('');
  const [windowPrefs, setWindowPrefs] = useState<WindowPrefs>(DEFAULT_WINDOW_PREFS);
  const [autostartEnabled, setAutostartEnabled] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);
  const [assistantVisible, setAssistantVisible] = useState(false);
  const reducedMotionOS = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const dir: Direction = locale === 'fa' ? 'rtl' : 'ltr';

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ locale, settings }));
    } catch {
      /* storage unavailable — preferences stay in memory */
    }
  }, [locale, settings]);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = dir;
    document.body.dataset.locale = locale;
  }, [locale, dir]);

  // keep the synth bus in sync with user preferences
  useEffect(() => {
    soundEngine.configure({ enabled: settings.sound, volume: settings.volume });
  }, [settings.sound, settings.volume]);

  /**
   * Browsers only allow audio after a gesture. We unlock once on the first
   * pointer/key interaction anywhere in the document.
   */
  const enableAudio = useCallback(() => {
    void soundEngine.unlock().then((ok) => {
      if (ok) setSoundReady(true);
    });
  }, []);

  useEffect(() => {
    const unlock = () => {
      enableAudio();
    };
    const opts = { once: true, passive: true } as AddEventListenerOptions;
    document.addEventListener('pointerdown', unlock, opts);
    document.addEventListener('keydown', unlock, opts);
    return () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, [enableAudio]);

  const playSound = useCallback(
    (event: SoundEvent) => {
      if (!settings.sound) return;
      if (!soundEngine.ready) return;
      soundEngine.play(event);
    },
    [settings.sound],
  );

  const setLocale = useCallback((next: Locale) => setLocaleState(next), []);

  const previousState = useRef<CoreState>('IDLE');
  const setCoreState = useCallback(
    (next: CoreState) => {
      const prev = previousState.current;
      previousState.current = next;
      setCoreStateRaw(next);
      if (prev === next) return;
      const cue: Partial<Record<CoreState, SoundEvent>> = {
        LISTENING: 'listening',
        THINKING: 'thinking',
        SPEAKING: 'speaking',
        EXECUTING: 'success',
        WARNING: 'warning',
      };
      const event = cue[next];
      if (event) playSound(event);
    },
    [playSound],
  );

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => {
      let str: string = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return str;
    },
    [locale],
  );

  const navigate = useCallback((next: SectionId) => {
    setSection(next);
    // do not carry a transient/listening state across sections
    setCoreStateRaw((prev) => (prev === 'WARNING' ? prev : 'IDLE'));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushNotification = useCallback(
    (n: Omit<NotificationItem, 'id' | 'time' | 'read'>) => {
      setNotifications((prev) => [
        { ...n, id: `n-${Date.now()}`, time: Date.now(), read: false },
        ...prev,
      ]);
    },
    [],
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // The core should never be stuck in a transient state after the demo trigger ends.
  const stateTimeout = useRef<number | null>(null);
  useEffect(() => {
    if (stateTimeout.current) window.clearTimeout(stateTimeout.current);
    if (['THINKING', 'SPEAKING', 'EXECUTING'].includes(coreState)) {
      const hold = coreState === 'THINKING' ? 2600 : coreState === 'SPEAKING' ? 3800 : 2200;
      stateTimeout.current = window.setTimeout(() => setCoreStateRaw('IDLE'), hold);
    }
    return () => {
      if (stateTimeout.current) window.clearTimeout(stateTimeout.current);
    };
  }, [coreState]);

  // Gentle autonomous demo cycle (clearly opt-in from the UI).
  useEffect(() => {
    if (!autoCycle || emergencyStop) return;
    const sequence: CoreState[] = ['IDLE', 'THINKING', 'SPEAKING', 'IDLE', 'EXECUTING'];
    let index = 0;
    const timer = window.setInterval(() => {
      index = (index + 1) % sequence.length;
      setCoreStateRaw(sequence[index]);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [autoCycle, emergencyStop]);

  useEffect(() => {
    if (emergencyStop) {
      setAutoCycle(false);
      setCoreStateRaw('WARNING');
    }
  }, [emergencyStop]);

  useEffect(() => {
    if (settings.reduceMotion && autoCycle) setAutoCycle(false);
  }, [settings.reduceMotion, autoCycle]);

  // ---------------------------------------------------------------------
  // Desktop shell (Tauri). In a browser every branch below is skipped: the
  // flag stays false and no Tauri module is ever imported.
  // ---------------------------------------------------------------------
  useEffect(() => {
    if (!detectDesktop()) return;
    let cancelled = false;

    void (async () => {
      const info = await readShellInfo();
      if (cancelled || !info) return;
      setDesktopAvailable(info.desktop);
      setPlatform(info.platform);
      setShellVersion(info.version);
      setWindowPrefs({ ...DEFAULT_WINDOW_PREFS, ...info.prefs });
      setAssistantVisible(info.assistantVisible);
      // Trust the OS, not our own stored flag.
      const autostart = await readAutostart();
      if (!cancelled) setAutostartEnabled(Boolean(autostart ?? info.autostartEnabled));
    })();

    // The tray can open settings and the orb can request the main window.
    const unlisteners: Array<() => void> = [];
    void onShellEvent('diako://open-settings', () => setSettingsOpen(true)).then((off) =>
      unlisteners.push(off),
    );
    void onShellEvent<WindowPrefs>('diako://window-prefs', (prefs) => {
      setWindowPrefs({ ...DEFAULT_WINDOW_PREFS, ...prefs });
    }).then((off) => unlisteners.push(off));

    return () => {
      cancelled = true;
      unlisteners.forEach((off) => off());
    };
  }, []);

  const setPref = useCallback(<K extends keyof WindowPrefs>(key: K, value: WindowPrefs[K]) => {
    setWindowPrefs((prev) => {
      const next = { ...prev, [key]: value };
      void pushWindowPrefs(next);
      if (key === 'launchAssistant') setAssistantVisible(Boolean(value));
      return next;
    });
  }, []);

  const toggleAutostart = useCallback(
    async (next: boolean) => {
      setAutostartBusy(true);
      const result = await setAutostart(next);
      // If the shell refused, fall back to the real reported state.
      const real = result ?? (await readAutostart());
      setAutostartEnabled(Boolean(real));
      setAutostartBusy(false);
      if (result === null) {
        toast(t('desktop.autostartFailed'), 'warn');
      } else {
        toast(next ? t('desktop.autostartOn') : t('desktop.autostartOff'), 'success');
      }
    },
    [t, toast],
  );

  const showAssistantWindow = useCallback(() => {
    void showAssistant();
    setAssistantVisible(true);
    setWindowPrefs((prev) => ({ ...prev, launchAssistant: true }));
  }, []);

  const hideAssistantWindow = useCallback(() => {
    void hideAssistant();
    setAssistantVisible(false);
    setWindowPrefs((prev) => ({ ...prev, launchAssistant: false }));
  }, []);

  const desktop = useMemo<DesktopState>(
    () => ({
      available: desktopAvailable,
      platform,
      version: shellVersion,
      prefs: windowPrefs,
      autostart: autostartEnabled,
      autostartBusy,
      assistantVisible,
      setPref,
      toggleAutostart,
      showAssistantWindow,
      hideAssistantWindow,
      quit: () => {
        void quitApp();
      },
    }),
    [
      desktopAvailable,
      platform,
      shellVersion,
      windowPrefs,
      autostartEnabled,
      autostartBusy,
      assistantVisible,
      setPref,
      toggleAutostart,
      showAssistantWindow,
      hideAssistantWindow,
    ],
  );

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const value: AppContextValue = {
    locale,
    dir,
    setLocale,
    t,
    section,
    navigate,
    settings,
    updateSettings,
    coreState,
    setCoreState,
    autoCycle,
    setAutoCycle,
    notifications,
    unreadCount,
    markAllRead,
    pushNotification,
    toasts,
    toast,
    dismissToast,
    emergencyStop,
    setEmergencyStop,
    reducedMotionOS,
    playSound,
    soundReady,
    enableAudio,
    desktop,
    settingsOpen,
    openSettings,
    closeSettings,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
