import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { seedActivity, type ActivityEvent, type ActivityStatus, type ActivityType } from '../data/demoData';
import { formatNumber, formatRelative } from '../lib/format';
import { cn } from '../lib/utils';
import { Badge, HudButton, Panel, StatusDot } from '../components/ui/primitives';
import {
  IconActivity,
  IconCheck,
  IconClose,
  IconDownload,
  IconFilter,
  IconMemory,
  IconPulse,
  IconSearch,
  IconShield,
  IconWave,
} from '../components/ui/icons';
import type { MessageKey } from '../i18n/dictionary';

const TYPE_META: Record<ActivityType, { icon: typeof IconPulse; color: string; key: MessageKey }> = {
  command: { icon: IconActivity, color: 'text-jade-200', key: 'act.type.command' },
  memory: { icon: IconMemory, color: 'text-jade-300', key: 'act.type.memory' },
  system: { icon: IconPulse, color: 'text-jade-100/80', key: 'act.type.system' },
  voice: { icon: IconWave, color: 'text-jade-200/80', key: 'act.type.voice' },
  security: { icon: IconShield, color: 'text-ember', key: 'act.type.security' },
};

const STATUS_META: Record<ActivityStatus, { tone: 'ok' | 'warn' | 'alert' | 'dim'; key: MessageKey }> = {
  done: { tone: 'ok', key: 'act.status.done' },
  running: { tone: 'ok', key: 'act.status.running' },
  pending: { tone: 'warn', key: 'act.status.pending' },
  failed: { tone: 'alert', key: 'act.status.failed' },
};

const FILTERS: Array<{ id: ActivityType | 'all'; key: MessageKey }> = [
  { id: 'all', key: 'act.all' },
  { id: 'command', key: 'act.type.command' },
  { id: 'memory', key: 'act.type.memory' },
  { id: 'system', key: 'act.type.system' },
  { id: 'voice', key: 'act.type.voice' },
  { id: 'security', key: 'act.type.security' },
];

export function Activity() {
  const { t, locale, toast, playSound } = useApp();
  const [events, setEvents] = useState<ActivityEvent[]>(seedActivity);
  const [filter, setFilter] = useState<ActivityType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((event) => (filter === 'all' ? true : event.type === filter))
      .filter((event) => (q ? t(event.titleKey).toLowerCase().includes(q) : true))
      .sort((a, b) => b.time - a.time);
  }, [events, filter, query, t]);

  const grouped = useMemo(() => {
    const now = Date.now();
    const day = 86_400_000;
    return {
      today: filtered.filter((event) => now - event.time < day),
      earlier: filtered.filter((event) => now - event.time >= day),
    };
  }, [filtered]);

  const resolve = (id: string, status: ActivityStatus) => {
    setEvents((prev) => prev.map((event) => (event.id === id ? { ...event, status } : event)));
    if (status === 'done') playSound('success');
    toast(status === 'done' ? t('act.approved') : t('common.cancel'), status === 'done' ? 'success' : 'info');
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-jade-100/40" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('act.search')}
            aria-label={t('act.search')}
            dir="auto"
            className="w-full rounded-lg border border-jade-300/12 bg-black/30 py-2 pe-3 ps-8 text-[12px] text-jade-100 placeholder:text-jade-100/45 focus:border-jade-300/35 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-jade-300/10 bg-black/25 p-0.5">
          <span className="px-1.5 text-jade-100/45">
            <IconFilter className="h-3.5 w-3.5" />
          </span>
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] transition-colors',
                filter === item.id ? 'bg-jade-300/15 text-jade-100' : 'text-jade-100/40 hover:text-jade-100/75',
              )}
            >
              {t(item.key)}
            </button>
          ))}
        </div>
        <HudButton
          variant="outline"
          size="sm"
          icon={<IconDownload className="h-3.5 w-3.5" />}
          onClick={() => toast(t('act.exported'), 'info')}
        >
          {t('act.export')}
        </HudButton>
      </div>

      <Panel className="flex min-h-0 flex-1 flex-col overflow-hidden" corners={false}>
        <div className="flex items-center justify-between border-b border-jade-300/8 px-4 py-2">
          <span className="micro-label">{t('act.title')}</span>
          <Badge tone="dim">{t('act.count', { n: formatNumber(filtered.length, locale) })}</Badge>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-6 py-10 text-center text-[12px] text-jade-100/40">{t('act.empty')}</p>
          ) : (
            <div className="relative px-3 py-3">
              {/* vertical timeline spine */}
              <span className="absolute inset-y-5 start-[26px] w-px bg-gradient-to-b from-jade-300/25 via-jade-300/10 to-transparent" aria-hidden />
              <SectionLabel label={t('act.today')} count={grouped.today.length} />
              {grouped.today.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  expanded={expanded === event.id}
                  onToggle={() => setExpanded(expanded === event.id ? null : event.id)}
                  onResolve={resolve}
                />
              ))}
              {grouped.earlier.length > 0 && <SectionLabel label={t('act.yesterday')} count={grouped.earlier.length} />}
              {grouped.earlier.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  expanded={expanded === event.id}
                  onToggle={() => setExpanded(expanded === event.id ? null : event.id)}
                  onResolve={resolve}
                />
              ))}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

