import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../state/AppContext';
import { JadeCoreScene } from '../../core/jadeCoreScene';
import { JadeCoreFallback } from './JadeCoreFallback';
import { cn } from '../../lib/utils';

type Status = 'probing' | 'live' | 'fallback';

export function JadeCore({
  className,
  interactive = true,
  bloom = true,
}: {
  className?: string;
  interactive?: boolean;
  bloom?: boolean;
}) {
  const { coreState, settings, reducedMotionOS } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<JadeCoreScene | null>(null);
  const [status, setStatus] = useState<Status>('probing');
  const [visible, setVisible] = useState(true);

  const reduceMotion = settings.reduceMotion || reducedMotionOS;

  useEffect(() => {
    if (!canvasRef.current) return;
    if (!JadeCoreScene.isSupported()) {
      setStatus('fallback');
      return;
    }
    let scene: JadeCoreScene | null = null;
    try {
      scene = new JadeCoreScene(
        canvasRef.current,
        { quality: settings.quality, reduceMotion },
        () => setStatus('fallback'),
      );
      sceneRef.current = scene;
      setStatus('live');
    } catch (err) {
      console.warn('[DIAKO] WebGL2 scene could not start, using fallback visual.', err);
      setStatus('fallback');
      scene?.dispose();
    }
    return () => {
      sceneRef.current = null;
      scene?.dispose();
    };
    // Scene is created once; quality/motion changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setState(coreState);
  }, [coreState]);

  useEffect(() => {
    sceneRef.current?.setQuality(settings.quality);
  }, [settings.quality]);

  useEffect(() => {
    sceneRef.current?.setReduceMotion(reduceMotion);
  }, [reduceMotion]);

  // Pause rendering when the core is scrolled out of view or the tab is hidden.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.02 },
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!visible) {
      scene.pause();
    } else {
      scene.resume();
    }
  }, [visible]);

  useEffect(() => {
    const onVisibility = () => {
      const scene = sceneRef.current;
      if (!scene) return;
      if (document.hidden) scene.pause();
      else if (visible) scene.resume();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [visible]);

  return (
    <div className={cn('relative h-full w-full touch-none', className)}>
      <canvas
        ref={canvasRef}
        className={cn(
          'h-full w-full transition-opacity duration-700',
          status === 'live' ? 'opacity-100' : 'opacity-0',
          interactive ? 'cursor-crosshair' : 'pointer-events-none',
        )}
        aria-hidden
      />
      {status === 'fallback' && <JadeCoreFallback state={coreState} />}
      {status === 'probing' && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="h-24 w-24 animate-spin rounded-full border border-jade-300/25 border-t-jade-300/80" />
        </div>
      )}
      {/* atmospheric overlays above the canvas but below HUD */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,transparent_38%,rgba(2,7,6,0.42)_100%)]" />
      {bloom && <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(2,7,6,0.5),transparent_20%,transparent_78%,rgba(2,7,6,0.62))]" />}
      {interactive && (
        <span className="pointer-events-none absolute inset-x-0 bottom-11 flex justify-center md:bottom-12">
          <span className="text-[8.5px] tracking-[0.18em] text-jade-100/25">DRAG TO ORBIT</span>
        </span>
      )}
    </div>
  );
}
