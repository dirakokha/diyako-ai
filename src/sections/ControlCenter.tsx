import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { usePermissions, type AutonomyLevel } from '../state/PermissionsContext';
import { formatRelative } from '../lib/format';
import { cn } from '../lib/utils';
import { Badge, HudButton, Meter, Panel, PanelHeader, StatusDot, Toggle } from '../components/ui/primitives';
import {
  IconApps,
  IconCheck,
  IconFolder,
  IconLock,
  IconMic,
  IconScreen,
  IconShield,
  IconTerminal,
  IconWarning,
} from '../components/ui/icons';
import type { PermissionItem, PermissionRisk } from '../data/demoData';
import { useSystem } from '../state/SystemContext';

const ICONS: Record<string, typeof IconMic> = {
  p1: IconMic,
  p2: IconScreen,
  p3: IconFolder,
  p4: IconApps,
  p5: IconTerminal,
  p6: IconShield,
};

const RISK_TONE: Record<PermissionRisk, 'ok' | 'warn' | 'alert'> = {
  low: 'ok',
  medium: 'warn',
  high: 'alert',
};

const AUTONOMY: Array<{ id: AutonomyLevel; labelKey: 'ctrl.autonomy.observe' | 'ctrl.autonomy.suggest' | 'ctrl.autonomy.act'; descKey: 'ctrl.autonomy.observeDesc' | 'ctrl.autonomy.suggestDesc' | 'ctrl.autonomy.actDesc' }> = [
  { id: 'observe', labelKey: 'ctrl.autonomy.observe', descKey: 'ctrl.autonomy.observeDesc' },
  { id: 'suggest', labelKey: 'ctrl.autonomy.suggest', descKey: 'ctrl.autonomy.suggestDesc' },
  { id: 'act', labelKey: 'ctrl.autonomy.act', descKey: 'ctrl.autonomy.actDesc' },
];

