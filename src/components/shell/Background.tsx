/**
 * Global atmosphere layer: layered radial glows, a faint perspective grid,
 * scanning band and slow drifting light. Purely decorative.
 */
export function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-void" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(17,92,71,0.34), transparent 62%), radial-gradient(ellipse 60% 50% at 100% 110%, rgba(12,67,52,0.34), transparent 60%), radial-gradient(ellipse 50% 40% at 0% 100%, rgba(9,48,38,0.4), transparent 65%)',
        }}
      />
      <div className="grid-floor absolute inset-x-0 bottom-0 h-[46vh] opacity-70" />
      <div className="absolute left-1/2 top-0 h-[62vh] w-[70vw] -translate-x-1/2 rounded-full bg-jade-500/6 blur-[120px]" />
      <div className="absolute -left-40 top-1/3 h-80 w-80 rounded-full bg-jade-600/10 blur-[110px]" />
      <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-jade-500/8 blur-[130px]" />
      {/* slow scanning light band */}
      <div className="absolute inset-0 opacity-[0.055]">
        <div className="animate-[sheen_16s_ease-in-out_infinite] h-full w-1/3 bg-gradient-to-r from-transparent via-jade-200 to-transparent blur-2xl" />
      </div>
      <div className="scanlines absolute inset-0" />
    </div>
  );
}
