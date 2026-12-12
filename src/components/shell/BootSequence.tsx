import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import type { MessageKey } from '../../i18n/dictionary';

const STEPS: Array<{ key: MessageKey; delay: number }> = [
  { key: 'boot.kernel', delay: 240 },
  { key: 'boot.memory', delay: 640 },
  { key: 'boot.voice', delay: 1000 },
  { key: 'boot.display', delay: 1360 },
  { key: 'boot.link', delay: 1720 },
];

export function BootSequence({ onDone }: { onDone: () => void }) {
  const { t, settings, reducedMotionOS, playSound, soundReady } = useApp();
  const fast = settings.reduceMotion || reducedMotionOS;
  const [step, setStep] = useState(fast ? STEPS.length : 0);
  const [exiting, setExiting] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('../../core/jadeCoreScene').then(({ JadeCoreScene }) => {
      if (!cancelled) setSupported(JadeCoreScene.isSupported());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (fast) return;
    const timers = STEPS.map((item, index) =>
      window.setTimeout(() => setStep(index + 1), item.delay),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [fast]);

  const progress = useMemo(() => Math.min(100, (step / STEPS.length) * 100), [step]);
  const complete = step >= STEPS.length;

  // Startup cue: fires once the sequence reaches ready, and only if the audio
  // graph has already been unlocked by a real gesture (never autoplays).
  const startupPlayed = useRef(false);
  useEffect(() => {
    if (!complete || startupPlayed.current) return;
    if (!soundReady) return;
    startupPlayed.current = true;
    playSound('startup');
  }, [complete, soundReady, playSound]);

  useEffect(() => {
    if (!complete) return;
    const timer = window.setTimeout(() => setExiting(true), 520);
    return () => window.clearTimeout(timer);
  }, [complete]);

  useEffect(() => {
    if (!exiting) return;
    const timer = window.setTimeout(onDone, 720);
    return () => window.clearTimeout(timer);
  }, [exiting, onDone]);

  return (
    <AnimatePresence>
      <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-void"
          initial={{ opacity: 1 }}
          animate={exiting ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.7, 0, 0.3, 1] }}
          role="dialog"
          aria-label={t('boot.init')}
          aria-live="polite"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 60% 50% at 50% 48%, rgba(16,185,129,0.16), transparent 60%), radial-gradient(circle at 50% 50%, #04130e, #020706 74%)',
            }}
          />
          <div className="grid-floor pointer-events-none absolute inset-x-0 bottom-0 h-[40vh] opacity-50" />

          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: exiting ? 1.35 : 1, opacity: exiting ? 0 : 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="relative mb-9 grid h-[210px] w-[210px] place-items-center"
          >
            <div className="absolute inset-0 spin-9 rounded-full border border-jade-300/20 border-t-jade-200/90" />
            <div className="absolute inset-3 spin-14-rev rounded-full border border-dashed border-jade-300/20" />
            <div className="absolute inset-7 rounded-full border border-jade-300/10" />
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(67,216,164,0.12)" strokeWidth="1.5" />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="#5cf2c0"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={`${(progress / 100) * 339} 339`}
                style={{ transition: 'stroke-dasharray 0.6s cubic-bezier(0.22,1,0.36,1)', filter: 'drop-shadow(0 0 6px rgba(92,242,192,0.8))' }}
              />
            </svg>
            <div className="relative grid h-16 w-16 place-items-center rounded-full border border-jade-300/30 bg-jade-300/10">
              <div className="absolute inset-0 animate-ping rounded-full border border-jade-300/30" style={{ animationDuration: '3s' }} />
              <svg viewBox="0 0 48 48" className="h-9 w-9">
                <path d="M24 4 42 14v20L24 44 6 34V14z" fill="none" stroke="#b8ffe4" strokeWidth="1.2" />
                <circle cx="24" cy="24" r="5" fill="none" stroke="#7ff5cc" strokeWidth="1" />
                <circle cx="24" cy="24" r="1.8" fill="#eafff6" />
              </svg>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="relative w-[min(360px,86vw)] text-center"
          >
            <p className="font-display wordmark text-[19px] font-bold text-jade-50" style={{ color: '#eafff6', letterSpacing: '0.44em' }}>
              DIAKO
            </p>
            <p className="micro-label mt-1 !text-[9px]">{t('app.tagline')} · {t('boot.init')}</p>
          </motion.div>

          <div className="relative mt-7 w-[min(360px,86vw)]">
            <ul className="space-y-1.5 text-start" dir="auto">
              {STEPS.map((item, index) => {
                const done = step > index;
                const active = step === index + 1;
                return (
                  <li key={item.key} className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border transition-colors duration-300',
                        done
                          ? 'border-jade-300/70 bg-jade-300/20'
                          : active
                            ? 'border-jade-200/70'
                            : 'border-jade-300/15',
                      )}
                    >
                      {done ? (
                        <span className="h-1 w-1 rounded-full bg-jade-200" />
                      ) : active ? (
                        <span className="h-1 w-1 animate-ping rounded-full bg-jade-200" />
                      ) : null}
                    </span>
                    <span className={cn('flex-1 text-[11px] transition-colors duration-300', done ? 'text-jade-100/65' : active ? 'text-jade-100/90' : 'text-jade-100/45')}>
                      {t(item.key)}
                    </span>
                    <span className={cn('num text-[9px] transition-colors', done ? 'text-jade-300/60' : 'text-jade-100/25')}>
                      {done ? 'OK' : active ? '···' : '--'}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 h-px w-full overflow-hidden bg-white/8">
              <div
                className="h-full bg-gradient-to-r from-jade-600 via-jade-300 to-jade-100 transition-[width] duration-500"
                style={{ width: `${progress}%`, boxShadow: '0 0 10px rgba(127,245,204,0.8)' }}
              />
            </div>

            <AnimatePresence mode="wait">
              {complete && (
                <motion.div
                  key="ready"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2 font-display text-[9px] uppercase tracking-[0.2em] text-jade-200/80">
                    <span className="h-1.5 w-1.5 rounded-full bg-jade-300 shadow-[0_0_10px_2px_rgba(67,216,164,0.8)]" />
                    {t('boot.ready')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExiting(true)}
                    className="rounded-md border border-jade-300/40 bg-jade-300/12 px-3 py-1.5 text-[11px] text-jade-100 transition-colors hover:bg-jade-300/22"
                  >
                    {t('boot.enter')}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5 flex items-center justify-between text-[9px] text-jade-100/45">
              <span>{t('boot.secure')}</span>
              {supported === false && <span className="text-ember/60">{t('boot.fallback')}</span>}
              {supported === true && <span className="num text-jade-300/50">WEBGL2</span>}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExiting(true)}
            className="absolute bottom-6 end-6 text-[10px] text-jade-100/45 transition-colors hover:text-jade-100/60"
          >
            {t('boot.skip')} →
          </button>
        </motion.div>
    </AnimatePresence>
  );
}
