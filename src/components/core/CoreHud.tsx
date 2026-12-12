import { AnimatePresence, motion } from 'motion/react';
import { useApp, CORE_STATES, type CoreState } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import type { MessageKey } from '../../i18n/dictionary';

export const STATE_TONE: Record<CoreState, 'ok' | 'warn' | 'idle' | 'alert'> = {
  IDLE: 'idle',
  LISTENING: 'ok',
  THINKING: 'ok',
  SPEAKING: 'ok',
  EXECUTING: 'ok',
  WARNING: 'warn',
};

const STATE_INDEX: Record<CoreState, string> = {
  IDLE: '01',
  LISTENING: '02',
  THINKING: '03',
  SPEAKING: '04',
  EXECUTING: '05',
  WARNING: '06',
};

/**
 * HUD framing for the 3D core. Deliberately minimal so the intelligence stays
 * the focal point:
 *   top-start    → designation
 *   top-end      → live state readout
 *   bottom-start → state rail (the demo control surface)
 *   bottom-end   → demo-cycle toggle
 *   bottom-centre→ state hint
 * The entire middle band stays clear.
 */
export function CoreHud() {
  const { t, coreState, setCoreState, autoCycle, setAutoCycle, settings } = useApp();
  const hintKey = `core.hint.${coreState}` as MessageKey;

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* designation */}
      <div className="absolute start-4 top-4 hidden flex-col gap-1 sm:flex">
        <span className="font-display text-[8px] tracking-[0.24em] text-jade-300/50">JADE CORE · DI-01</span>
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
            className="flex items-center gap-2 rounded-md border border-jade-300/15 bg-black/35 px-2.5 py-1.5 backdrop-blur-sm"
          >
            <span className="hidden text-[9px] text-jade-100/45 sm:inline">{t('core.stateLabel')}</span>
            <span className={cn('h-1.5 w-1.5 rounded-full', coreState === 'WARNING' ? 'bg-ember' : 'bg-jade-300')} />
            <span className="text-[10px] text-jade-100">{t(`core.${coreState}`)}</span>
            <span className="num text-[8px] text-jade-100/45">/{STATE_INDEX[coreState]}</span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* state rail — the interaction surface */}
      <div className="pointer-events-auto absolute bottom-3 start-3 hidden flex-col gap-1 sm:flex">
        <span className="ps-1 text-[8px] text-jade-100/45">{t('core.states')}</span>
        <div className="flex flex-wrap gap-1">
          {CORE_STATES.map((state) => {
            const active = state === coreState;
            return (
              <button
                key={state}
                type="button"
                onClick={() => setCoreState(state)}
                aria-pressed={active}
                className={cn(
                  'group flex items-center gap-1.5 rounded border px-1.5 py-1 transition-all duration-300',
                  active
                    ? 'border-jade-300/45 bg-jade-300/12 text-jade-100'
                    : 'border-jade-300/8 bg-black/25 text-jade-100/45 hover:border-jade-300/25 hover:text-jade-100/75',
                )}
              >
                <span
                  className={cn(
                    'h-1 w-1 rounded-full transition-all',
                    active
                      ? state === 'WARNING'
                        ? 'bg-ember shadow-[0_0_8px_2px_rgba(255,179,87,0.7)]'
                        : 'bg-jade-200 shadow-[0_0_8px_2px_rgba(127,245,204,0.7)]'
                      : 'bg-jade-300/25',
                  )}
                />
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
            className="max-w-[420px] truncate rounded-full border border-jade-300/10 bg-void/55 px-3 py-1.5 text-center text-[10px] text-jade-100/45 backdrop-blur-md"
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
        <p className="max-w-[320px] truncate rounded-full border border-jade-300/10 bg-void/60 px-3 py-1 text-[10px] text-jade-100/45 backdrop-blur-md">
          {t(hintKey)}
        </p>
      </div>
    </div>
  );
}
