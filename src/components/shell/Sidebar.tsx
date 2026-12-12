import { motion } from 'motion/react';
import { useApp, type SectionId } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import {
  IconActivity,
  IconChat,
  IconCommand,
  IconMemory,
  IconPulse,
  IconSettings,
  IconShield,
} from '../ui/icons';
import { StatusDot } from '../ui/primitives';
import { IconChevron } from '../ui/icons';
import { useSystem } from '../../state/SystemContext';

const items: Array<{ id: SectionId; key: Parameters<ReturnType<typeof useApp>['t']>[0]; icon: typeof IconCommand }> = [
  { id: 'command', key: 'nav.command', icon: IconCommand },
  { id: 'conversation', key: 'nav.conversation', icon: IconChat },
  { id: 'memory', key: 'nav.memory', icon: IconMemory },
  { id: 'system', key: 'nav.system', icon: IconPulse },
  { id: 'activity', key: 'nav.activity', icon: IconActivity },
  { id: 'control', key: 'nav.control', icon: IconShield },
  { id: 'states', key: 'nav.states', icon: IconPulse },
];

export function Sidebar({
  onOpenSettings,
  collapsed,
  onToggleCollapse,
}: {
  onOpenSettings: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const { t, section, navigate, unreadCount, emergencyStop, locale } = useApp();
  const { alerting } = useSystem();

  return (
    <aside
      className={cn(
        'relative z-20 flex h-full shrink-0 flex-col border-e border-jade-300/10 bg-[linear-gradient(180deg,rgba(4,20,15,0.72),rgba(2,7,6,0.9))] backdrop-blur-xl transition-[width] duration-300 ease-out',
        collapsed ? 'w-[74px]' : 'w-[248px]',
      )}
    >
      {/* identity */}
      <div className={cn('relative pb-5 pt-6', collapsed ? 'px-3' : 'px-5')}>
        <button
          type="button"
          onClick={() => navigate('command')}
          className="group flex w-full items-center gap-3 text-start"
          aria-label={t('app.name')}
        >
          <span className="relative grid h-11 w-11 shrink-0 place-items-center">
            <svg viewBox="0 0 48 48" className="h-11 w-11">
              <defs>
                <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#b8ffe4" />
                  <stop offset="55%" stopColor="#43d8a4" />
                  <stop offset="100%" stopColor="#0c6b50" />
                </linearGradient>
              </defs>
              <path
                d="M24 3 42 13v22L24 45 6 35V13z"
                fill="none"
                stroke="url(#logo-g)"
                strokeWidth="1.4"
                opacity="0.9"
              />
              <path d="M24 3v42M6 13l36 22M42 13 6 35" stroke="url(#logo-g)" strokeWidth="0.5" opacity="0.35" />
              <circle cx="24" cy="24" r="6.4" fill="rgba(92,242,192,0.16)" stroke="#b8ffe4" strokeWidth="1" />
              <circle cx="24" cy="24" r="2.1" fill="#eafff6">
                <animate attributeName="opacity" values="1;0.45;1" dur="3.4s" repeatCount="indefinite" />
              </circle>
            </svg>
            <span className="absolute inset-0 rounded-full bg-jade-300/20 blur-xl transition-opacity group-hover:opacity-80" />
          </span>
          <span className={cn('min-w-0 transition-opacity duration-200', collapsed && 'hidden')}>
            <span
              className="block font-display wordmark text-[15px] font-bold leading-none text-jade-100 text-glow"
              style={{ letterSpacing: '0.26em' }}
            >
              DIAKO
            </span>
            <span className="mt-1 block font-display text-[9px] tracking-[0.3em] text-jade-300/45">
              {t('app.tagline')}
            </span>
          </span>
        </button>
      </div>

      <div className="mx-5 h-px bg-gradient-to-r from-jade-300/25 via-jade-300/5 to-transparent" />

      <nav className="mt-4 flex-1 overflow-y-auto px-3" aria-label={t('nav.section')}>
        <p className="micro-label mb-2 px-2">{t('nav.section')}</p>
        <ul className="space-y-1">
          {items.map((item) => {
            const active = section === item.id;
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  title={collapsed ? t(item.key) : undefined}
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex w-full items-center gap-3 rounded-lg py-2.5 text-start transition-colors duration-200',
                    collapsed ? 'justify-center px-2' : 'px-2.5',
                    active
                      ? 'text-jade-100'
                      : 'text-jade-100/45 hover:bg-jade-300/5 hover:text-jade-100/80',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg border border-jade-300/25 bg-[linear-gradient(90deg,rgba(67,216,164,0.16),rgba(67,216,164,0.03))] shadow-[inset_0_1px_0_rgba(184,255,228,0.1),0_0_24px_-12px_rgba(67,216,164,0.6)]"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    />
                  )}
                  <span
                    className={cn(
                      'absolute inset-y-2 w-px bg-jade-200/80 transition-opacity',
                      active ? 'opacity-100' : 'opacity-0',
                      'start-0',
                    )}
                    style={{ boxShadow: '0 0 10px 1px rgba(127,245,204,0.7)' }}
                  />
                  <Icon
                    className={cn(
                      'relative h-[18px] w-[18px] transition-colors',
                      active ? 'text-jade-200' : 'text-jade-300/50 group-hover:text-jade-300/80',
                    )}
                  />
                  <span className={cn('relative flex-1 truncate text-[13px] font-medium', collapsed && 'hidden')}>
                    {t(item.key)}
                  </span>
                  {item.id === 'conversation' && unreadCount > 0 && !collapsed && (
                    <span className="num relative rounded-full bg-jade-300/15 px-1.5 text-[10px] text-jade-200">
                      {unreadCount}
                    </span>
                  )}
                  {collapsed && (item.id === 'control' && emergencyStop) && (
                    <span className="absolute end-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-alarm" />
                  )}
                  {collapsed && (item.id === 'system' && alerting) && (
                    <span className="absolute end-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-ember" />
                  )}
                  {!collapsed && item.id === 'control' && emergencyStop && <StatusDot tone="alert" />}
                  {!collapsed && item.id === 'system' && alerting && <StatusDot tone="warn" />}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-2 px-3 pb-3">
        <div className={cn('relative overflow-hidden rounded-lg border border-jade-300/12 bg-black/30 p-3', collapsed && 'hidden')}>
          <div className="flex items-center justify-between">
            <span className="micro-label">{t('cc.heartbeat')}</span>
            <StatusDot tone={emergencyStop ? 'alert' : 'ok'} />
          </div>
          <div className="mt-2 flex h-8 items-end gap-[3px]" aria-hidden>
            {Array.from({ length: 22 }).map((_, i) => (
              <span
                key={i}
                className="flex-1 rounded-sm bg-gradient-to-t from-jade-600/40 to-jade-300/80"
                style={{
                  height: `${28 + Math.sin(i * 0.9) * 22 + (i % 5) * 7}%`,
                  animation: `pulse-dot ${2 + (i % 6) * 0.35}s ease-in-out ${i * 0.08}s infinite`,
                }}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          title={collapsed ? t('nav.settings') : undefined}
          className={cn(
            'mt-2 flex w-full items-center gap-3 rounded-lg py-2.5 text-jade-100/45 transition-colors hover:bg-jade-300/5 hover:text-jade-100/80',
            collapsed ? 'justify-center px-2' : 'px-2.5',
          )}
        >
          <IconSettings className="h-[18px] w-[18px]" />
          <span className={cn('text-[13px]', collapsed && 'hidden')}>{t('nav.settings')}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
          title={collapsed ? t('nav.expand') : t('nav.collapse')}
          className={cn(
            'mt-1 flex w-full items-center gap-3 rounded-lg py-2 text-jade-100/30 transition-colors hover:bg-jade-300/5 hover:text-jade-100/70',
            collapsed ? 'justify-center px-2' : 'px-2.5',
          )}
        >
          <IconChevron className={cn('h-4 w-4 transition-transform duration-300', collapsed ? 'rtl:rotate-0 rotate-180' : 'rtl:rotate-180')} />
          <span className={cn('text-[12px]', collapsed && 'hidden')}>{t('nav.collapse')}</span>
        </button>

        <div className="mt-2 flex items-center justify-between px-2.5 text-[10px] text-jade-100/45">
          <span className="num">{t('app.version')}</span>
          <span>{t('app.classification')}</span>
        </div>
      </div>
    </aside>
  );
}
