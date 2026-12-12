import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';
import { useChat, type ChatThread } from '../state/ChatContext';
import { useSystem } from '../state/SystemContext';
import { formatTime } from '../lib/format';
import { cn } from '../lib/utils';
import { Badge, HudButton, Panel, StatusDot } from '../components/ui/primitives';
import { IconChat, IconMic, IconPlus, IconSend, IconTrash, IconWave } from '../components/ui/icons';
import type { MessageKey } from '../i18n/dictionary';

export function Conversation() {
  const { t, locale, coreState, setCoreState, navigate, playSound } = useApp();
  const { threads, activeThread, selectThread, newThread, removeThread, clearThread, send, isThinking, stop } = useChat();
  const { telemetry } = useSystem();
  const [draft, setDraft] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages = activeThread?.messages ?? [];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, isThinking]);

  const submit = () => {
    if (!draft.trim()) return;
    send(draft);
    setDraft('');
  };

  const suggestions: MessageKey[] = ['cc.quick.day', 'cc.quick.memory', 'cc.quick.system', 'cc.quick.protect'];

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-3 xl:grid-cols-[260px_1fr]">
      {/* thread rail */}
      <Panel className="hidden min-h-0 flex-col overflow-hidden xl:flex">
        <div className="flex items-center justify-between px-3 pb-2 pt-3">
          <span className="micro-label">{t('chat.threads')}</span>
          <button
            type="button"
            onClick={newThread}
            aria-label={t('chat.newThread')}
            className="grid h-6 w-6 place-items-center rounded border border-jade-300/20 text-jade-100/60 transition-colors hover:border-jade-300/45 hover:text-jade-100"
          >
            <IconPlus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {threads.map((thread: ChatThread) => {
            const active = thread.id === activeThread.id;
            const last = thread.messages[thread.messages.length - 1];
            return (
              <div
                key={thread.id}
                className={cn(
                  'group relative flex items-start gap-2 rounded-lg px-2 py-2 transition-colors',
                  active ? 'bg-jade-300/10' : 'hover:bg-white/5',
                )}
              >
                {active && (
                  <span className="absolute inset-y-2 start-0 w-px bg-jade-200/70 shadow-[0_0_8px_1px_rgba(127,245,204,0.6)]" />
                )}
                <button type="button" onClick={() => selectThread(thread.id)} className="min-w-0 flex-1 text-start">
                  <p className={cn('truncate text-[12px]', active ? 'text-jade-100' : 'text-jade-100/60')}>
                    {t(thread.titleKey)}
                  </p>
                  <p className="truncate text-[10px] text-jade-100/45">
                    {last ? (last.key ? t(last.key) : last.text) : '—'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => removeThread(thread.id)}
                  aria-label={t('common.delete')}
                  className="mt-0.5 text-jade-100/25 opacity-0 transition-opacity hover:text-alarm group-hover:opacity-100"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
        <div className="border-t border-jade-300/8 p-3">
          <div className="rounded-lg border border-jade-300/10 bg-black/25 p-2.5">
            <div className="flex items-center justify-between">
              <span className="micro-label">{t('cc.telemetry')}</span>
              <StatusDot tone="ok" />
            </div>
            <div className="mt-2 space-y-1.5 text-[10px]">
              <Row label={t('sys.cpu')} value={`${Math.round(telemetry.cpu)}%`} />
              <Row label={t('sys.gpu')} value={`${Math.round(telemetry.gpu)}%`} />
              <Row label={t('sys.ram')} value={`${telemetry.ramUsedGb.toFixed(1)} GB`} />
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-jade-100/45">{t('chat.demoReplyNote')}</p>
        </div>
      </Panel>

      {/* channel */}
      <Panel className="flex min-h-0 flex-col overflow-hidden" corners={false}>
        <header className="flex items-center justify-between gap-3 border-b border-jade-300/10 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="relative grid h-8 w-8 place-items-center rounded-lg border border-jade-300/25 bg-jade-300/10">
              <IconChat className="h-4 w-4 text-jade-200" />
              <span className="absolute -end-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-jade-300 shadow-[0_0_8px_2px_rgba(67,216,164,0.7)]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] text-jade-100">{t(activeThread.titleKey)}</p>
              <p className="flex items-center gap-1.5 text-[10px] text-jade-100/40">
                <StatusDot tone="ok" pulse={false} />
                {t('common.online')} · {t('chat.subtitle')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="dim">{t('chat.simulated')}</Badge>
            <button
              type="button"
              onClick={clearThread}
              className="text-[10px] text-jade-100/40 transition-colors hover:text-jade-100/70"
            >
              {t('chat.clear')}
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6" aria-live="polite">
          {messages.length === 0 && !isThinking ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <div className="relative grid h-16 w-16 place-items-center rounded-full border border-jade-300/20">
                <div className="absolute inset-0 spin-18 rounded-full border border-dashed border-jade-300/20" />
                <IconChat className="h-6 w-6 text-jade-300/70" />
              </div>
              <div>
                <p className="text-sm text-jade-100/80">{t('chat.emptyTitle')}</p>
                <p className="mt-1 text-[12px] text-jade-100/45">{t('chat.emptyBody')}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {suggestions.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => send(t(key))}
                    className="rounded-md border border-jade-300/15 bg-black/30 px-2.5 py-1 text-[11px] text-jade-100/55 transition-colors hover:border-jade-300/40 hover:text-jade-100"
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ul className="mx-auto flex max-w-3xl flex-col gap-4">
              {messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <motion.li
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className={cn('flex gap-2.5', isUser ? 'flex-row-reverse' : 'flex-row')}
                  >
                    <span
                      className={cn(
                        'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border font-display text-[9px] tracking-wider',
                        isUser
                          ? 'border-jade-300/15 bg-white/5 text-jade-100/50'
                          : 'border-jade-300/35 bg-jade-300/10 text-jade-100',
                      )}
                    >
                      {isUser ? (locale === 'fa' ? 'شما' : 'YOU') : 'DI'}
                    </span>
                    <div className={cn('min-w-0 max-w-[85%]', isUser ? 'items-end text-end' : 'items-start')}>
                      <div
                        className={cn(
                          'relative rounded-xl border px-3.5 py-2.5 text-[13px] leading-[1.95]',
                          isUser
                            ? 'border-jade-300/12 bg-white/5 text-jade-100/85'
                            : 'border-jade-300/18 bg-[linear-gradient(160deg,rgba(12,67,52,0.35),rgba(3,16,11,0.5))] text-jade-50/95 shadow-[inset_0_1px_0_rgba(184,255,228,0.06)]',
                        )}
                      >
                        {!isUser && (
                          <span className="absolute inset-y-2 start-0 w-px bg-gradient-to-b from-transparent via-jade-300/50 to-transparent" />
                        )}
                        <p dir="auto" className="prose-fa whitespace-pre-wrap text-start">
                          {message.text || (message.key ? t(message.key) : '')}
                        </p>
                      </div>
                      <div className={cn('mt-1 flex items-center gap-2 text-[10px] text-jade-100/45', isUser && 'flex-row-reverse')}>
                        <span className="num">{formatTime(new Date(message.time), locale)}</span>
                        {message.simulated && <span className="text-jade-300/50">{t('common.simulated')}</span>}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
              <AnimatePresence>
                {isThinking && (
                  <motion.li
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2.5"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-md border border-jade-300/35 bg-jade-300/10 font-display text-[9px] text-jade-100">
                      DI
                    </span>
                    <div className="flex items-center gap-2 rounded-xl border border-jade-300/15 bg-black/25 px-3 py-2">
                      <span className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="h-1.5 w-1.5 rounded-full bg-jade-300/80"
                            style={{ animation: `pulse-dot 1.1s ease-in-out ${i * 0.16}s infinite` }}
                          />
                        ))}
                      </span>
                      <span className="text-[11px] text-jade-100/45">{t('chat.thinking')}</span>
                    </div>
                  </motion.li>
                )}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {/* composer */}
        <div className="border-t border-jade-300/10 bg-black/25 p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !voiceMode;
                setVoiceMode(next);
                setCoreState(next ? 'LISTENING' : 'IDLE');
                if (next) playSound('listening');
              }}
              aria-pressed={voiceMode}
              aria-label={t('dock.mic')}
              className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-all',
                voiceMode
                  ? 'border-jade-200/60 bg-jade-300/20 text-jade-100 shadow-[0_0_24px_-4px_rgba(67,216,164,0.5)]'
                  : 'border-jade-300/15 text-jade-100/45 hover:border-jade-300/35 hover:text-jade-100/80',
              )}
            >
              {voiceMode ? <IconWave className="h-4 w-4 animate-pulse" /> : <IconMic className="h-4 w-4" />}
            </button>

            <div className="relative flex-1">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') submit();
                }}
                placeholder={voiceMode ? t('dock.micOn') : t('chat.placeholder')}
                aria-label={t('chat.placeholder')}
                dir="auto"
                className="w-full rounded-lg border border-jade-300/15 bg-void/60 px-3.5 py-2.5 pe-16 text-[13px] text-jade-100 placeholder:text-jade-100/45 transition-colors focus:border-jade-300/40 focus:outline-none"
              />
              <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 font-display text-[9px] uppercase tracking-[0.16em] text-jade-100/40">
                {t('dock.hint')}
              </span>
            </div>

            {isThinking ? (
              <HudButton variant="ghost" onClick={stop} className="h-10 shrink-0">
                {t('chat.stop')}
              </HudButton>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={!draft.trim()}
                aria-label={t('chat.send')}
                className={cn(
                  'grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-all',
                  draft.trim()
                    ? 'border-jade-300/45 bg-jade-300/18 text-jade-100 hover:bg-jade-300/28'
                    : 'border-jade-300/10 bg-black/30 text-jade-100/40',
                )}
              >
                <IconSend className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1">
            <span className="text-[10px] text-jade-100/45">{t('common.demoNotice')}</span>
            <button
              type="button"
              onClick={() => navigate('control')}
              className="text-[10px] text-jade-300/50 hover:text-jade-200"
            >
              {t('nav.control')}
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-jade-100/45">{label}</span>
      <span className="num text-jade-200/75">{value}</span>
    </div>
  );
}
