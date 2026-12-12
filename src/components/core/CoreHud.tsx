import { AnimatePresence, motion } from 'motion/react';
import { useApp, CORE_STATES, type CoreState } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import type { MessageKey } from '../../i18n/dictionary';
import { STATE_COLORS, STATE_GLYPH, STATE_NUMBER } from '../../lib/stateColors';

export const STATE_TONE: Record<CoreState, 'ok' | 'warn' | 'idle' | 'alert'> = {
  IDLE: 'idle',
  LISTENING: 'ok',
  THINKING: 'ok',
  SPEAKING: 'ok',
  EXECUTING: 'ok',
  WARNING: 'warn',
};

/**
 * HUD framing for the 3D core. Deliberately minimal so the intelligence stays
 * the focal point:
 *   top-start    → designation
 *   top-end      → live state readout (state-coloured, icon + numeral + label)
 *   bottom-start → state rail (the demo control surface)
 *   bottom-end   → demo-cycle toggle
 *   bottom-centre→ state hint
 * The entire middle band stays clear.
 *
 * Accessibility: every state is identified by glyph + numeral + text label, so
 * colour is never the only carrier of meaning.
 */
export function CoreHud() {
  const { t, coreState, setCoreState, autoCycle, setAutoCycle, settings } = useApp();
  const hintKey = `core.hint.${coreState}` as MessageKey;
  const color = STATE_COLORS[coreState];

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* designation */}
      <div className="absolute start-4 top-4 hidden flex-col gap-1 sm:flex">
        <span className="font-display text-[9px] tracking-[0.24em] text-jade-300/50">JADE CORE · DI-01</span>
        <span className="text-[9px] text-jade-100/40">{t('app.classification')}</span>
      </div>

      {/* live state readout */}
      <div className="absolute end-4 top-4 flex items-center gap-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={coreState}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 rounded-md border bg-black/45 px-2.5 py-1.5 backdrop-blur-md"
            style={{ borderColor: color.line, boxShadow: `inset 0 0 22px ${color.soft}` }}
          >
            <span aria-hidden className="text-[11px] leading-none" style={{ color: color.text }}>
              {STATE_GLYPH[coreState]}
            </span>
            <span className="hidden text-[9px] text-jade-100/45 sm:inline">{t('core.stateLabel')}</span>
            <span className="text-[10px] font-medium" style={{ color: color.text }}>
              {t(`core.${coreState}`)}
            </span>
            <span className="num text-[9px] text-jade-100/45">/{STATE_NUMBER[coreState]}</span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* state rail — the interaction surface */}
      <div className="pointer-events-auto absolute bottom-3 start-3 hidden flex-col gap-1 sm:flex">
        <span className="ps-1 text-[9px] text-jade-100/45">{t('core.states')}</span>
        <div className="flex flex-wrap gap-1">
          {CORE_STATES.map((state) => {
            const active = state === coreState;
            const tint = STATE_COLORS[state];
            return (
              <button
                key={state}
                type="button"
                onClick={() => setCoreState(state)}
                aria-pressed={active}
                title={t(`core.${state}`)}
                className={cn(
                  'group flex items-center gap-1.5 rounded border px-1.5 py-1 transition-all duration-300',
                  active
                    ? 'text-jade-50'
                    : 'border-jade-300/8 bg-black/25 text-jade-100/45 hover:border-jade-300/25 hover:text-jade-100/75',
                )}
                style={
                  active
                    ? {
                        borderColor: tint.line,
                        backgroundColor: tint.soft,
                        boxShadow: `0 0 18px -6px ${tint.hex}`,
                      }
                    : undefined
                }
              >
                <span
                  aria-hidden
                  className="text-[9px] leading-none transition-all"
                  style={{ color: active ? tint.hex : 'rgba(127,245,204,0.35)' }}
                >
                  {STATE_GLYPH[state]}
                </span>
                <span className="text-[9px]">{t(`core.${state}`)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* hint */}
      <div className="absolute inset-x-0 bottom-3 hidden justify-center px-4 md:flex">
        <AnimatePresence mode="wait">
          <motion.p
            key={hintKey}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="max-w-[440px] truncate rounded-full border border-jade-300/10 bg-void/60 px-3 py-1.5 text-center text-[10px] text-jade-100/50 backdrop-blur-md"
          >
            {t(hintKey)}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* demo cycle toggle */}
      <button
        type="button"
        onClick={() => setAutoCycle(!autoCycle)}
        disabled={settings.reduceMotion}
        title={autoCycle ? t('core.autoDemoOn') : t('core.autoDemoOff')}
        className={cn(
          'pointer-events-auto absolute bottom-3 end-3 hidden items-center gap-1.5 rounded border px-2 py-1 transition-colors sm:flex',
          autoCycle
            ? 'border-jade-300/40 bg-jade-300/10 text-jade-100'
            : 'border-jade-300/12 bg-black/25 text-jade-100/45 hover:text-jade-100/70',
          settings.reduceMotion && 'cursor-not-allowed opacity-40',
        )}
      >
        <span className="text-[9px]">{t('core.autoDemo')}</span>
        <span
          className={cn(
            'relative block h-2.5 w-4 rounded-full border transition-colors',
            autoCycle ? 'border-jade-200 bg-jade-300/50' : 'border-jade-300/25',
          )}
        >
          <span
            className={cn(
              'absolute top-[2px] block h-1 w-1 rounded-full bg-jade-100 transition-all',
              autoCycle ? 'end-[2px]' : 'start-[2px]',
            )}
          />
        </span>
      </button>

      {/* compact hint for small screens */}
      <div className="absolute inset-x-0 bottom-2 flex justify-center px-3 md:hidden">
        <p className="flex max-w-[330px] items-center gap-1.5 truncate rounded-full border border-jade-300/10 bg-void/65 px-3 py-1 text-[10px] text-jade-100/50 backdrop-blur-md">
          <span aria-hidden style={{ color: color.text }}>
            {STATE_GLYPH[coreState]}
          </span>
          {t(hintKey)}
        </p>
      </div>
    </div>
  );
}
