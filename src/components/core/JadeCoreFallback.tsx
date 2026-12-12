import { useApp, type CoreState } from '../../state/AppContext';
import { cn } from '../../lib/utils';

/**
 * Pure CSS/SVG fallback when WebGL2 is unavailable (or the GPU context dies).
 * Communicates the same states without pretending to be the real 3D core.
 */
export function JadeCoreFallback({ state, className }: { state: CoreState; className?: string }) {
  const { t, settings } = useApp();
  const isWarn = state === 'WARNING';
  const active = state !== 'IDLE';
  const accent = isWarn ? '#ffb357' : '#5cf2c0';
  const accentSoft = isWarn ? 'rgba(255,179,87,0.5)' : 'rgba(92,242,192,0.5)';

  return (
    <div
      className={cn('relative grid h-full w-full place-items-center overflow-hidden', className)}
      aria-label={t('core.fallback')}
      role="img"
    >
      <div
        className="absolute inset-0 opacity-80"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(16,185,129,0.16), transparent 42%), radial-gradient(circle at 50% 52%, #04120d, #020706 72%)',
        }}
      />
      <div
        className={cn('relative aspect-square w-[min(52vh,420px)]', !settings.reduceMotion && 'spin-42')}
        style={{ filter: `drop-shadow(0 0 34px ${accentSoft})` }}
      >
        <svg viewBox="0 0 400 400" className="h-full w-full">
          <defs>
            <radialGradient id="fallback-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#eafff6" stopOpacity="0.95" />
              <stop offset="26%" stopColor={accent} stopOpacity="0.55" />
              <stop offset="62%" stopColor="#0f8f67" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#020706" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="150" fill="url(#fallback-core)" />
          {[150, 128, 100, 74].map((r, i) => (
            <circle
              key={r}
              cx="200"
              cy="200"
              r={r}
              fill="none"
              stroke={accent}
              strokeOpacity={0.32 - i * 0.05}
              strokeWidth={1}
              strokeDasharray={i % 2 ? '3 9' : '1 5'}
            />
          ))}
          <path
            d="M200 84 L301 142 L301 258 L200 316 L99 258 L99 142 Z"
            fill="none"
            stroke={accent}
            strokeOpacity={0.55}
            strokeWidth={1.2}
          />
          <path
            d="M200 84 L200 200 L301 258 M200 200 L99 258 M200 200 L301 142"
            fill="none"
            stroke={accent}
            strokeOpacity={0.22}
            strokeWidth={1}
          />
          <circle cx="200" cy="200" r={active ? 34 : 26} fill={accent} opacity={isWarn ? 0.35 : 0.5}>
            {!settings.reduceMotion && (
              <animate attributeName="r" values="24;34;24" dur={active ? '1.6s' : '3.6s'} repeatCount="indefinite" />
            )}
          </circle>
          <circle cx="200" cy="200" r="10" fill="#eafff6" />
        </svg>
      </div>
      <span className="absolute bottom-4 rounded-md border border-dashed border-jade-300/25 bg-black/40 px-2 py-1 font-display text-[9px] uppercase tracking-[0.18em] text-jade-200/70">
        {t('core.fallback')}
      </span>
    </div>
  );
}
