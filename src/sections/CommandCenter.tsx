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

export function CommandCenter() {
  const { t, locale, coreState, setCoreState, navigate, emergencyStop, setEmergencyStop, toast } = useApp();
  const { telemetry } = useSystem();
  const { send } = useChat();
  const { notes } = useMemory();
  const recent = seedActivity.slice(0, 4);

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
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      {/* ---------------- hero stage ---------------- */}
      <section className="relative flex min-h-[300px] flex-1 overflow-hidden rounded-xl border border-jade-300/10 bg-void/30">
        <div className="absolute inset-0">
          <JadeCore interactive />
        </div>

        {/* frame brackets (logical / RTL-aware) */}
        <span className="pointer-events-none absolute inset-x-2 top-2 flex justify-between" aria-hidden>
          <span className="h-3 w-px bg-jade-300/30" />
          <span className="h-3 w-px bg-jade-300/30" />
        </span>
        <span className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-between" aria-hidden>
          <span className="h-3 w-px bg-jade-300/30" />
          <span className="h-3 w-px bg-jade-300/30" />
        </span>

        <CoreHud />

      </section>

      {/* ---------------- command dock ---------------- */}
      <CommandDock />

      {/* ---------------- quick commands ---------------- */}
      <div className="grid shrink-0 grid-cols-2 gap-2 md:grid-cols-4">
        {quickActions.map(({ key, icon, action }) => (
          <HudButton
            key={key}
            variant="outline"
            onClick={action}
            className="justify-start gap-2.5 py-2"
            icon={<span className="text-jade-300/70">{icon}</span>}
          >
            <span className="truncate text-[11px]">{t(key)}</span>
          </HudButton>
        ))}
      </div>

      {/* ---------------- lower telemetry grid ---------------- */}
      <div className="grid min-h-0 shrink-0 grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-12">
        <Panel className="xl:col-span-3">
          <PanelHeader
            title={t('cc.intent')}
            action={<Badge tone={emergencyStop ? 'alert' : 'ok'}>{emergencyStop ? t('core.WARNING') : t('common.online')}</Badge>}
          />
          <div className="px-4 pb-4">
            <p className="text-[12.5px] leading-relaxed text-jade-100/80">{t('cc.intentValue')}</p>
            <dl className="mt-2.5 space-y-1.5 text-[11px]">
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

        <Panel className="xl:col-span-4">
          <PanelHeader
            title={t('cc.queue')}
            action={<Badge tone={emergencyStop ? 'warn' : 'dim'}>{emergencyStop ? t('common.paused') : t('common.standby')}</Badge>}
          />
          <div className="px-4 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-md border border-jade-300/20 bg-jade-300/8 text-jade-200">
                <IconCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[12px] text-jade-100/70">{t('cc.queueEmpty')}</p>
                <p className="text-[10px] text-jade-100/45">{t('common.demo')}</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-md border border-jade-300/8 bg-black/25 px-2.5 py-2">
                <p className="micro-label !text-[8px]">{t('cc.heartbeat')}</p>
                <div className="mt-1.5 flex h-5 items-end gap-[2px]" aria-hidden>
                  {Array.from({ length: 18 }).map((_, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-sm bg-gradient-to-t from-jade-600/50 to-jade-300/80"
                      style={{ height: `${20 + Math.abs(Math.sin(i * 0.7)) * 70}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="rounded-md border border-jade-300/8 bg-black/25 px-2.5 py-2">
                <p className="micro-label !text-[8px]">{t('core.integrity')}</p>
                <p className="num mt-1 text-[24px] leading-none text-jade-100/90">
                  99.2<span className="text-[11px] text-jade-100/45">%</span>
                </p>
                <div className="mt-1.5 h-px w-full bg-white/8">
                  <div className="h-full w-[99.2%] bg-gradient-to-r from-jade-500 to-jade-200" />
                </div>
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="hidden xl:col-span-3 xl:block">
          <PanelHeader title={t('cc.routines')} action={<Badge tone="dim">{t('common.demo')}</Badge>} />
          <ul className="px-2 pb-2">
            {routines.map((routine) => (
              <li key={routine.id} className="flex items-center gap-2 rounded-md px-2.5 py-1.5 hover:bg-jade-300/5">
                <IconPulse className={cn('h-3.5 w-3.5 shrink-0', routine.active ? 'text-jade-300/70' : 'text-jade-100/40')} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] text-jade-100/75">
                    {locale === 'fa' ? routine.title.fa : routine.title.en}
                  </p>
                  <p className="num text-[9px] text-jade-100/45">
                    {locale === 'fa' ? routine.schedule.fa : routine.schedule.en}
                  </p>
                </div>
                <StatusDot tone={routine.active ? 'ok' : 'idle'} pulse={routine.active} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="hidden xl:col-span-2 xl:block">
          <PanelHeader title={t('cc.recent')} />
          <ul className="px-2 pb-1">
            {recent.map((item) => (
              <li key={item.id} className="flex items-start gap-2 rounded px-2 py-1.5">
                <span
                  className={cn(
                    'mt-1 h-1 w-1 shrink-0 rounded-full',
                    item.status === 'pending' ? 'bg-ember' : item.status === 'failed' ? 'bg-alarm' : 'bg-jade-300/60',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] text-jade-100/60">{t(item.titleKey)}</p>
                  <p className="num text-[8.5px] text-jade-100/40">{formatTime(new Date(item.time), locale)}</p>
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

      {/* accessibility: the stage communicates state changes to screen readers */}
      <span className="sr-only" aria-live="polite">
        {t('core.stateLabel')}: {t(`core.${coreState}`)}
      </span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="truncate text-jade-100/45">{label}</dt>
      <dd className="truncate text-jade-200/85">{value}</dd>
    </div>
  );
}

function MiniStat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-jade-300/8 bg-black/25 px-2 py-1.5">
      <p className="micro-label truncate !text-[8px]">{label}</p>
      <p className="num mt-0.5 text-[12px] text-jade-200/90">
        {value}
        {unit ? <span className="ms-1 text-[8px] text-jade-100/40">{unit}</span> : null}
      </p>
    </div>
  );
}
