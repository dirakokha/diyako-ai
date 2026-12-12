import { motion } from 'motion/react';
import { useApp, CORE_STATES, type CoreState } from '../state/AppContext';
import { STATE_COLORS, STATE_GLYPH, STATE_NUMBER } from '../lib/stateColors';
import { cn } from '../lib/utils';
import { Badge, HudButton, Panel, PanelHeader, StatusDot } from '../components/ui/primitives';
import { JadeCore } from '../components/core/JadeCore';
import { IconCheck, IconPulse } from '../components/ui/icons';
import type { MessageKey } from '../i18n/dictionary';

/** Per-state behavioural summary — this is the QA surface for the colour system. */
const BEHAVIOUR: Record<CoreState, { energy: number; ring: number; wave: number; bloom: number; label: MessageKey }> = {
  IDLE: { energy: 28, ring: 18, wave: 12, bloom: 60, label: 'core.IDLE' },
  LISTENING: { energy: 58, ring: 32, wave: 48, bloom: 78, label: 'core.LISTENING' },
  THINKING: { energy: 92, ring: 76, wave: 24, bloom: 88, label: 'core.THINKING' },
  SPEAKING: { energy: 74, ring: 40, wave: 86, bloom: 84, label: 'core.SPEAKING' },
  EXECUTING: { energy: 80, ring: 58, wave: 34, bloom: 80, label: 'core.EXECUTING' },
  WARNING: { energy: 66, ring: 48, wave: 40, bloom: 82, label: 'core.WARNING' },
};