export function ControlCenter() {
  const { t, locale, toast, emergencyStop, setEmergencyStop, setCoreState, playSound } = useApp();
  const { permissions, setEnabled, revokeAll, autonomy, setAutonomy, usageLog } = usePermissions();
  const { telemetry } = useSystem();

  const granted = permissions.filter((perm) => perm.enabled).length;
  const exposure = Math.round((granted / permissions.length) * 100);

  const togglePermission = (perm: PermissionItem) => {
    if (emergencyStop) {
      toast(t('ctrl.killBody'), 'warn');
      return;
    }
    setEnabled(perm.id, !perm.enabled);
    playSound(perm.enabled ? 'listening' : 'success');
    toast(`${t(perm.titleKey)} — ${perm.enabled ? t('ctrl.revoked') : t('ctrl.granted')}`, perm.enabled ? 'info' : 'success');
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto pe-1">
      <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-jade-300/25 bg-jade-300/5 px-3.5 py-2.5">
        <IconLock className="mt-0.5 h-4 w-4 shrink-0 text-jade-300" />
        <p className="text-[11px] leading-relaxed text-jade-100/55">{t('ctrl.demoBanner')}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* autonomy dial */}
        <Panel className="lg:col-span-2">
          <PanelHeader title={t('ctrl.autonomy')} action={<Badge tone={autonomy === 'act' ? 'warn' : 'ok'}>{t(AUTONOMY.find((a) => a.id === autonomy)!.labelKey)}</Badge>} />
          <div className="px-4 pb-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {AUTONOMY.map((level, index) => {
                const active = autonomy === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => {
                      setAutonomy(level.id);
                      toast(`${t(level.labelKey)} — ${t(level.descKey)}`, level.id === 'act' ? 'warn' : 'info');
                    }}
                    className={cn(
                      'relative overflow-hidden rounded-lg border p-3 text-start transition-all duration-300',
                      active
                        ? 'border-jade-300/40 bg-jade-300/10 shadow-[inset_0_1px_0_rgba(184,255,228,0.08)]'
                        : 'border-jade-300/10 bg-black/20 hover:border-jade-300/25',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[10px] uppercase tracking-[0.16em] text-jade-100/80">
                        {t(level.labelKey)}
                      </span>
                      <span className={cn('num text-[9px]', active ? 'text-jade-200' : 'text-jade-100/40')}>0{index + 1}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-jade-100/40">{t(level.descKey)}</p>
                    {active && (
                      <motion.span
                        layoutId="autonomy-bar"
                        className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-jade-200 to-transparent"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-jade-300/8 pt-3">
              <div>
                <p className="micro-label">{t('ctrl.permissions')}</p>
                <p className="num mt-1 text-[16px] text-jade-100/85">
                  {granted} <span className="text-[10px] text-jade-100/40">/ {permissions.length}</span>
                </p>
              </div>
              <div>
                <p className="micro-label">{t('ctrl.exposure')}</p>
                <p className="num mt-1 text-[16px] text-jade-100/85">{exposure}%</p>
                <Meter value={exposure} className="mt-1.5" />
              </div>
              <div>
                <p className="micro-label">{t('sys.health')}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[12px] text-jade-200/85">
                  <StatusDot tone={emergencyStop ? 'alert' : 'ok'} />
                  {emergencyStop ? t('core.WARNING') : t('sys.healthGood')}
                </p>
              </div>
            </div>
          </div>
        </Panel>

        {/* emergency stop card */}
        <Panel className={cn('relative overflow-hidden transition-colors', emergencyStop && 'border-alarm/40')}>
          <div className={cn('absolute inset-0 transition-opacity', emergencyStop ? 'opacity-100' : 'opacity-0')} style={{ background: 'radial-gradient(circle at 50% 0%, rgba(255,111,94,0.14), transparent 70%)' }} />
          <div className="relative p-4">
            <div className="flex items-center gap-2">
              <span className={cn('grid h-8 w-8 place-items-center rounded-lg border', emergencyStop ? 'border-alarm/50 bg-alarm/15 text-alarm' : 'border-jade-300/20 bg-jade-300/8 text-jade-200')}>
                <IconShield className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-[10px] uppercase tracking-[0.18em] text-jade-100/80">{t('ctrl.kill')}</p>
                <p className="text-[10px] text-jade-100/40">{emergencyStop ? t('ctrl.killActive') : t('common.standby')}</p>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-jade-100/45">{t('ctrl.killBody')}</p>
            <button
              type="button"
              onClick={() => {
                const next = !emergencyStop;
                setEmergencyStop(next);
                setCoreState(next ? 'WARNING' : 'IDLE');
                if (!next) playSound('success');
                toast(next ? t('ctrl.killActive') : t('ctrl.resume'), next ? 'warn' : 'success');
              }}
              className={cn(
                'mt-3 w-full rounded-lg border py-2.5 font-display text-[10px] uppercase tracking-[0.18em] transition-all active:scale-[0.99]',
                emergencyStop
                  ? 'border-jade-300/40 bg-jade-300/10 text-jade-100 hover:bg-jade-300/20'
                  : 'border-alarm/40 bg-alarm/10 text-alarm hover:bg-alarm/20',
              )}
            >
              {emergencyStop ? t('ctrl.resume') : t('ctrl.kill')}
            </button>
            <div className="mt-3 flex items-center justify-between text-[10px] text-jade-100/45">
              <span>{t('sys.cpu')}</span>
              <span className="num">{Math.round(telemetry.cpu)}%</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] text-jade-100/45">
              <span>{t('sys.ram')}</span>
              <span className="num">{telemetry.ramUsedGb.toFixed(1)} GB</span>
            </div>
          </div>
        </Panel>
      </div>

      {/* permission matrix */}
      <Panel>
        <PanelHeader
          title={t('ctrl.permissions')}
          action={
            <div className="flex items-center gap-2">
              <HudButton variant="ghost" size="sm" onClick={() => { revokeAll(); toast(t('ctrl.revokeAll'), 'info'); }}>
                {t('ctrl.revokeAll')}
              </HudButton>
              <Badge tone="dim">{t('common.demo')}</Badge>
            </div>
          }
        />
        <div className="grid grid-cols-1 gap-2 px-3 pb-3 md:grid-cols-2 xl:grid-cols-3">
          {permissions.map((perm, index) => {
            const Icon = ICONS[perm.id] ?? IconShield;
            return (
              <motion.div
                key={perm.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className={cn(
                  'group relative overflow-hidden rounded-lg border p-3 transition-all duration-300',
                  perm.enabled ? 'border-jade-300/25 bg-jade-300/5' : 'border-jade-300/10 bg-black/20',
                )}
              >
                {perm.enabled && <span className="absolute inset-y-0 start-0 w-px bg-jade-200/60 shadow-[0_0_10px_1px_rgba(127,245,204,0.6)]" />}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-md border', perm.enabled ? 'border-jade-300/30 bg-jade-300/10 text-jade-200' : 'border-white/8 bg-white/5 text-jade-100/45')}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[12px] text-jade-100/85">{t(perm.titleKey)}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-jade-100/45">{t(perm.descKey)}</p>
                    </div>
                  </div>
                  <Toggle
                    checked={perm.enabled}
                    onChange={() => togglePermission(perm)}
                    label={`${t(perm.titleKey)} — ${perm.enabled ? t('common.enabled') : t('common.disabled')}`}
                    disabled={emergencyStop}
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-jade-300/8 pt-2">
                  <Badge tone={RISK_TONE[perm.risk]}>{t(`ctrl.risk.${perm.risk}` as 'ctrl.risk.low')}</Badge>
                  <span className="text-[9px] text-jade-100/45">
                    {t('ctrl.lastUsed')}:{' '}
                    {perm.lastUsed ? formatRelative(new Date(perm.lastUsed), locale) : t('ctrl.never')}
                  </span>
                </div>
                {perm.enabled ? (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <IconCheck className="h-3 w-3 text-jade-300/70" />
                    <span className="text-[9px] text-jade-200/60">{t('ctrl.granted')}</span>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <IconWarning className="h-3 w-3 text-jade-100/45" />
                    <span className="text-[9px] text-jade-100/45">{t('common.disabled')}</span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </Panel>

      {/* recent usage */}
      <Panel>
        <PanelHeader title={t('ctrl.recent')} hint={t('common.simulated')} />
        <ul className="px-3 pb-3">
          <AnimatePresence initial={false}>
            {usageLog.slice(0, 5).map((entry) => {
              const perm = permissions.find((p) => p.id === entry.permissionId);
              if (!perm) return null;
              return (
                <motion.li
                  key={entry.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2.5 rounded px-2 py-1.5 odd:bg-white/5"
                >
                  <StatusDot tone={entry.granted ? 'ok' : 'idle'} pulse={false} />
                  <span className="flex-1 text-[11px] text-jade-100/60">{t(perm.titleKey)}</span>
                  <span className="num text-[10px] text-jade-100/45">{formatRelative(new Date(entry.at), locale)}</span>
                  <Badge tone={entry.granted ? 'ok' : 'dim'} className="!text-[9px]">
                    {entry.granted ? t('ctrl.granted') : t('ctrl.revoked')}
                  </Badge>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </Panel>
    </div>
  );
}
