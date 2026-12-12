import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { seedMemoryNotes, type MemoryCategory, type MemoryNote } from '../data/demoData';
import { uid } from '../lib/utils';

interface NewNote {
  text: string;
  category: MemoryCategory;
  importance: number;
}

interface MemoryContextValue {
  notes: MemoryNote[];
  addNote: (note: NewNote) => MemoryNote;
  forget: (id: string) => void;
  undoForget: (note: MemoryNote) => void;
  togglePin: (id: string) => void;
  recall: (id: string) => void;
  lastForgotten: MemoryNote | null;
  clearLastForgotten: () => void;
}

const MemoryContext = createContext<MemoryContextValue | null>(null);

export function MemoryProvider({ children }: { children: ReactNode }) {
  const [notes, setNotes] = useState<MemoryNote[]>(seedMemoryNotes);
  const [lastForgotten, setLastForgotten] = useState<MemoryNote | null>(null);

  const addNote = useCallback((note: NewNote) => {
    const created: MemoryNote = {
      id: uid('mem'),
      customText: note.text,
      category: note.category,
      importance: note.importance,
      pinned: false,
      createdAt: Date.now(),
      lastRecall: null,
      connections: [],
    };
    setNotes((prev) => [created, ...prev]);
    return created;
  }, []);

  const forget = useCallback((id: string) => {
    setNotes((prev) => {
      const found = prev.find((note) => note.id === id);
      if (found) setLastForgotten(found);
      return prev.filter((note) => note.id !== id);
    });
  }, []);

  const undoForget = useCallback((note: MemoryNote) => {
    setNotes((prev) => (prev.some((n) => n.id === note.id) ? prev : [note, ...prev]));
    setLastForgotten(null);
  }, []);

  const togglePin = useCallback((id: string) => {
    setNotes((prev) => prev.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)));
  }, []);

  const recall = useCallback((id: string) => {
    setNotes((prev) =>
      prev.map((note) => (note.id === id ? { ...note, lastRecall: Date.now() } : note)),
    );
  }, []);

  const clearLastForgotten = useCallback(() => setLastForgotten(null), []);

  const value = useMemo(
    () => ({ notes, addNote, forget, undoForget, togglePin, recall, lastForgotten, clearLastForgotten }),
    [notes, addNote, forget, undoForget, togglePin, recall, lastForgotten, clearLastForgotten],
  );

  return <MemoryContext.Provider value={value}>{children}</MemoryContext.Provider>;
}

export function useMemory(): MemoryContextValue {
  const ctx = useContext(MemoryContext);
  if (!ctx) throw new Error('useMemory must be used inside MemoryProvider');
  return ctx;
}

/** Kept for readability at call sites: notes always expose a resolvable label. */
export type NoteWithText = MemoryNote;