export function States() {
  const { t, locale, coreState, setCoreState, autoCycle, setAutoCycle, playSound, settings } = useApp();
  const active = STATE_COLORS[coreState];

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-3 xl:grid-cols-[1fr_380px]">
      {/* live core, driven by the selected state */}
      <Panel className="relative flex min-h-[320px] flex-col overflow-hidden" corners={false}>
        <div className="absolute inset-0">
          <JadeCore interactive bloom />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] flex items-start justify-between p-4">
          <div>
            <p className="font-display text-[9px] tracking-[0.24em] text-jade-300/50">STATE LAB · DI-01</p>
            <p className="mt-1 text-[11px] text-jade-100/40">{t('core.previewHint')}</p>
          </div>
          <div
            className="flex items-center gap-2 rounded-md border bg-black/45 px-2.5 py-1.5 backdrop-blur-md"
            style={{ borderColor: active.line, boxShadow: `inset 0 0 22px ${active.soft}` }}
          >
            <span aria-hidden style={{ color: active.text }}>
              {STATE_GLYPH[coreState]}
            </span>
            <span className="text-[11px]" style={{ color: active.text }}>
              {t(`core.${coreState}`)}
            </span>
            <span className="num text-[9px] text-jade-100/40">/{STATE_NUMBER[coreState]}</span>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[5] flex flex-wrap items-center justify-center gap-2 px-4">
          {CORE_STATES.map((state) => {
            const tint = STATE_COLORS[state];
            const isActive = state === coreState;
            return (
              <button
                key={state}
                type="button"
                onClick={() => setCoreState(state)}
                aria-pressed={isActive}
                className={cn(
                  'pointer-events-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] backdrop-blur-md transition-all',
                  isActive ? 'text-jade-50' : 'border-jade-300/12 bg-black/40 text-jade-100/55 hover:text-jade-100/85',
                )}
                style={
                  isActive
                    ? { borderColor: tint.line, backgroundColor: tint.soft, boxShadow: `0 0 22px -8px ${tint.hex}` }
                    : undefined
                }
              >
                <span aria-hidden style={{ color: isActive ? tint.hex : 'rgba(127,245,204,0.4)' }}>
                  {STATE_GLYPH[state]}
                </span>
                {t(`core.${state}`)}
              </button>
            );
          })}
        </div>
      </Panel>

      {/* identity catalogue */}
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto pe-0.5">
        <Panel>
          <PanelHeader
            title={t('core.states')}
            action={
              <HudButton
                variant={autoCycle ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setAutoCycle(!autoCycle)}
                disabled={settings.reduceMotion}
                icon={<IconPulse className="h-3.5 w-3.5" />}
              >
                {autoCycle ? t('core.autoDemoOn') : t('core.autoDemoOff')}
              </HudButton>
            }
          />
          <ul className="space-y-1 px-2 pb-2">
            {CORE_STATES.map((state) => {
              const tint = STATE_COLORS[state];
              const isActive = state === coreState;
              return (
                <li key={state}>
                  <button
                    type="button"
                    onClick={() => {
                      setCoreState(state);
                      playSound(state === 'WARNING' ? 'warning' : state === 'EXECUTING' ? 'success' : 'listening');
                    }}
                    aria-pressed={isActive}
                    className={cn(
                      'group relative flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-start transition-all',
                      isActive ? 'bg-white/5' : 'border-transparent hover:bg-white/5',
                    )}
                    style={isActive ? { borderColor: tint.line } : undefined}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="state-lab-active"
                        className="absolute inset-y-2 start-0 w-px rounded-full"
                        style={{ backgroundColor: tint.hex, boxShadow: `0 0 10px 1px ${tint.hex}` }}
                      />
                    )}
                    <span
                      aria-hidden
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-md border text-[13px]"
                      style={{ borderColor: tint.line, color: tint.hex, backgroundColor: tint.soft }}
                    >
                      {STATE_GLYPH[state]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[12px] text-jade-100/85">{t(`core.${state}`)}</span>
                        <span className="num text-[9px] text-jade-100/30">{tint.hex.toUpperCase()}</span>
                      </span>
                      <span className="mt-1 flex items-center gap-2">
                        <Swatch value={BEHAVIOUR[state].energy} color={tint.hex} label={t('core.flux')} />
                        <Swatch value={BEHAVIOUR[state].wave} color={tint.hex} label={t('core.resonance')} />
                        <Swatch value={BEHAVIOUR[state].bloom} color={tint.hex} label="bloom" />
                      </span>
                    </span>
                    {isActive ? (
                      <IconCheck className="h-3.5 w-3.5 shrink-0" style={{ color: tint.hex }} />
                    ) : (
                      <StatusDot tone="idle" pulse={false} className="opacity-0 group-hover:opacity-100" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader title={t('core.stateColor')} hint={locale === 'fa' ? 'تمام شش حالت' : 'all six'} />
          <div className="px-3 pb-3">
            <div className="flex h-9 w-full overflow-hidden rounded-md border border-white/8">
              {CORE_STATES.map((state) => (
                <button
                  key={state}
                  type="button"
                  onClick={() => setCoreState(state)}
                  title={`${t(`core.${state}`)} ${STATE_COLORS[state].hex}`}
                  aria-label={`${t(`core.${state}`)} ${STATE_COLORS[state].hex}`}
                  className="relative flex-1 transition-transform hover:z-10 hover:scale-y-110"
                  style={{
                    backgroundColor: STATE_COLORS[state].hex,
                    outline: coreState === state ? '1px solid rgba(255,255,255,0.65)' : 'none',
                    outlineOffset: '-1px',
                  }}
                />
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
              {CORE_STATES.map((state) => (
                <div key={state} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATE_COLORS[state].hex }} />
                  <span className="truncate text-jade-100/50">{t(`core.${state}`)}</span>
                  <span className="num ms-auto text-jade-100/30">{STATE_COLORS[state].hex.slice(1)}</span>
                </div>
              ))}
            </div>
            <p className="mt-2.5 border-t border-jade-300/8 pt-2 text-[10px] leading-relaxed text-jade-100/35">
              {t('common.demoNotice')}
            </p>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title={t('core.stateLabel')} action={<Badge tone="dim">{t('common.simulated')}</Badge>} />
          <p className="prose-fa px-4 pb-3 text-[12px] text-jade-100/60">{t(`core.hint.${coreState}` as MessageKey)}</p>
        </Panel>
      </div>
    </div>
  );
}

function Swatch({ value, color, label }: { value: number; color: string; label: string }) {
  return (
    <span className="flex items-center gap-1" title={`${label}: ${value}%`}>
      <span className="text-[9px] uppercase tracking-wide text-jade-100/30">{label}</span>
      <span className="relative block h-1 w-8 overflow-hidden rounded-full bg-white/8">
        <span className="absolute inset-y-0 start-0 rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
      </span>
    </span>
  );
}
