import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { STATE_COLORS, STATE_GLYPH } from '../../lib/stateColors';
import type { CoreState } from '../../state/AppContext';

export function CornerBrackets({ className }: { className?: string }) {
  return (
    <span className={cn('pointer-events-none absolute inset-0', className)} aria-hidden>
      <span className="hud-corner left-0 top-0 border-l border-t" />
      <span className="hud-corner right-0 top-0 border-r border-t" />
      <span className="hud-corner bottom-0 left-0 border-b border-l" />
      <span className="hud-corner bottom-0 right-0 border-b border-r" />
    </span>
  );
}

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'glass' | 'soft' | 'bare';
  corners?: boolean;
  glow?: boolean;
}

export function Panel({ children, className, variant = 'glass', corners = true, glow = false, ...rest }: PanelProps) {
  return (
    <div
      className={cn(
        'relative rounded-xl',
        variant === 'glass' && 'glass',
        variant === 'soft' && 'glass-soft',
        variant === 'bare' && 'border border-jade-300/10 bg-black/20',
        glow && 'shadow-[0_0_50px_-12px_rgba(67,216,164,0.35)]',
        className,
      )}
      {...rest}
    >
      {corners && <CornerBrackets />}
      {children}
    </div>
  );
}

export function PanelHeader({
  title,
  hint,
  action,
  className,
}: {
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 pb-2 pt-3.5', className)}>
      <div className="flex min-w-0 items-center gap-2">
        <span className="h-1 w-1 shrink-0 rounded-full bg-jade-300 shadow-[0_0_8px_2px_rgba(67,216,164,0.5)]" />
        <h3 className="truncate font-display text-[10px] font-medium uppercase tracking-[0.2em] text-jade-100/80">
          {title}
        </h3>
        {hint ? <span className="micro-label truncate normal-case tracking-normal">{hint}</span> : null}
      </div>
      {action}
    </div>
  );
}

/**
 * State identity chip: glyph + label + optional numeral.
 * Colour reinforces the state; the glyph and the Persian/English word carry it.
 */
export function CoreStatusChip({
  state,
  label,
  size = 'md',
  showIndex,
  className,
}: {
  state: CoreState;
  label: string;
  size?: 'sm' | 'md';
  showIndex?: string;
  className?: string;
}) {
  const color = STATE_COLORS[state];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border font-medium',
        size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]',
        className,
      )}
      style={{ borderColor: color.line, backgroundColor: color.soft, color: color.text }}
    >
      <span aria-hidden className="text-[10px] leading-none" style={{ color: color.hex }}>
        {STATE_GLYPH[state]}
      </span>
      <span>{label}</span>
      {showIndex ? <span className="num text-[9px] text-jade-100/40">/{showIndex}</span> : null}
    </span>
  );
}

export function StatusDot({
  tone = 'ok',
  pulse = true,
  className,
}: {
  tone?: 'ok' | 'warn' | 'idle' | 'alert';
  pulse?: boolean;
  className?: string;
}) {
  const color =
    tone === 'ok' ? 'bg-jade-300' : tone === 'warn' ? 'bg-ember' : tone === 'alert' ? 'bg-alarm' : 'bg-jade-500';
  return (
    <span className={cn('relative inline-flex h-1.5 w-1.5 shrink-0', className)} aria-hidden>
      <span className={cn('absolute inset-0 rounded-full', color)} />
      {pulse && <span className={cn('absolute -inset-1 animate-ping rounded-full opacity-30', color)} />}
    </span>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'ok' | 'warn' | 'alert' | 'dim';
  className?: string;
}) {
  const tones = {
    neutral: 'border-jade-300/20 bg-jade-300/5 text-jade-200',
    ok: 'border-jade-300/30 bg-jade-300/10 text-jade-100',
    warn: 'border-ember/30 bg-ember/10 text-ember',
    alert: 'border-alarm/35 bg-alarm/10 text-alarm',
    dim: 'border-white/8 bg-white/3 text-jade-100/40',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-display text-[9px] uppercase tracking-[0.14em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

interface HudButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md';
  icon?: ReactNode;
}

export function HudButton({
  children,
  className,
  variant = 'outline',
  size = 'md',
  icon,
  ...rest
}: HudButtonProps) {
  const variants = {
    primary:
      'border-jade-300/50 bg-jade-300/15 text-jade-100 hover:bg-jade-300/25 hover:border-jade-200/70 shadow-[0_0_24px_-8px_rgba(67,216,164,0.6)]',
    outline: 'border-jade-300/20 bg-black/20 text-jade-100/80 hover:border-jade-300/45 hover:text-jade-100',
    ghost: 'border-transparent bg-transparent text-jade-100/55 hover:bg-jade-300/8 hover:text-jade-100',
    danger: 'border-alarm/40 bg-alarm/10 text-alarm hover:bg-alarm/18',
  };
  return (
    <button
      type="button"
      className={cn(
        'group relative inline-flex items-center justify-center gap-2 rounded-lg border font-sans transition-all duration-200 active:scale-[0.98]',
        size === 'sm' ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[22px] w-[42px] shrink-0 rounded-full border transition-all duration-300',
        checked
          ? 'border-jade-300/60 bg-jade-500/40 shadow-[0_0_16px_-2px_rgba(67,216,164,0.55)]'
          : 'border-white/10 bg-black/40',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <span
        className={cn(
          'absolute top-1/2 h-[14px] w-[14px] -translate-y-1/2 rounded-full transition-all duration-300',
          checked
            ? 'left-[24px] bg-jade-100 shadow-[0_0_10px_2px_rgba(127,245,204,0.6)]'
            : 'left-[3px] bg-jade-100/30',
        )}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ value: T; label: ReactNode }>;
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-0.5 rounded-lg border border-jade-300/12 bg-black/30 p-0.5', className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          aria-pressed={value === opt.value}
          className={cn(
            'rounded-md px-2.5 py-1 text-[11px] transition-all duration-200',
            value === opt.value
              ? 'bg-jade-300/15 text-jade-100 shadow-[inset_0_0_0_1px_rgba(67,216,164,0.3)]'
              : 'text-jade-100/45 hover:text-jade-100/80',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Meter({
  value,
  max = 100,
  tone = 'jade',
  height = 4,
  className,
}: {
  value: number;
  max?: number;
  tone?: 'jade' | 'warn' | 'alert';
  height?: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const grad =
    tone === 'jade'
      ? 'from-jade-500 via-jade-300 to-jade-200'
      : tone === 'warn'
        ? 'from-ember/60 via-ember to-amber-200'
        : 'from-alarm/60 via-alarm to-orange-200';
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-white/6', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-500 ease-out', grad)}
        style={{ width: `${pct}%`, boxShadow: '0 0 10px rgba(67,216,164,0.35)' }}
      />
    </div>
  );
}

export function EmptyState({ icon, title, body }: { icon?: ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <div className="text-jade-300/60">{icon}</div>
      <p className="text-sm text-jade-100/80">{title}</p>
      <p className="max-w-xs text-xs leading-relaxed text-jade-100/40">{body}</p>
    </div>
  );
}

export function Separator({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-gradient-to-r from-transparent via-jade-300/15 to-transparent', className)} />;
}

export function DemoTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border border-dashed border-jade-300/25 px-1.5 py-0.5 font-display text-[9px] uppercase tracking-[0.16em] text-jade-200/60',
        className,
      )}
    >
      {children}
    </span>
  );
}
