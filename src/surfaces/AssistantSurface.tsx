import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CORE_STATES, useApp as useAppRaw, type CoreState } from '../state/AppContext';
import { STATE_COLORS, STATE_GLYPH } from '../lib/stateColors';
import { showMainWindow, hideAssistant, windowStartDragging } from '../lib/desktop';
import { cn } from '../lib/utils';

/**
 * Floating assistant surface — a *second, independent* window.
 *
 * Performance note: this deliberately does **not** mount `JadeCore` / three.js.
 * The full 3D scene is the heaviest thing in the app and running a second WebGL
 * context just to draw a 128px orb would be wasteful. Instead the orb is CSS +
 * SVG: layered radial gradients, a rotating conic sweep and a waveform ring,
 * all on the compositor. It costs a fraction of a millisecond per frame.
 */

/** Compact, self-contained orb. Pure CSS/SVG — no three.js, no canvas. */
function Orb({ state, expanded }: { state: CoreState; expanded: boolean }) {
  const tint = STATE_COLORS[state];
  const glyph = STATE_GLYPH[state];

  return (
    <div className="relative grid h-full w-full place-items-center">
      {/* outer aura */}
      <span
        className="absolute inset-0 rounded-full blur-xl transition-opacity duration-500"
        style={{ background: tint.glow, opacity: expanded ? 0.75 : 0.55 }}
        aria-hidden
      />
      {/* rotating sweep ring */}
      <span
        aria-hidden
        className="absolute inset-[10%] rounded-full [animation:core-spin-slow_14s_linear_infinite]"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, ${tint.hex}55 80deg, transparent 200deg)`,
          maskImage: 'radial-gradient(circle, transparent 62%, #000 64%, #000 74%, transparent 76%)',
          WebkitMaskImage: 'radial-gradient(circle, transparent 62%, #000 64%, #000 74%, transparent 76%)',
        }}
      />
      {/* dashed inner ring */}
      <span
        aria-hidden
        className="absolute inset-[22%] rounded-full border border-dashed transition-colors duration-500"
        style={{ borderColor: `${tint.hex}66` }}
      />
      {/* core disc */}
      <span
        className="relative grid place-items-center rounded-full text-[20px] transition-all duration-500"
        style={{
          width: expanded ? '46%' : '52%',
          height: expanded ? '46%' : '52%',
          color: tint.text,
          background: `radial-gradient(circle at 36% 30%, #ffffff2e, #0000 62%), ${tint.hex}2e`,
          border: `1px solid ${tint.line}`,
          boxShadow: `inset 0 0 18px ${tint.hex}55, 0 0 22px -4px ${tint.hex}99`,
        }}
      >
        <span aria-hidden className="drop-shadow-[0_0_6px_currentColor]">
          {glyph}
        </span>
      </span>
    </div>
  );
}

export function AssistantSurface() {
  const { t, dir, locale, coreState: appState, settings, reducedMotionOS } = useAppRaw();
  // The orb runs its own gentle state cycle — it must not fight the main
  // window, which is a separate webview with its own React tree.
  const [state, setState] = useState<CoreState>(appState);
  const [expanded, setExpanded] = useState(false);
  const calm = settings.reduceMotion || reducedMotionOS;

  useEffect(() => {
    if (calm) return;
    // Slow, unobtrusive breathing between IDLE and LISTENING.
    const id = window.setInterval(() => {
      setState((prev) => (prev === 'IDLE' ? 'LISTENING' : 'IDLE'));
    }, 6400);
    return () => window.clearInterval(id);
  }, [calm]);

  useEffect(() => {
    const el = document.documentElement;
    el.lang = locale;
    el.dir = dir;
  }, [locale, dir]);

  // Transparent window: let the desktop show through.
  useEffect(() => {
    document.documentElement.classList.add('assistant-surface');
    document.body.classList.add('assistant-surface');
    return () => {
      document.documentElement.classList.remove('assistant-surface');
      document.body.classList.remove('assistant-surface');
    };
  }, []);

  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = useCallback((event: React.PointerEvent) => {
    dragRef.current = { x: event.screenX, y: event.screenY };
  }, []);

  /**
   * Drag vs. click: only treat it as a drag once the pointer has travelled a
   * few pixels, so a plain click still toggles the panel.
   */
  const onPointerUp = useCallback(
    (event: React.PointerEvent) => {
      const start = dragRef.current;
      dragRef.current = null;
      if (!start) return;
      const moved = Math.hypot(event.screenX - start.x, event.screenY - start.y);
      if (moved > 4) return; // it was a drag
      setExpanded((v) => !v);
    },
    [],
  );

  // The window is frameless, so dragging is delegated to the shell.
  const beginWindowDrag = useCallback((event: React.PointerEvent) => {
    if (event.button !== 0) return;
    void windowStartDragging();
  }, []);

  const tint = STATE_COLORS[state];

  return (
    <div
      className="assistant-root relative h-[100dvh] w-[100dvw] select-none overflow-hidden"
      style={{ background: 'transparent' }}
    >
      <div className="grid h-full w-full place-items-center p-1">
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className={cn(
            'relative origin-center',
            expanded ? 'h-full w-full' : 'h-[86%] w-[86%]',
          )}
        >
          {!expanded ? (
            <button
              type="button"
              aria-label={t('assistant.title')}
              onPointerDown={(event) => {
                onPointerDown(event);
                beginWindowDrag(event);
              }}
              onPointerUp={onPointerUp}
              className="block h-full w-full cursor-grab rounded-full outline-none transition-transform duration-200 hover:scale-[1.04] focus-visible:ring-1 focus-visible:ring-jade-200/70 active:cursor-grabbing"
            >
              <Orb state={state} expanded={false} />
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass flex h-full w-full flex-col items-stretch justify-between rounded-2xl p-2"
              style={{ borderColor: tint.line }}
            >
              <div
                onPointerDown={beginWindowDrag}
                className="flex cursor-grab items-center gap-1.5 active:cursor-grabbing"
              >
                <span className="h-1 w-1 rounded-full" style={{ backgroundColor: tint.hex }} aria-hidden />
                <span className="truncate text-[9px] text-jade-100/60">{t('assistant.title')}</span>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label={t('common.close')}
                  className="ms-auto grid h-4 w-4 place-items-center rounded text-jade-100/45 hover:text-jade-100"
                >
                  ×
                </button>
              </div>

              <div className="mx-auto my-1 h-10 w-10">
                <Orb state={state} expanded />
              </div>

              <AssistantActions />
            </motion.div>
          )}
        </motion.div>
      </div>
      <span className="sr-only" aria-live="polite">
        {t(`core.${state}`)}
      </span>
    </div>
  );
}

function AssistantActions() {
  const { t } = useAppRaw();
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => void showMainWindow()}
        className="rounded-md border border-jade-300/20 bg-jade-300/12 px-1.5 py-1 text-[9px] text-jade-100 transition-colors hover:bg-jade-300/20"
      >
        {t('assistant.openFull')}
      </button>
      <button
        type="button"
        onClick={() => void hideAssistant()}
        className="rounded-md border border-jade-300/10 px-1.5 py-1 text-[9px] text-jade-100/55 transition-colors hover:text-jade-100"
      >
        {t('assistant.hide')}
      </button>
    </div>
  );
}

/** Keeps the exported list of states referenced for the demo cycle docs. */
export const ASSISTANT_STATES = CORE_STATES;
