import { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../state/AppContext';
import { useSystem, type LoadProfile } from '../state/SystemContext';
import { formatNumber, formatPercent } from '../lib/format';
import { cn } from '../lib/utils';
import { Badge, DemoTag, Meter, Panel, PanelHeader, Segmented, HudButton, StatusDot } from '../components/ui/primitives';
import { Sparkline } from '../components/system/Sparkline';
import { IconCpu, IconGpu, IconRam, IconWarning, IconWave } from '../components/ui/icons';
import { demoProcesses } from '../data/demoData';

export function SystemMonitor() {
  const { t, locale, setCoreState, toast, setEmergencyStop, playSound } = useApp();
  const { telemetry, history, profile, setProfile, paused, setPaused, uptimeSeconds, simulateAlert, alerting } = useSystem();
  const [coreView, setCoreView] = useState<'usage' | 'temp'>('usage');

  const uptime = `${Math.floor(uptimeSeconds / 3600)}:${String(Math.floor((uptimeSeconds % 3600) / 60)).padStart(2, '0')}:${String(uptimeSeconds % 60).padStart(2, '0')}`;

  const triggerAlert = () => {
    simulateAlert();
    setCoreState('WARNING');
    toast(t('sys.alertBody'), 'warn');
    window.setTimeout(() => setCoreState('IDLE'), 6000);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto pe-1">
      {/* demo banner — explicit, never misleading */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-jade-300/25 bg-jade-300/5 px-3.5 py-2.5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded border border-jade-300/25 text-jade-300">
            <IconWarning className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[12px] text-jade-100/85">{t('sys.banner')}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-jade-100/40">{t('sys.bannerBody')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DemoTag>{t('sys.mode')}: {t('sys.modeSim')}</DemoTag>
          <Segmented
            value={profile}
            onChange={(next) => {
              setProfile(next as LoadProfile);
              playSound('success');
            }}
            options={[
              { value: 'idle', label: t('sys.profile.idle') },
              { value: 'balanced', label: t('sys.profile.balanced') },
              { value: 'stress', label: t('sys.profile.stress') },
            ]}
          />
          <HudButton variant="ghost" size="sm" onClick={() => setPaused(!paused)}>
            {paused ? t('common.resume') : t('common.pause')}
          </HudButton>
        </div>
      </div>

      {/* three hero gauges */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <GaugeCard
          title={t('sys.cpu')}
          icon={<IconCpu className="h-4 w-4" />}
          value={telemetry.cpu}
          unit={`${t('sys.load')} · ${formatPercent(telemetry.cpu, locale)}`}
          percent={telemetry.cpu}
          color="#5cf2c0"
          data={history.cpu}
          footer={
            <>
              <div className="flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('sys.cores')}</span>
                <span className="num text-jade-200/80">16 / 16</span>
              </div>
              <div className="mt-1.5 grid grid-cols-8 gap-1">
                {telemetry.cores.map((core, index) => (
                  <div key={index} className="h-6 overflow-hidden rounded-[2px] bg-white/5" title={`Core ${index + 1}: ${core.toFixed(0)}%`}>
                    <div
                      className="w-full rounded-[2px] bg-gradient-to-t from-jade-600 to-jade-300 transition-[height] duration-700 ease-out"
                      style={{ height: `${Math.max(6, core)}%`, marginTop: `${100 - Math.max(6, core)}%` }}
                    />
                  </div>
                ))}
              </div>
            </>
          }
        />
        <GaugeCard
          title={t('sys.gpu')}
          icon={<IconGpu className="h-4 w-4" />}
          value={telemetry.gpu}
          unit={`${t('sys.temp')} · ${formatNumber(telemetry.gpuTemp, locale)}°C`}
          percent={telemetry.gpu}
          color={telemetry.gpuTemp > 78 ? '#ffb357' : '#7ff5cc'}
          data={history.gpu}
          footer={
            <>
              <div className="flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('sys.vram')}</span>
                <span className="num text-jade-200/80">
                  {formatNumber(telemetry.vramUsedGb, locale, 1)} / {telemetry.vramTotalGb} GB
                </span>
              </div>
              <Meter value={telemetry.vramUsedGb} max={telemetry.vramTotalGb} className="mt-1.5" />
              <div className="mt-1.5 flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('sys.fan')}</span>
                <span className="num text-jade-200/80">{formatNumber(telemetry.fanRpm, locale)} RPM</span>
              </div>
            </>
          }
        />
        <GaugeCard
          title={t('sys.ram')}
          icon={<IconRam className="h-4 w-4" />}
          value={(telemetry.ramUsedGb / telemetry.ramTotalGb) * 100}
          unit={`${formatNumber(telemetry.ramUsedGb, locale, 1)} / ${telemetry.ramTotalGb} GB`}
          percent={(telemetry.ramUsedGb / telemetry.ramTotalGb) * 100}
          color="#43d8a4"
          data={history.ram}
          min={0}
          max={16}
          footer={
            <>
              <div className="flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('sys.upload')}</span>
                <span className="num text-jade-200/80">{formatNumber(telemetry.netUpKbps, locale)} kb/s</span>
              </div>
              <div className="mt-1 flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('sys.download')}</span>
                <span className="num text-jade-200/80">{formatNumber(telemetry.netDownKbps, locale)} kb/s</span>
              </div>
              <div className="mt-1 flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('sys.uptime')}</span>
                <span className="num text-jade-200/80">{uptime}</span>
              </div>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* history panel */}
        <Panel className="lg:col-span-2">
          <PanelHeader
            title={t('sys.history')}
            action={
              <div className="flex items-center gap-2">
                {paused && <Badge tone="warn">{t('sys.paused')}</Badge>}
                <Badge tone="dim">{t('common.demoData')}</Badge>
              </div>
            }
          />
          <div className="px-3 pb-3">
            <Sparkline data={history.cpu} height={120} tone={alerting ? 'warn' : 'jade'} />
            <div className="mt-2 grid grid-cols-2 gap-3 border-t border-jade-300/8 pt-2.5 md:grid-cols-4">
              <Readout label={t('sys.cpu')} value={formatPercent(telemetry.cpu, locale, 1)} tone="ok" />
              <Readout label={t('sys.gpu')} value={formatPercent(telemetry.gpu, locale, 1)} tone={telemetry.gpu > 80 ? 'warn' : 'ok'} />
              <Readout label={t('sys.temp')} value={`${formatNumber(telemetry.gpuTemp, locale, 1)}°C`} tone={telemetry.gpuTemp > 78 ? 'warn' : 'ok'} />
              <Readout label={t('sys.health')} value={t('sys.healthGood')} tone="ok" />
            </div>
          </div>
        </Panel>

        {/* core matrix / temps toggle */}
        <Panel>
          <PanelHeader
            title={coreView === 'usage' ? t('sys.cores') : t('sys.temp')}
            action={
              <Segmented
                value={coreView}
                onChange={(next) => setCoreView(next as 'usage' | 'temp')}
                options={[
                  { value: 'usage', label: t('sys.load') },
                  { value: 'temp', label: t('sys.temp') },
                ]}
              />
            }
          />
          <div className="px-3 pb-3">
            <div className="grid grid-cols-4 gap-1.5">
              {telemetry.cores.map((core, index) => {
                const heat = coreView === 'usage' ? core : (core / 100) * 46 + 40;
                const intensity = coreView === 'usage' ? core / 100 : (heat - 38) / 50;
                const hot = coreView === 'temp' && heat > 78;
                return (
                  <div
                    key={index}
                    className="relative overflow-hidden rounded border border-jade-300/10 p-1.5"
                    title={`Core ${index + 1}: ${coreView === 'usage' ? `${core.toFixed(0)}%` : `${heat.toFixed(0)}°C`}`}
                  >
                    <span className="absolute inset-0 transition-colors" style={{ background: hot ? `rgba(255,179,87,${0.08 + intensity * 0.22})` : `rgba(67,216,164,${0.04 + intensity * 0.3})` }} />
                    <p className="relative micro-label !text-[9px]">C{index + 1}</p>
                    <p className={cn('num relative mt-0.5 text-[10px]', hot ? 'text-ember' : 'text-jade-100/85')}>
                      {coreView === 'usage' ? `${core.toFixed(0)}%` : `${heat.toFixed(0)}°`}
                    </p>
                  </div>
                );
              })}
            </div>
            <HudButton
              variant="danger"
              size="sm"
              className="mt-3 w-full"
              onClick={triggerAlert}
              icon={<IconWarning className="h-3.5 w-3.5" />}
            >
              {t('sys.alert')}
            </HudButton>
            <button
              type="button"
              onClick={() => setEmergencyStop(true)}
              className="mt-2 w-full rounded-lg border border-jade-300/15 py-1.5 text-[10px] text-jade-100/40 transition-colors hover:border-alarm/40 hover:text-alarm"
            >
              {t('ctrl.kill')}
            </button>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel>
          <PanelHeader title={t('sys.processes')} hint={t('common.demoData')} />
          <div className="px-2 pb-2">
            <div className="grid grid-cols-[1fr_60px_70px] gap-2 px-2 text-[9px] uppercase tracking-[0.14em] text-jade-100/45">
              <span>{t('sys.proc.name')}</span>
              <span className="text-end">{t('sys.proc.cpu')}</span>
              <span className="text-end">{t('sys.proc.ram')}</span>
            </div>
            {demoProcesses.map((proc) => (
              <div
                key={proc.name}
                className="mt-1 grid grid-cols-[1fr_60px_70px] items-center gap-2 rounded px-2 py-1.5 text-[11px] odd:bg-white/5"
              >
                <span className="num truncate text-jade-100/70">{proc.name}</span>
                <span className="num text-end text-jade-200/70">{proc.cpu.toFixed(1)}%</span>
                <span className="num text-end text-jade-200/70">{formatNumber(proc.ram, locale)} MB</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title={t('sys.network')} />
          <div className="grid grid-cols-2 gap-3 px-4 pb-4">
            <div className="rounded-lg border border-jade-300/10 bg-black/25 p-3">
              <div className="flex items-center justify-between">
                <span className="micro-label">{t('sys.download')}</span>
                <StatusDot tone="ok" pulse={false} />
              </div>
              <p className="num mt-1 text-lg text-jade-100">
                {formatNumber(telemetry.netDownKbps, locale)}
                <span className="ms-1 text-[9px] text-jade-100/45">kb/s</span>
              </p>
              <Meter value={telemetry.netDownKbps} max={800} height={3} className="mt-2" />
            </div>
            <div className="rounded-lg border border-jade-300/10 bg-black/25 p-3">
              <div className="flex items-center justify-between">
                <span className="micro-label">{t('sys.upload')}</span>
                <StatusDot tone="ok" pulse={false} />
              </div>
              <p className="num mt-1 text-lg text-jade-100">
                {formatNumber(telemetry.netUpKbps, locale)}
                <span className="ms-1 text-[9px] text-jade-100/45">kb/s</span>
              </p>
              <Meter value={telemetry.netUpKbps} max={300} height={3} className="mt-2" />
            </div>
            <div className="col-span-2 flex items-center gap-2 rounded-lg border border-dashed border-jade-300/20 px-3 py-2 text-[10px] text-jade-100/45">
              <IconWave className="h-3.5 w-3.5 shrink-0 text-jade-300/60" />
              {t('sys.modeReal')} — {t('sys.bannerBody')}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function GaugeCard({
  title,
  icon,
  value,
  unit,
  percent,
  color,
  data,
  footer,
  min = 0,
  max = 100,
}: {
  title: string;
  icon: React.ReactNode;
  value: number;
  unit: string;
  percent: number;
  color: string;
  data: number[];
  footer: React.ReactNode;
  min?: number;
  max?: number;
}) {
  const { t } = useApp();
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, percent)) / 100) * circumference;
  return (
    <Panel className="relative overflow-hidden p-3.5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-md border border-jade-300/20 bg-jade-300/8 text-jade-200">{icon}</span>
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.2em] text-jade-100/80">{title}</p>
            <p className="text-[10px] text-jade-100/40">{unit}</p>
          </div>
        </div>
        <Badge tone="dim">{t('common.demo')}</Badge>
      </div>

      <div className="relative mx-auto my-2 h-[132px] w-[132px]">
        <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
          <circle cx="66" cy="66" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7" />
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="rgba(67,216,164,0.1)"
            strokeWidth="1"
            strokeDasharray="1 9"
          />
          <motion.circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            style={{ filter: `drop-shadow(0 0 6px ${color}88)`, transition: 'stroke-dasharray 0.8s ease-out' }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center">
            <p className="num text-[26px] leading-none text-jade-50" style={{ color: '#e9fff7' }}>
              {value < 10 ? value.toFixed(1) : Math.round(value)}
            </p>
            <p className="micro-label mt-1 !text-[9px]">{title}</p>
          </div>
        </div>
      </div>

      <Sparkline data={data} min={min} max={max} height={26} showGrid={false} tone={color === '#ffb357' ? 'warn' : 'jade'} />
      <div className="mt-2 space-y-1">{footer}</div>
    </Panel>
  );
}

function Readout({ label, value, tone }: { label: string; value: string; tone: 'ok' | 'warn' }) {
  return (
    <div>
      <p className="micro-label !text-[9px]">{label}</p>
      <p className={cn('num mt-0.5 text-[13px]', tone === 'warn' ? 'text-ember' : 'text-jade-100/85')}>{value}</p>
    </div>
  );
}
