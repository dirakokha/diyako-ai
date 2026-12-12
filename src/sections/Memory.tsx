import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useApp } from '../state/AppContext';
import { useMemory, type NoteWithText } from '../state/MemoryContext';
import { formatRelative } from '../lib/format';
import { cn } from '../lib/utils';
import { Badge, EmptyState, HudButton, Meter, Panel, PanelHeader, Segmented } from '../components/ui/primitives';
import { IconClose, IconMemory, IconPin, IconPlus, IconSearch, IconTrash } from '../components/ui/icons';
import type { MessageKey } from '../i18n/dictionary';
import type { MemoryCategory } from '../data/demoData';

const CATEGORIES: Array<{ id: MemoryCategory | 'all'; key: MessageKey }> = [
  { id: 'all', key: 'common.all' },
  { id: 'preference', key: 'mem.cat.preference' },
  { id: 'person', key: 'mem.cat.person' },
  { id: 'project', key: 'mem.cat.project' },
  { id: 'routine', key: 'mem.cat.routine' },
  { id: 'knowledge', key: 'mem.cat.knowledge' },
];

const CATEGORY_COLOR: Record<MemoryCategory, string> = {
  preference: 'text-jade-200',
  person: 'text-jade-100',
  project: 'text-jade-300',
  routine: 'text-jade-200/80',
  knowledge: 'text-jade-100/70',
};

function noteText(note: NoteWithText, t: (key: MessageKey) => string): string {
  if (note.customText) return note.customText;
  return note.textKey ? t(note.textKey) : '';
}

