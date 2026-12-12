import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { useApp } from './AppContext';
import type { MessageKey } from '../i18n/dictionary';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  key?: MessageKey;
  time: number;
  simulated?: boolean;
}

export interface ChatThread {
  id: string;
  titleKey: MessageKey;
  createdAt: number;
  messages: ChatMessage[];
}

interface ChatContextValue {
  threads: ChatThread[];
  activeId: string;
  activeThread: ChatThread;
  selectThread: (id: string) => void;
  newThread: () => void;
  removeThread: (id: string) => void;
  clearThread: () => void;
  send: (text: string) => void;
  isThinking: boolean;
  stop: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

let counter = 0;
const id = (prefix: string) => `${prefix}-${Date.now()}-${counter++}`;

function seedThreads(): ChatThread[] {
  const now = Date.now();
  return [
    {
      id: 'thread-today',
      titleKey: 'chat.threadToday',
      createdAt: now - 3_600_000,
      messages: [
        { id: 'msg-1', role: 'user', text: '', key: 'm1', time: now - 12 * 60_000 },
        { id: 'msg-2', role: 'assistant', text: '', key: 'm2', time: now - 11 * 60_000, simulated: true },
        { id: 'msg-3', role: 'user', text: '', key: 'm3', time: now - 9 * 60_000 },
        { id: 'msg-4', role: 'assistant', text: '', key: 'm4', time: now - 9 * 60_000, simulated: true },
      ],
    },
    {
      id: 'thread-system',
      titleKey: 'chat.threadSystem',
      createdAt: now - 26 * 3_600_000,
      messages: [
        { id: 'msg-5', role: 'user', text: '', key: 'm5', time: now - 26 * 3_600_000 },
        { id: 'msg-6', role: 'assistant', text: '', key: 'm6', time: now - 26 * 3_600_000 + 4000, simulated: true },
      ],
    },
    {
      id: 'thread-memory',
      titleKey: 'chat.threadMemory',
      createdAt: now - 48 * 3_600_000,
      messages: [
        { id: 'msg-7', role: 'user', text: '', key: 'm7', time: now - 48 * 3_600_000 },
        { id: 'msg-8', role: 'assistant', text: '', key: 'm8', time: now - 48 * 3_600_000 + 5000, simulated: true },
      ],
    },
  ];
}

/** Deterministic keyword routing to pre-written demo replies. */
function replyFor(text: string): MessageKey {
  const value = text.toLowerCase();
  if (/حافظه|یادداشت|memory|note/.test(value) || /حافظه/.test(text)) return 'reply.memory';
  if (/سیستم|منبع|cpu|gpu|ram|system|resource/.test(value)) return 'reply.system';
  if (/برنامه|طرح|اولویت|plan|schedule|priority/.test(value)) return 'reply.plan';
  if (/حفاظت|امنیت|protect|secure|guard/.test(value)) return 'reply.protect';
  if (/سلام|درود|hello|hi|hey/.test(value)) return 'reply.greet';
  if (/میکروفن|صدا|voice|mic|audio/.test(value)) return 'reply.voice';
  return 'reply.default';
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { t, navigate, setCoreState, toast, emergencyStop } = useApp();
  const [threads, setThreads] = useState<ChatThread[]>(seedThreads);
  const [activeId, setActiveId] = useState('thread-today');
  const [isThinking, setIsThinking] = useState(false);
  const timers = useRef<number[]>([]);

  const activeThread = threads.find((thread) => thread.id === activeId) ?? threads[0];

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    setIsThinking(false);
    setCoreState('IDLE');
  }, [clearTimers, setCoreState]);

  const appendMessage = useCallback((threadId: string, message: ChatMessage) => {
    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === threadId ? { ...thread, messages: [...thread.messages, message] } : thread,
      ),
    );
  }, []);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      clearTimers();
      const threadId = activeThread.id;
      appendMessage(threadId, { id: id('msg'), role: 'user', text, time: Date.now() });
      navigate('conversation');
      setIsThinking(true);
      setCoreState('THINKING');

      const thinkTime = 1400 + Math.min(text.length * 12, 1200);
      timers.current.push(
        window.setTimeout(() => {
          if (emergencyStop) {
            setIsThinking(false);
            setCoreState('WARNING');
            appendMessage(threadId, {
              id: id('msg'),
              role: 'assistant',
              text: t('ctrl.killBody'),
              time: Date.now(),
              simulated: true,
            });
            return;
          }
          setIsThinking(false);
          setCoreState('SPEAKING');
          appendMessage(threadId, {
            id: id('msg'),
            role: 'assistant',
            text: '',
            key: replyFor(text),
            time: Date.now(),
            simulated: true,
          });
          toast(t('chat.simulated'), 'info');
        }, thinkTime),
      );
    },
    [activeThread, appendMessage, clearTimers, emergencyStop, navigate, setCoreState, t, toast],
  );

  const selectThread = useCallback((nextId: string) => {
    clearTimers();
    setIsThinking(false);
    setActiveId(nextId);
  }, [clearTimers]);

  const newThread = useCallback(() => {
    clearTimers();
    setIsThinking(false);
    const thread: ChatThread = {
      id: id('thread'),
      titleKey: 'chat.newThread',
      createdAt: Date.now(),
      messages: [],
    };
    setThreads((prev) => [thread, ...prev]);
    setActiveId(thread.id);
  }, [clearTimers]);

  const removeThread = useCallback(
    (threadId: string) => {
      setThreads((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((thread) => thread.id !== threadId);
        if (threadId === activeId) setActiveId(next[0].id);
        return next;
      });
    },
    [activeId],
  );

  const clearThread = useCallback(() => {
    clearTimers();
    setIsThinking(false);
    setThreads((prev) =>
      prev.map((thread) => (thread.id === activeId ? { ...thread, messages: [] } : thread)),
    );
  }, [activeId, clearTimers]);

  const value = useMemo<ChatContextValue>(
    () => ({
      threads,
      activeId,
      activeThread,
      selectThread,
      newThread,
      removeThread,
      clearThread,
      send,
      isThinking,
      stop,
    }),
    [threads, activeId, activeThread, selectThread, newThread, removeThread, clearThread, send, isThinking, stop],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
}
