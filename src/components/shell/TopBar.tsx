import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../state/AppContext';
import { useSystem } from '../../state/SystemContext';
import { formatClock, formatDate, formatRelative } from '../../lib/format';
import { cn } from '../../lib/utils';
import { Badge, CoreStatusChip, Segmented, StatusDot } from '../ui/primitives';
import { IconBell, IconCheck, IconClose, IconGlobe, IconWarning } from '../ui/icons';
import { soundEngine } from '../../lib/sound';

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      {muted ? (
        <path d="m16 9.5 4 5m0-5-4 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          <path d="M18 6.5a7.5 7.5 0 0 1 0 11" opacity="0.55" />
        </>
      )}
    </svg>
  );
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function TopBar() {
  const { t, locale, setLocale, section, unreadCount, notifications, markAllRead, coreState, settings, updateSettings, soundReady } =
    useApp();
  const { alerting, telemetry } = useSystem();
  const now = useClock();
  const [notifOpen, setNotifOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const onClick = (event: MouseEvent) => {
      if (!popRef.current?.contains(event.target as Node)) setNotifOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [notifOpen]);

  const titleKey = `nav.${section === 'command' ? 'command' : section}` as const;

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-jade-300/10 bg-void/55 px-5 backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h1 className="truncate text-sm font-semibold tracking-wide text-jade-100">{t(titleKey)}</h1>
          <span className="micro-label hidden shrink-0 sm:block">/ DIAKO AI</span>
        </div>
        <span className="hidden h-4 w-px bg-jade-300/15 md:block" />
        <CoreStatusChip state={coreState} label={t(`core.${coreState}`)} size="sm" className="hidden md:inline-flex" />
        <div className="hidden items-center gap-3 md:flex">
          <span className="flex items-center gap-1.5 text-[11px] text-jade-100/50">
            <StatusDot tone="ok" />
            {t('common.online')}
          </span>
          <span className="hidden items-center gap-1.5 text-[11px] text-jade-100/45 lg:flex">
            <span className="micro-label">{t('sys.cpu')}</span>
            <span className="num text-jade-200/80">{Math.round(telemetry.cpu)}%</span>
          </span>
          <span className="hidden items-center gap-1.5 text-[11px] text-jade-100/45 xl:flex">
            <span className="micro-label">{t('sys.gpu')}</span>
            <span className="num text-jade-200/80">{Math.round(telemetry.gpu)}%</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <AnimatePresence>
          {alerting && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="hidden items-center gap-1.5 rounded-md border border-ember/30 bg-ember/10 px-2 py-1 font-display text-[9px] uppercase tracking-[0.16em] text-ember sm:flex"
            >
              <IconWarning className="h-3 w-3" />
              {t('sys.alert')}
            </motion.div>
          )}
        </AnimatePresence>

        <Segmented
          aria-label={t('settings.language')}
          value={locale}
          onChange={(next) => setLocale(next as 'fa' | 'en')}
          options={[
            { value: 'fa', label: 'فا' },
            { value: 'en', label: 'EN' },
          ]}
        />

        <div className="hidden items-center gap-1.5 rounded-md border border-jade-300/10 bg-black/25 px-2 py-1 text-[11px] text-jade-100/50 sm:flex">
          <IconGlobe className="h-3.5 w-3.5 text-jade-300/60" />
          <span>{formatDate(now, locale, false)}</span>
          <span className="mx-1 h-3 w-px bg-jade-300/15" />
          <span className="num text-jade-100/80">{formatClock(now, locale)}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !settings.sound;
            updateSettings({ sound: next });
            if (next) {
              void soundEngine.unlock().then(() => soundEngine.play('listening'));
            }
          }}
          aria-pressed={settings.sound}
          aria-label={`${t('settings.sound')} — ${settings.sound ? t('common.enabled') : t('common.disabled')}`}
          title={`${t('settings.sound')} — ${settings.sound ? t('common.enabled') : t('common.disabled')}`}
          className={cn(
            'relative grid h-8 w-8 place-items-center rounded-md border transition-colors',
            settings.sound
              ? 'border-jade-300/25 bg-jade-300/8 text-jade-200 hover:border-jade-300/45'
              : 'border-jade-300/12 bg-black/25 text-jade-100/35 hover:text-jade-100/70',
          )}
        >
          <SoundIcon muted={!settings.sound} />
          {settings.sound && soundReady && (
            <span className="absolute -end-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-jade-300 shadow-[0_0_6px_1px_rgba(64,214,160,0.8)]" />
          )}
        </button>

        <div className="relative" ref={popRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-expanded={notifOpen}
            aria-label={t('notif.title')}
            className={cn(
              'relative grid h-8 w-8 place-items-center rounded-md border transition-colors',
              notifOpen
                ? 'border-jade-300/40 bg-jade-300/10 text-jade-100'
                : 'border-jade-300/12 bg-black/25 text-jade-100/55 hover:border-jade-300/30 hover:text-jade-100',
            )}
          >
            <IconBell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-jade-300 px-1 text-[9px] font-bold text-void">
                {new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-GB').format(unreadCount)}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="glass absolute end-0 top-11 w-[340px] overflow-hidden rounded-xl"
                role="dialog"
                aria-label={t('notif.title')}
              >
                <div className="flex items-center justify-between border-b border-jade-300/10 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-[10px] uppercase tracking-[0.2em] text-jade-100/80">
                      {t('notif.title')}
                    </span>
                    {unreadCount > 0 && <Badge tone="ok">{t('notif.unread', { n: unreadCount })}</Badge>}
                  </div>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-[10px] text-jade-300/70 hover:text-jade-200"
                  >
                    <IconCheck className="h-3 w-3" />
                    {t('notif.markAll')}
                  </button>
                </div>
                <ul className="max-h-[320px] overflow-y-auto">
                  {notifications.slice(0, 6).map((n) => (
                    <li
                      key={n.id}
                      className={cn(
                        'flex gap-2.5 border-b border-jade-300/5 px-4 py-2.5 last:border-0',
                        !n.read && 'bg-jade-300/5',
                      )}
                    >
                      <StatusDot
                        tone={n.tone === 'warn' ? 'warn' : n.tone === 'success' ? 'ok' : 'idle'}
                        pulse={!n.read}
                        className="mt-1.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-jade-100/85">{t(n.titleKey)}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-jade-100/40">{t(n.bodyKey)}</p>
                        <p className="mt-1 text-[10px] text-jade-100/45">
                          {formatRelative(new Date(n.time), locale, now)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-jade-300/10 px-4 py-2 text-[10px] text-jade-100/45">
                  {t('common.demoNotice')}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export function Toasts() {
  const { toasts, dismissToast, t } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-24 end-6 z-[80] flex w-[300px] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 24, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.97 }}
            className={cn(
              'glass pointer-events-auto flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs',
              toast.tone === 'warn' ? 'border-ember/30' : 'border-jade-300/25',
            )}
          >
            <span className="mt-0.5">
              {toast.tone === 'warn' ? (
                <IconWarning className="h-4 w-4 text-ember" />
              ) : (
                <IconCheck className="h-4 w-4 text-jade-300" />
              )}
            </span>
            <p className="flex-1 leading-relaxed text-jade-100/80">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-jade-100/40 hover:text-jade-100"
              aria-label={t('common.close')}
            >
              <IconClose className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