function SectionLabel({ label, count }: { label: string; count: number }) {
  return (
    <div className="relative z-10 mb-1.5 mt-2 flex items-center gap-2 ps-1">
      <span className="rounded bg-void px-1.5 font-display text-[9px] uppercase tracking-[0.22em] text-jade-100/45">
        {label} · {count}
      </span>
    </div>
  );
}

function EventRow({
  event,
  expanded,
  onToggle,
  onResolve,
}: {
  event: ActivityEvent;
  expanded: boolean;
  onToggle: () => void;
  onResolve: (id: string, status: ActivityStatus) => void;
}) {
  const { t, locale } = useApp();
  const meta = TYPE_META[event.type];
  const status = STATUS_META[event.status];
  const Icon = meta.icon;

  return (
    <motion.div layout className="relative z-10 mb-1.5">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={cn(
          'group flex w-full items-start gap-3 rounded-lg border px-2.5 py-2.5 text-start transition-colors',
          expanded
            ? 'border-jade-300/30 bg-jade-300/5'
            : 'border-transparent hover:border-jade-300/12 hover:bg-white/5',
        )}
      >
        <span className="relative mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-jade-300/15 bg-void/80">
          <Icon className={cn('h-3.5 w-3.5', meta.color)} />
          {event.status === 'running' && (
            <span className="absolute -end-0.5 -top-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-jade-300" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[12px] text-jade-100/80">{t(event.titleKey)}</p>
            <span className="font-display text-[9px] uppercase tracking-[0.16em] text-jade-100/45">{t(meta.key)}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-jade-100/40">
            <span>{formatRelative(new Date(event.time), locale)}</span>
            {event.durationMs > 0 && (
              <span className="num">
                {t('act.duration')} {(event.durationMs / 1000).toFixed(1)}s
              </span>
            )}
            <span className="num">· {t('act.steps', { n: event.steps })}</span>
          </div>
        </div>
        <Badge tone={status.tone} className="mt-0.5 shrink-0">
          {event.status === 'running' && <StatusDot tone="ok" className="!h-1 !w-1" />}
          {t(status.key)}
        </Badge>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="ms-12 me-2 mb-1 rounded-md border border-jade-300/10 bg-black/30 p-2.5">
              <p className="micro-label">{t('act.detail')}</p>
              <ol className="mt-1.5 space-y-1">
                {Array.from({ length: Math.min(event.steps, 5) }).map((_, index) => (
                  <li key={index} className="flex items-center gap-2 text-[10px] text-jade-100/40">
                    <span className="num text-jade-300/50">0{index + 1}</span>
                    <span className="h-px flex-1 bg-jade-300/10" />
                    <span>
                      {event.status === 'failed' && index === event.steps - 1
                        ? t('act.status.failed')
                        : event.status === 'pending' && index === event.steps - 1
                          ? t('act.status.pending')
                          : t('act.status.done')}
                    </span>
                  </li>
                ))}
              </ol>
              {event.status === 'pending' && (
                <div className="mt-2 flex gap-2">
                  <HudButton variant="primary" size="sm" onClick={() => onResolve(event.id, 'done')} icon={<IconCheck className="h-3.5 w-3.5" />}>
                    {t('act.approve')}
                  </HudButton>
                  <HudButton variant="ghost" size="sm" onClick={() => onResolve(event.id, 'failed')} icon={<IconClose className="h-3.5 w-3.5" />}>
                    {t('act.reject')}
                  </HudButton>
                </div>
              )}
              {event.status !== 'pending' && (
                <p className="mt-2 text-[9px] text-jade-100/40">{t('common.demoNotice')}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
