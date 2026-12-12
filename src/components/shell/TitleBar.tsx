import { useEffect, useState } from 'react';
import { useApp } from '../../state/AppContext';
import { detectDesktop, windowClose, windowMinimize, windowStartDragging, windowToggleMaximize } from '../../lib/desktop';
import { cn } from '../../lib/utils';
import { IconMaximize, IconMinimize, IconClose } from '../ui/icons';
import { STATE_COLORS } from '../../lib/stateColors';

/**
 * Slim custom titlebar for the frameless Tauri window.
 *
 * In a browser this component renders `null`, so `npm run dev` looks exactly as
 * it did in v0.2 and the web preview keeps its full-bleed layout. Inside the
 * desktop shell it restores the standard window affordances (drag, minimise,
 * maximise, close) that `decorations: false` removes, without letting the
 * Windows title bar break the cinematic surface.
 */
export function TitleBar() {
  const { t, coreState, desktop } = useApp();
  const [isDesktop, setIsDesktop] = useState(false);
  const [maximized, setMaximized] = useState(false);

  // Detect after mount so the first paint is identical on web and desktop.
  useEffect(() => {
    setIsDesktop(detectDesktop());
  }, []);

  if (!isDesktop) return null;

  const tint = STATE_COLORS[coreState];

  return (
    <header
      data-tauri-drag-region
      onDoubleClick={() => void windowToggleMaximize()}
      className="relative z-30 flex h-9 shrink-0 select-none items-center gap-3 border-b border-jade-300/10 bg-void/70 px-3 backdrop-blur-md"
    >
      {/* drag surface fills the bar; buttons sit above it */}
      <div data-tauri-drag-region className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: tint.hex, boxShadow: `0 0 8px 1px ${tint.glow}` }}
          aria-hidden
        />
        <span className="font-display wordmark shrink-0 text-[10px] tracking-[0.3em] text-jade-100/70">
          DIAKO
        </span>
        <span className="truncate text-[10px] text-jade-100/30">— JADE CORE</span>
        {desktop.available && (
          <span className="latin ms-auto hidden shrink-0 text-[9px] text-jade-100/25 sm:block">
            v{desktop.version} · {desktop.platform}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center">
        <BarButton label={t('desktop.titlebarMinimize')} onClick={() => void windowMinimize()}>
          <IconMinimize className="h-3.5 w-3.5" />
        </BarButton>
        <BarButton
          label={t('desktop.titlebarMaximize')}
          onClick={() => {
            setMaximized((v) => !v);
            void windowToggleMaximize();
          }}
        >
          <IconMaximize className={cn('h-3 w-3', maximized && 'opacity-60')} />
        </BarButton>
        <BarButton label={t('desktop.titlebarClose')} danger onClick={() => void windowClose()}>
          <IconClose className="h-3.5 w-3.5" />
        </BarButton>
      </div>
    </header>
  );
}

function BarButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      // Keep the pointer off the drag region so clicks register.
      onMouseDown={(event) => event.stopPropagation()}
      className={cn(
        'grid h-9 w-9 place-items-center text-jade-100/45 transition-colors',
        danger ? 'hover:bg-alarm/80 hover:text-white' : 'hover:bg-jade-300/12 hover:text-jade-100',
      )}
    >
      {children}
    </button>
  );
}
