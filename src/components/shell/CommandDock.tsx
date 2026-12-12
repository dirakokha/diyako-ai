import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../state/AppContext';
import { useChat } from '../../state/ChatContext';
import { cn } from '../../lib/utils';
import { IconMic, IconSend, IconTerminal, IconWave } from '../ui/icons';
import { Badge } from '../ui/primitives';
import type { MessageKey } from '../../i18n/dictionary';
import { STATE_COLORS } from '../../lib/stateColors';

const SUGGESTIONS: MessageKey[] = ['cc.quick.day', 'cc.quick.memory', 'cc.quick.system', 'cc.quick.protect'];

const SIMULATED_VOICE: string[] = [
  'خلاصهٔ وضعیت سیستم را بگو',
  'برنامهٔ امروز را مرتب کن',
  'حافظه را مرور کن',
];

export function CommandDock({ compact = false }: { compact?: boolean }) {
  const { t, setCoreState: session, coreState, playSound } = useApp();
  const { send, isThinking } = useChat();
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [focused, setFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listenTimer = useRef<number | null>(null);
  const color = STATE_COLORS[listening ? 'LISTENING' : coreState];

  const stopListening = () => {
    setListening(false);
    session('IDLE');
    if (listenTimer.current) window.clearTimeout(listenTimer.current);
  };

  const startListening = () => {
    if (listening) {
      stopListening();
      return;
    }
    setListening(true);
    session('LISTENING');
    listenTimer.current = window.setTimeout(() => {
      // simulated transcript, clearly a demo behavior
      setDraft(SIMULATED_VOICE[Math.floor(Math.random() * SIMULATED_VOICE.length)]);
      setListening(false);
      session('IDLE');
      inputRef.current?.focus();
    }, 3200);
  };

  useEffect(
    () => () => {
      if (listenTimer.current) window.clearTimeout(listenTimer.current);
      // leaving the dock mid-listening must not strand the core in LISTENING
      session('IDLE');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const submit = (value?: string) => {
    const text = (value ?? draft).trim();
    if (!text) return;
    send(text);
    setDraft('');
    setShowSuggestions(false);
  };

  return (
    <div className="relative z-20 w-full">
      <AnimatePresence>
        {showSuggestions && !compact && !draft && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="mb-2 flex flex-wrap gap-1.5"
          >
            {SUGGESTIONS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => submit(t(key))}
                className="rounded-md border border-jade-300/12 bg-void/60 px-2.5 py-1 text-[11px] text-jade-100/55 backdrop-blur-sm transition-colors hover:border-jade-300/35 hover:text-jade-100"
              >
                {t(key)}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* The dock is the primary action surface: larger, calmer, state-aware. */}
      <div
        className={cn(
          'relative flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-all duration-500',
          'bg-[linear-gradient(160deg,rgba(9,48,38,0.42),rgba(2,10,8,0.72))] backdrop-blur-xl',
        )}
        style={{
          borderColor: focused || listening ? color.line : 'rgba(67,216,164,0.16)',
          boxShadow: focused
            ? `0 0 0 1px ${color.line}, 0 18px 60px -28px ${color.hex}, inset 0 1px 0 rgba(184,255,228,0.08)`
            : '0 18px 50px -34px rgba(0,0,0,0.9), inset 0 1px 0 rgba(184,255,228,0.06)',
        }}
      >
        <span
          className="pointer-events-none absolute inset-x-10 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${color.text}55, transparent)`,
            transition: 'background 600ms ease',
          }}
        />

        <button
          type="button"
          onClick={startListening}
          aria-pressed={listening}
          title={listening ? t('dock.micOn') : t('dock.mic')}
          className={cn(
            'relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-all',
            listening
              ? 'text-jade-50'
              : 'border-jade-300/15 bg-black/30 text-jade-100/55 hover:border-jade-300/35 hover:text-jade-100/85',
          )}
          style={
            listening
              ? { borderColor: color.line, backgroundColor: color.soft, boxShadow: `0 0 26px -6px ${color.hex}` }
              : undefined
          }
        >
          {listening ? <IconWave className="h-4 w-4 animate-pulse" /> : <IconMic className="h-4 w-4" />}
          {listening && (
            <span
              className="absolute inset-0 animate-ping rounded-xl border"
              style={{ borderColor: STATE_COLORS.LISTENING.line }}
              aria-hidden
            />
          )}
        </button>

        <div className="relative flex min-w-0 flex-1 items-center">
          <IconTerminal className="me-2.5 h-4 w-4 shrink-0 text-jade-300/45" />
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => {
              setShowSuggestions(true);
              setFocused(true);
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder={listening ? t('dock.micOn') : compact ? t('dock.placeholderCompact') : t('dock.placeholder')}
            aria-label={t('dock.placeholder')}
            className="w-full bg-transparent text-[14px] text-jade-100 placeholder:text-jade-100/45 focus:outline-none"
            dir="auto"
            disabled={listening}
          />
        </div>

        <Badge tone="dim" className="hidden shrink-0 lg:inline-flex">
          {t('dock.demo')}
        </Badge>

        <span className="hidden items-center gap-1 text-[9px] text-jade-100/35 xl:flex">
          {t('dock.hint')}
        </span>

        <button
          type="button"
          onClick={() => {
            submit();
            playSound('success');
          }}
          disabled={!draft.trim() || isThinking}
          aria-label={t('chat.send')}
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-all',
            draft.trim() && !isThinking
              ? 'border-jade-300/50 bg-jade-300/20 text-jade-50 hover:bg-jade-300/30'
              : 'border-jade-300/10 bg-black/30 text-jade-100/40',
          )}
          style={
            draft.trim() && !isThinking
              ? { borderColor: STATE_COLORS.IDLE.line, boxShadow: `0 0 24px -8px ${STATE_COLORS.IDLE.hex}` }
              : undefined
          }
        >
          <IconSend className="h-4 w-4 rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  );
}