export function Memory() {
  const { t, locale, playSound } = useApp();
  const { notes, addNote, forget, undoForget, togglePin, recall, lastForgotten } = useMemory();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MemoryCategory | 'all'>('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftCategory, setDraftCategory] = useState<MemoryCategory>('preference');
  const [draftImportance, setDraftImportance] = useState(3);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((note) => (pinnedOnly ? note.pinned : true))
      .filter((note) => (category === 'all' ? true : note.category === category))
      .filter((note) => {
        if (!q) return true;
        const text = noteText(note, t).toLowerCase();
        return text.includes(q);
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
  }, [notes, category, query, pinnedOnly, t]);

  const selectedNote = notes.find((note) => note.id === selected);
  const pinned = notes.filter((note) => note.pinned).length;

  const submitNote = () => {
    if (!draft.trim()) return;
    addNote({ text: draft.trim(), category: draftCategory, importance: draftImportance });
    playSound('success');
    setDraft('');
    setAdding(false);
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-3 lg:grid-cols-[340px_1fr] xl:grid-cols-[380px_1fr]">
      {/* lattice + stats */}
      <div className="flex min-h-0 flex-col gap-3">
        <Panel className="relative flex-1 overflow-hidden">
          <PanelHeader
            title={t('mem.lattice')}
            hint={t('mem.latticeHint')}
            action={<Badge tone="dim">{t('common.demo')}</Badge>}
          />
          <MemoryLattice
            notes={notes.map((note) => ({ id: note.id, category: note.category, ring: note.importance }))}
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              recall(id);
            }}
          />
          <div className="grid grid-cols-3 gap-2 border-t border-jade-300/8 p-3">
            <Stat label={t('mem.total')} value={notes.length} />
            <Stat label={t('mem.pinned')} value={pinned} />
            <Stat label={t('mem.integrity')} value="99.2%" />
          </div>
        </Panel>

        <Panel>
          <PanelHeader title={t('mem.category')} />
          <div className="flex flex-wrap gap-1.5 px-4 pb-4">
            {CATEGORIES.map((cat) => {
              const count = cat.id === 'all' ? notes.length : notes.filter((n) => n.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[11px] transition-all',
                    category === cat.id
                      ? 'border-jade-300/40 bg-jade-300/12 text-jade-100'
                      : 'border-jade-300/10 text-jade-100/45 hover:border-jade-300/25 hover:text-jade-100/75',
                  )}
                >
                  {t(cat.key)}
                  <span className="num ms-1.5 text-[9px] text-jade-100/40">{count}</span>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>

      {/* note list */}
      <Panel className="flex min-h-0 flex-col overflow-hidden" corners={false}>
        <div className="flex flex-wrap items-center gap-2 border-b border-jade-300/10 px-3 py-2.5">
          <div className="relative min-w-[160px] flex-1">
            <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-jade-100/40" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('mem.search')}
              aria-label={t('mem.search')}
              dir="auto"
              className="w-full rounded-md border border-jade-300/12 bg-black/30 py-1.5 pe-3 ps-8 text-[12px] text-jade-100 placeholder:text-jade-100/45 focus:border-jade-300/35 focus:outline-none"
            />
          </div>
          <Segmented
            value={pinnedOnly ? 'pin' : 'all'}
            onChange={(next) => setPinnedOnly(next === 'pin')}
            options={[
              { value: 'all', label: t('common.all') },
              { value: 'pin', label: t('mem.pinnedOnly') },
            ]}
            className="hidden sm:inline-flex"
          />
          <HudButton variant="primary" onClick={() => setAdding((v) => !v)} icon={<IconPlus className="h-3.5 w-3.5" />}>
            {t('mem.add')}
          </HudButton>
        </div>

        <AnimatePresence>
          {adding && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-jade-300/10 bg-jade-300/5"
            >
              <div className="space-y-2.5 px-3 py-3">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={t('mem.addPlaceholder')}
                  dir="auto"
                  rows={2}
                  className="w-full resize-none rounded-md border border-jade-300/15 bg-void/60 px-3 py-2 text-[13px] text-jade-100 placeholder:text-jade-100/45 focus:border-jade-300/40 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={draftCategory}
                    onChange={(event) => setDraftCategory(event.target.value as MemoryCategory)}
                    aria-label={t('mem.category')}
                    className="rounded-md border border-jade-300/15 bg-void/70 px-2 py-1.5 text-[11px] text-jade-100/80 focus:border-jade-300/35 focus:outline-none"
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id} className="bg-jade-950">
                        {t(c.key)}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <span className="micro-label">{t('mem.importance')}</span>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDraftImportance(level)}
                        aria-label={`${t('mem.importance')} ${level}`}
                        className={cn(
                          'h-2 w-3 rounded-sm transition-colors',
                          level <= draftImportance ? 'bg-jade-300' : 'bg-white/10',
                        )}
                      />
                    ))}
                  </div>
                  <span className="flex-1" />
                  <HudButton variant="ghost" onClick={() => setAdding(false)}>
                    {t('common.cancel')}
                  </HudButton>
                  <HudButton variant="primary" onClick={submitNote} disabled={!draft.trim()}>
                    {t('mem.addConfirm')}
                  </HudButton>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<IconMemory className="h-6 w-6" />}
              title={t('mem.emptyTitle')}
              body={t('mem.emptyBody')}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
              {filtered.map((note) => {
                const typed = note;
                const isSelected = selected === note.id;
                return (
                  <motion.li key={note.id} layout>
                    <div
                      className={cn(
                        'group relative h-full rounded-lg border p-2.5 transition-all duration-200',
                        isSelected
                          ? 'border-jade-300/40 bg-jade-300/10 shadow-[0_0_28px_-16px_rgba(67,216,164,0.8)]'
                          : 'border-jade-300/10 bg-black/20 hover:border-jade-300/25 hover:bg-black/30',
                      )}
                    >
                      <button type="button" onClick={() => { setSelected(note.id); recall(note.id); }} className="block w-full text-start">
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className={cn('font-display text-[9px] uppercase tracking-[0.16em]', CATEGORY_COLOR[note.category])}>
                            {t(`mem.cat.${note.category}` as MessageKey)}
                          </span>
                          <span className="h-2 w-px bg-jade-300/15" />
                          <span className="flex gap-[2px]" aria-label={`${t('mem.importance')} ${note.importance}`}>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span
                                key={i}
                                className={cn('h-1 w-1 rounded-full', i < note.importance ? 'bg-jade-300/80' : 'bg-white/10')}
                              />
                            ))}
                          </span>
                          {note.pinned && <IconPin className="ms-auto h-3 w-3 text-jade-300/70" />}
                        </div>
                        <p dir="auto" className="text-[12px] leading-[1.9] text-jade-100/80">
                          {noteText(typed, t)}
                        </p>
                        <p className="mt-1.5 text-[10px] text-jade-100/45">
                          {t('mem.lastRecall')}: {note.lastRecall ? formatRelative(new Date(note.lastRecall), locale) : '—'}
                        </p>
                      </button>
                      <div className="absolute end-1.5 top-1.5 flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => togglePin(note.id)}
                          aria-label={note.pinned ? t('common.unpin') : t('common.pin')}
                          className={cn(
                            'grid h-6 w-6 place-items-center rounded transition-colors',
                            note.pinned ? 'text-jade-300' : 'text-jade-100/40 hover:text-jade-100',
                          )}
                        >
                          <IconPin className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => forget(note.id)}
                          aria-label={t('common.forget')}
                          className="grid h-6 w-6 place-items-center rounded text-jade-100/40 transition-colors hover:text-alarm"
                        >
                          <IconTrash className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-jade-300/8 px-4 py-2">
          <p className="text-[10px] text-jade-100/45">{t('mem.demoBanner')}</p>
          <AnimatePresence>
            {lastForgotten && (
              <motion.button
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                type="button"
                onClick={() => undoForget(lastForgotten)}
                className="rounded-md border border-jade-300/25 px-2 py-1 text-[10px] text-jade-200 hover:bg-jade-300/10"
              >
                {t('mem.undo')}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </Panel>

      {/* detail drawer */}
      <AnimatePresence>
        {selectedNote && (
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            className="glass fixed bottom-24 end-4 top-20 z-40 w-[320px] overflow-y-auto rounded-xl p-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="micro-label">{t('mem.detailTitle')}</p>
                <p className={cn('mt-1 font-display text-[9px] uppercase tracking-[0.18em]', CATEGORY_COLOR[selectedNote.category])}>
                  {t(`mem.cat.${selectedNote.category}` as MessageKey)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t('common.close')}
                className="grid h-7 w-7 place-items-center rounded border border-jade-300/15 text-jade-100/50 hover:text-jade-100"
              >
                <IconClose className="h-3.5 w-3.5" />
              </button>
            </div>
            <p dir="auto" className="prose-fa mt-3 text-[13px] text-jade-100/85">
              {noteText(selectedNote, t)}
            </p>
            <div className="mt-4 space-y-2.5">
              <div>
                <div className="mb-1 flex justify-between text-[10px] text-jade-100/40">
                  <span>{t('mem.importance')}</span>
                  <span className="num text-jade-200/80">{selectedNote.importance} / 5</span>
                </div>
                <Meter value={selectedNote.importance} max={5} />
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('mem.created')}</span>
                <span className="num text-jade-200/70">{formatRelative(new Date(selectedNote.createdAt), locale)}</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-jade-100/45">{t('mem.lastRecall')}</span>
                <span className="num text-jade-200/70">
                  {selectedNote.lastRecall ? formatRelative(new Date(selectedNote.lastRecall), locale) : '—'}
                </span>
              </div>
              <div>
                <p className="mb-1 text-[10px] text-jade-100/45">{t('mem.connections')}</p>
                <div className="flex flex-wrap gap-1">
                  {selectedNote.connections.length === 0 && <span className="text-[10px] text-jade-100/45">—</span>}
                  {selectedNote.connections.map((conn) => {
                    const target = notes.find((n) => n.id === conn);
                    if (!target) return null;
                    return (
                      <button
                        key={conn}
                        type="button"
                        onClick={() => setSelected(conn)}
                        className="max-w-full truncate rounded border border-jade-300/15 bg-black/25 px-1.5 py-0.5 text-[10px] text-jade-100/55 hover:border-jade-300/35 hover:text-jade-100"
                      >
                        {noteText(target, t)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <HudButton
                variant="outline"
                size="sm"
                onClick={() => togglePin(selectedNote.id)}
                icon={<IconPin className="h-3.5 w-3.5" />}
              >
                {selectedNote.pinned ? t('common.unpin') : t('common.pin')}
              </HudButton>
              <HudButton
                variant="danger"
                size="sm"
                onClick={() => {
                  forget(selectedNote.id);
                  setSelected(null);
                }}
                icon={<IconTrash className="h-3.5 w-3.5" />}
              >
                {t('common.forget')}
              </HudButton>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="text-center">
      <p className="num text-[15px] text-jade-100/90">{value}</p>
      <p className="micro-label mt-0.5 truncate !text-[9px]">{label}</p>
    </div>
  );
}

function MemoryLattice({
  notes,
  selected,
  onSelect,
}: {
  notes: Array<{ id: string; category: MemoryCategory; ring: number }>;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const center = { x: 170, y: 150 };
  const positions = useMemo(
    () =>
      notes.map((note, index) => {
        const angle = (index / Math.max(notes.length, 1)) * Math.PI * 2 - Math.PI / 2;
        const radius = 42 + note.ring * 12 + (index % 3) * 8;
        return {
          ...note,
          x: center.x + Math.cos(angle) * radius * 1.18,
          y: center.y + Math.sin(angle) * radius * 0.84,
        };
      }),
    [notes],
  );

  return (
    <div className="relative flex-1 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.1),transparent_62%)]" />
      <svg viewBox="0 0 340 300" className="relative h-full w-full" role="img" aria-label="memory lattice">
        {[46, 74, 102].map((r, i) => (
          <ellipse
            key={r}
            cx={center.x}
            cy={center.y}
            rx={r * 1.16}
            ry={r * 0.82}
            fill="none"
            stroke="rgba(67,216,164,0.14)"
            strokeDasharray={i % 2 ? '2 6' : '1 4'}
          />
        ))}
        <ellipse
          cx={center.x}
          cy={center.y}
          rx="118"
          ry="84"
          fill="none"
          stroke="rgba(67,216,164,0.1)"
          strokeDasharray="10 6"
          className="origin-center spin-60"
          style={{ transformBox: 'fill-box' }}
        />
        {positions.map((pos) => (
          <line
            key={`l-${pos.id}`}
            x1={center.x}
            y1={center.y}
            x2={pos.x}
            y2={pos.y}
            stroke={selected === pos.id ? 'rgba(127,245,204,0.55)' : 'rgba(67,216,164,0.1)'}
            strokeWidth="0.7"
          />
        ))}
        <circle cx={center.x} cy={center.y} r="26" fill="rgba(67,216,164,0.08)" />
        <circle cx={center.x} cy={center.y} r="15" fill="rgba(92,242,192,0.14)" stroke="rgba(127,245,204,0.5)" />
        <circle cx={center.x} cy={center.y} r="5" fill="#9dffdd">
          <animate attributeName="opacity" values="1;0.45;1" dur="3.6s" repeatCount="indefinite" />
        </circle>
        <text
          x={center.x}
          y={center.y + 38}
          textAnchor="middle"
          className="fill-jade-200/40"
          style={{ fontSize: 7, letterSpacing: '0.2em', fontFamily: 'Orbitron, sans-serif' }}
        >
          DI-CORE
        </text>
        {positions.map((pos) => (
          <g
            key={pos.id}
            onClick={() => onSelect(pos.id)}
            className="cursor-pointer"
            tabIndex={0}
            role="button"
            aria-label={pos.id}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') onSelect(pos.id);
            }}
          >
            <circle cx={pos.x} cy={pos.y} r="10" fill="transparent" />
            <circle cx={pos.x} cy={pos.y} r="6.5" fill="rgba(5,24,18,0.9)" stroke="rgba(67,216,164,0.4)" />
            <circle
              cx={pos.x}
              cy={pos.y}
              r={selected === pos.id ? 3.6 : 2.6}
              fill={selected === pos.id ? '#b8ffe4' : 'rgba(127,245,204,0.7)'}
            />
            {selected === pos.id && (
              <circle cx={pos.x} cy={pos.y} r="11" fill="none" stroke="rgba(127,245,204,0.6)" strokeDasharray="2 3" />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
