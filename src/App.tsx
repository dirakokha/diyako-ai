import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ComponentType } from 'react';
import { useApp, type SectionId } from './state/AppContext';
import { STATE_COLORS } from './lib/stateColors';
import { Background } from './components/shell/Background';
import { TitleBar } from './components/shell/TitleBar';
import { Sidebar } from './components/shell/Sidebar';
import { Toasts, TopBar } from './components/shell/TopBar';
import { BootSequence } from './components/shell/BootSequence';
import { SettingsDrawer } from './components/shell/SettingsDrawer';
import { CommandCenter } from './sections/CommandCenter';
import { Conversation } from './sections/Conversation';
import { Memory } from './sections/Memory';
import { SystemMonitor } from './sections/SystemMonitor';
import { Activity } from './sections/Activity';
import { ControlCenter } from './sections/ControlCenter';
import { States } from './sections/States';
import { cn } from './lib/utils';
import { IconActivity, IconChat, IconCommand, IconMemory, IconPulse, IconShield } from './components/ui/icons';

const SECTION_COMPONENTS: Record<SectionId, ComponentType> = {
  command: CommandCenter,
  conversation: Conversation,
  memory: Memory,
  system: SystemMonitor,
  activity: Activity,
  control: ControlCenter,
  states: States,
};

const MOBILE_NAV: Array<{ id: SectionId; icon: typeof IconCommand }> = [
  { id: 'command', icon: IconCommand },
  { id: 'conversation', icon: IconChat },
  { id: 'memory', icon: IconMemory },
  { id: 'system', icon: IconPulse },
  { id: 'activity', icon: IconActivity },
  { id: 'control', icon: IconShield },
  { id: 'states', icon: IconPulse },
];

function Workspace() {
  const { section, t, settings, reducedMotionOS, coreState, settingsOpen, openSettings, closeSettings } =
    useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const Active = SECTION_COMPONENTS[section];
  const calm = settings.reduceMotion || reducedMotionOS;

  // Global shortcut: Esc closes settings; number keys jump between sections.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const index = Number(event.key);
      if (index >= 1 && index <= 7) {
        const mapped = ['command', 'conversation', 'memory', 'system', 'activity', 'control', 'states'][
          index - 1
        ] as SectionId;
        window.dispatchEvent(new CustomEvent('diako:navigate', { detail: mapped }));
      }
      if (event.key === 'Escape') closeSettings();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeSettings]);

  const aura = STATE_COLORS[coreState];

  return (
    <div className="relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden">
      {/* Native-feeling chrome; renders nothing in a plain browser. */}
      <TitleBar />
      <div className="relative flex min-h-0 w-full flex-1 overflow-hidden">
      {/* state-aware ambient light — a vignette tint, never a repaint of the UI */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden
        style={{
          background: `radial-gradient(ellipse 70% 55% at 50% 8%, ${aura.glow.replace('0.30', '0.10')}, transparent 62%)`,
          transition: 'background 1200ms ease',
        }}
      />
      <div className="hidden lg:flex">
        <Sidebar
          onOpenSettings={openSettings}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        />
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <TopBar />

        <main className="relative min-h-0 flex-1 px-3 pb-20 pt-3 md:px-4 lg:pb-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={section}
              initial={calm ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={calm ? { opacity: 0 } : { opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: calm ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="h-full min-h-0"
            >
              <Active />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* mobile section dock */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-jade-300/12 bg-void/85 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden"
          aria-label={t('nav.section')}
        >
          {MOBILE_NAV.map(({ id, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('diako:navigate', { detail: id }))}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 transition-colors',
                  active ? 'text-jade-200' : 'text-jade-100/45',
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="w-full truncate text-center text-[9px]">
                  {t(id === 'states' ? 'nav.statesShort' : (`nav.${id}` as const))}
                </span>
                {active && <span className="h-0.5 w-4 rounded-full bg-jade-300 shadow-[0_0_8px_1px_rgba(67,216,164,0.8)]" />}
              </button>
            );
          })}
        </nav>
      </div>

      <SettingsDrawer />
      <Toasts />
      </div>
    </div>
  );
}

/** Bridges keyboard/mobile-dock navigation events to the router context. */
function NavigationBridge({ children }: { children: React.ReactNode }) {
  const { navigate } = useApp();
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<SectionId>).detail;
      if (detail) navigate(detail);
    };
    window.addEventListener('diako:navigate', handler);
    return () => window.removeEventListener('diako:navigate', handler);
  }, [navigate]);
  return <>{children}</>;
}

export default function App() {
  const [booted, setBooted] = useState(() => {
    try {
      return sessionStorage.getItem('diako.booted') === '1';
    } catch {
      return false;
    }
  });

  const finishBoot = () => {
    try {
      sessionStorage.setItem('diako.booted', '1');
    } catch {
      /* ignore */
    }
    setBooted(true);
  };

  useEffect(() => {
    // remove the static first-paint shell now that React owns the screen
    document.getElementById('boot-static')?.remove();
  }, []);

  return (
    <NavigationBridge>
      <Background />
      <div className={cn('relative h-full w-full', !booted && 'pointer-events-none')}>
        <Workspace />
      </div>
      <AnimatePresence>{!booted && <BootSequence key="boot" onDone={finishBoot} />}</AnimatePresence>
    </NavigationBridge>
  );
}
