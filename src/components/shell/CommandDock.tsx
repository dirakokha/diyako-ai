import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../state/AppContext';
import { useChat } from '../../state/ChatContext';
import { cn } from '../../lib/utils';
import { IconMic, IconSend, IconTerminal, IconWave } from '../ui/icons';
import { Badge } from '../ui/primitives';
import type { MessageKey } from '../../i18n/dictionary';

const SUGGESTIONS: MessageKey[] = ['cc.quick.day', 'cc.quick.memory', 'cc.quick.system', 'cc.quick.protect'];

const SIMULATED_VOICE: string[] = [
  'خلاصهٔ وضعیت سیستم را بگو',
  'برنامهٔ امروز را مرتب کن',
  'حافظه را مرور کن',
];

export function CommandDock({ compact = false }: { compact?: boolean }) {
  const { t, setCoreState: session } = useApp();
  const { send, isThinking } = useChat();
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listenTimer = useRef<number | null>(null);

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
        {showSuggestions && !compact && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mb-2 flex flex-wrap gap-1.5"
          >
            {SUGGESTIONS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => submit(t(key))}
                className="rounded-md border border-jade-300/15 bg-void/60 px-2.5 py-1 text-[11px] text-jade-100/60 backdrop-blur-sm transition-colors hover:border-jade-300/35 hover:text-jade-100"
              >
                {t(key)}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          'glass relative flex items-center gap-2 rounded-xl px-2.5 py-2 transition-shadow duration-300',
          listening && 'border-jade-300/50 shadow-[0_0_44px_-8px_rgba(67,216,164,0.55)]',
        )}
      >
        <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-jade-200/50 to-transparent" />

        <button
          type="button"
          onClick={startListening}
          aria-pressed={listening}
          title={listening ? t('dock.micOn') : t('dock.mic')}
          className={cn(
            'relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-all',
            listening
              ? 'border-jade-200/70 bg-jade-300/20 text-jade-100'
              : 'border-jade-300/15 bg-black/30 text-jade-100/50 hover:border-jade-300/35 hover:text-jade-100/80',
          )}
        >
          {listening ? <IconWave className="h-4 w-4 animate-pulse" /> : <IconMic className="h-4 w-4" />}
          {listening && (
            <span className="absolute inset-0 animate-ping rounded-lg border border-jade-300/40" aria-hidden />
          )}
        </button>

        <div className="relative flex min-w-0 flex-1 items-center">
          <IconTerminal className="me-2 h-3.5 w-3.5 shrink-0 text-jade-300/50" />
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder={listening ? t('dock.micOn') : compact ? t('dock.placeholderCompact') : t('dock.placeholder')}
            aria-label={t('dock.placeholder')}
            className="w-full bg-transparent text-[13px] text-jade-100 placeholder:text-jade-100/45 focus:outline-none"
            dir="auto"
            disabled={listening}
          />
        </div>

        <Badge tone="dim" className="hidden shrink-0 md:inline-flex">
          {t('dock.demo')}
        </Badge>

        <span className="hidden items-center gap-1 font-display text-[9px] uppercase tracking-[0.16em] text-jade-100/40 lg:flex">
          Enter ⏎
        </span>

        <button
          type="button"
          onClick={() => submit()}
          disabled={!draft.trim() || isThinking}
          aria-label={t('chat.send')}
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-all',
            draft.trim() && !isThinking
              ? 'border-jade-300/50 bg-jade-300/20 text-jade-100 hover:bg-jade-300/30'
              : 'border-jade-300/10 bg-black/30 text-jade-100/40',
          )}
        >
          <IconSend className="h-4 w-4 rtl:-scale-x-100" />
        </button>
      </div>

      <p className="mt-1.5 px-1 text-center text-[10px] text-jade-100/45">{t('common.demoNotice')}</p>
    </div>
  );
}
