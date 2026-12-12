import { motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { useSystem } from '../state/SystemContext';
import { JadeCore } from '../components/core/JadeCore';
import { CoreHud } from '../components/core/CoreHud';
import { CommandDock } from '../components/shell/CommandDock';
import { Badge, HudButton, Panel, PanelHeader, StatusDot } from '../components/ui/primitives';
import { formatNumber, formatPercent, formatTime } from '../lib/format';
import { cn } from '../lib/utils';
import { routines, seedActivity } from '../data/demoData';
import { IconArrow, IconCheck, IconMemory, IconPulse, IconShield, IconWave } from '../components/ui/icons';
import { useChat } from '../state/ChatContext';
import { useMemory } from '../state/MemoryContext';
import { STATE_COLORS } from '../lib/stateColors';

export function CommandCenter() {
  const { t, locale, coreState, setCoreState, navigate, emergencyStop, setEmergencyStop, toast, settings } =
    useApp();
  const { telemetry, uptimeSeconds } = useSystem();
  const { send } = useChat();
  const { notes } = useMemory();
  const recent = seedActivity.slice(0, 3);
  const color = STATE_COLORS[coreState];
  const calm = settings.reduceMotion;

  const uptime = (() => {
    const h = Math.floor(uptimeSeconds / 3600);
    const m = Math.floor((uptimeSeconds % 3600) / 60);
    return locale === 'fa'
      ? `${formatNumber(h, locale)}:${formatNumber(m, locale).padStart(2, '۰')}`
      : `${h}:${String(m).padStart(2, '0')}`;
  })();

  const quickActions = [
    { key: 'cc.quick.day' as const, icon: <IconPulse className="h-4 w-4" />, action: () => send(t('cc.quick.day')) },
    { key: 'cc.quick.memory' as const, icon: <IconMemory className="h-4 w-4" />, action: () => navigate('memory') },
    { key: 'cc.quick.system' as const, icon: <IconWave className="h-4 w-4" />, action: () => navigate('system') },
    {
      key: 'cc.quick.protect' as const,
      icon: <IconShield className="h-4 w-4" />,
      action: () => {
        const next = !emergencyStop;
        setEmergencyStop(next);
        setCoreState(next ? 'WARNING' : 'IDLE');
        toast(next ? t('ctrl.killActive') : t('ctrl.resume'), next ? 'warn' : 'success');
      },
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* ============================= HERO ============================= */}
      <section
        className="relative flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-2xl border bg-void/25"
        style={{
          borderColor: 'rgba(67,216,164,0.10)',
          boxShadow: `inset 0 0 140px -40px ${color.glow}, inset 0 1px 0 rgba(184,255,228,0.05)`,
          transition: 'box-shadow 900ms ease',
        }}
      >
        {/* the intelligence */}
        <div className="absolute inset-0">
          <JadeCore interactive />
        </div>

        {/* a whisper of the state colour at the stage edge (never a wash) */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
          style={{
            background: `linear-gradient(180deg, transparent, ${STATE_COLORS[coreState].glow.replace('0.30', '0.10')})`,
            transition: 'background 900ms ease',
          }}
        />

        {/* headline: start side, above the core's shoulder */}
        <div className="pointer-events-none absolute start-5 top-14 z-[5] hidden max-w-[290px] sm:block lg:start-7 lg:top-16">
          <motion.div
            initial={calm ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="flex items-center gap-2 text-[10px] text-jade-300/55">
              <span className="h-px w-5 bg-jade-300/40" />
              {t('cc.heroTag')}
            </p>
            <h2
              className="mt-2.5 text-[24px] font-semibold leading-[1.35] text-jade-50 lg:text-[27px]"
              style={{ textShadow: '0 0 34px rgba(64,214,160,0.20)' }}
            >
              {t('cc.heroTitle')}
            </h2>
            <p className="mt-2 max-w-[250px] text-[12px] leading-[1.9] text-jade-100/45">{t('cc.heroSub')}</p>
          </motion.div>
        </div>

        {/* stage footer: state identity + uptime, without clutter */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-[5] flex justify-center px-4">
          <div className="flex items-center gap-2.5 rounded-full border border-jade-300/10 bg-void/55 px-3 py-1.5 backdrop-blur-md">
            <StatusDot tone={coreState === 'WARNING' ? 'alert' : 'ok'} pulse={!calm} />
            <span className="text-[10px] text-jade-100/55">{t('cc.statusLive')}</span>
            <span className="h-2 w-px bg-jade-300/20" />
            <span className="text-[10px] text-jade-100/40">
              {t('core.uptime')} <span className="num text-jade-200/75">{uptime}</span>
            </span>
          </div>
        </div>

        <CoreHud />
      </section>

      {/* ============================= COMMAND DOCK ============================= */}
      <section className="relative shrink-0" aria-label={t('cc.askTitle')}>
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[10px] text-jade-100/40">{t('cc.askTitle')}</span>
          <span className="hidden items-center gap-1.5 text-[10px] text-jade-100/30 sm:flex">
            <span className="h-1 w-1 rounded-full bg-jade-300/50" />
            {t('dock.demo')}
          </span>
        </div>
        <CommandDock />
      </section>

      {/* ============================= QUICK ACTIONS ============================= */}
      <div className="grid shrink-0 grid-cols-2 gap-2 md:grid-cols-4">
        {quickActions.map(({ key, icon, action }) => (
          <HudButton
            key={key}
            variant="outline"
            onClick={action}
            className="group justify-start gap-2.5 bg-void/40 py-2.5 transition-colors hover:bg-jade-300/8"
            icon={<span className="text-jade-300/70 transition-colors group-hover:text-jade-200">{icon}</span>}
          >
            <span className="truncate text-[12px]">{t(key)}</span>
          </HudButton>
        ))}
      </div>

      {/* ============================= TELEMETRY STRIP ============================= */}
      <div className="grid min-h-0 shrink-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
        {/* intent — the "what is it doing" card */}
        <Panel className="xl:col-span-3" glow={false}>
          <PanelHeader
            title={t('cc.intent')}
            action={<Badge tone={emergencyStop ? 'alert' : 'ok'}>{emergencyStop ? t('core.WARNING') : t('common.online')}</Badge>}
          />
          <div className="px-4 pb-4">
            <p className="text-[13px] leading-[1.85] text-jade-100/80">{t('cc.intentValue')}</p>
            <dl className="mt-3 space-y-1.5 text-[11px]">
              <Row label={t('cc.presence')} value={t('cc.presenceValue')} />
              <Row label={t('cc.session')} value={t('cc.sessionValue')} />
              <Row label={t('cc.mode')} value={t('cc.modeValue')} />
            </dl>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <MiniStat label={t('cc.load')} value={formatPercent(telemetry.cpu, locale)} />
              <MiniStat label={t('sys.ram')} value={formatNumber(telemetry.ramUsedGb, locale, 1)} unit="GB" />
              <MiniStat label={t('mem.total')} value={formatNumber(notes.length, locale)} />
            </div>
          </div>
        </Panel>

        {/* queue — calmer than before: no decorative bars competing with the core */}
        <Panel className="xl:col-span-4">
          <PanelHeader
            title={t('cc.queue')}
            action={<Badge tone={emergencyStop ? 'warn' : 'dim'}>{emergencyStop ? t('common.paused') : t('common.standby')}</Badge>}
          />
          <div className="flex h-[calc(100%-2.5rem)] flex-col justify-between px-4 pb-3">
            <div className="flex items-center gap-3 rounded-lg border border-jade-300/8 bg-black/20 px-3 py-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-jade-300/20 bg-jade-300/8 text-jade-200">
                <IconCheck className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] text-jade-100/75">{t('cc.queueEmpty')}</p>
                <p className="text-[10px] text-jade-100/40">{t('common.demo')}</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-end justify-between border-t border-jade-300/8 pt-2.5">
              <div>
                <p className="text-[10px] text-jade-100/40">{t('core.integrity')}</p>
                <p className="num mt-0.5 text-[20px] leading-none text-jade-100/90">
                  99.2<span className="text-[11px] text-jade-100/40">%</span>
                </p>
              </div>
              <div className="flex items-end gap-[3px]" aria-hidden>
                {Array.from({ length: 14 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-[3px] rounded-sm"
                    style={{
                      height: `${6 + Math.abs(Math.sin(i * 0.8)) * 22}px`,
                      background: color.text,
                      opacity: 0.25 + ((i * 7) % 5) * 0.1,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </Panel>

        {/* routines */}
        <Panel className="hidden xl:col-span-3 xl:block">
          <PanelHeader title={t('cc.routines')} action={<Badge tone="dim">{t('common.demo')}</Badge>} />
          <ul className="px-2 pb-2">
            {routines.map((routine) => (
              <li key={routine.id} className="flex items-center gap-2 rounded-md px-2.5 py-2 hover:bg-jade-300/5">
                <IconPulse className={cn('h-3.5 w-3.5 shrink-0', routine.active ? 'text-jade-300/70' : 'text-jade-100/40')} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] text-jade-100/80">{locale === 'fa' ? routine.title.fa : routine.title.en}</p>
                  <p className="num text-[10px] text-jade-100/40">{locale === 'fa' ? routine.schedule.fa : routine.schedule.en}</p>
                </div>
                <StatusDot tone={routine.active ? 'ok' : 'idle'} pulse={routine.active} />
              </li>
            ))}
          </ul>
        </Panel>

        {/* recents */}
        <Panel className="hidden xl:col-span-2 xl:block">
          <PanelHeader title={t('cc.recent')} />
          <ul className="px-2 pb-1">
            {recent.map((item) => (
              <li key={item.id} className="flex items-start gap-2 rounded px-2 py-1.5">
                <span
                  className={cn(
                    'mt-1.5 h-1 w-1 shrink-0 rounded-full',
                    item.status === 'pending' ? 'bg-ember' : item.status === 'failed' ? 'bg-alarm' : 'bg-jade-300/60',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[11px] leading-snug text-jade-100/65">{t(item.titleKey)}</p>
                  <p className="num text-[9px] text-jade-100/35">{formatTime(new Date(item.time), locale)}</p>
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => navigate('activity')}
            className="flex w-full items-center justify-between border-t border-jade-300/8 px-3 py-2 text-[10px] text-jade-300/60 transition-colors hover:text-jade-200"
          >
            {t('cc.viewAll')}
            <IconArrow className="h-3 w-3 rtl:-scale-x-100" />
          </button>
        </Panel>
      </div>

      {/* accessibility: the stage announces state changes */}
      <span className="sr-only" aria-live="polite">
        {t('core.stateLabel')}: {t(`core.${coreState}`)}
      </span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="truncate text-jade-100/40">{label}</dt>
      <dd className="truncate text-jade-200/85">{value}</dd>
    </div>
  );
}

function MiniStat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-jade-300/8 bg-black/25 px-2 py-1.5">
      <p className="micro-label truncate !text-[9px]">{label}</p>
      <p className="num mt-0.5 text-[13px] text-jade-200/90">
        {value}
        {unit ? <span className="ms-1 text-[9px] text-jade-100/40">{unit}</span> : null}
      </p>
    </div>
  );
}
