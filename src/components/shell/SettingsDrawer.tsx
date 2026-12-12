import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import { Badge, HudButton, Separator, Toggle } from '../ui/primitives';
import { IconClose, IconGlobe, IconLock, IconPulse } from '../ui/icons';
import { CORE_STATES } from '../../state/AppContext';
import { STATE_COLORS, STATE_GLYPH, STATE_NUMBER } from '../../lib/stateColors';
import { IconCheck } from '../ui/icons';
import { DesktopSettings } from './DesktopSettings';

export function SettingsDrawer() {
  const {
    t,
    settingsOpen: open,
    closeSettings: onClose,
    desktop,
    locale,
    setLocale,
    settings,
    updateSettings,
    toast,
    enableAudio,
    playSound,
    soundReady,
    coreState,
    setCoreState,
  } = useApp();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[2px]"
            aria-hidden
          />
          <motion.aside
            initial={{ x: '110%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '110%', opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="glass fixed inset-y-0 end-0 z-[70] flex w-[min(380px,92vw)] flex-col rounded-s-2xl"
            role="dialog"
            aria-label={t('settings.title')}
          >
            <header className="flex items-center justify-between border-b border-jade-300/10 px-5 py-4">
              <div>
                <p className="micro-label">DIAKO · {t('app.tagline')}</p>
                <h2 className="mt-0.5 text-sm text-jade-100">{t('settings.title')}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close')}
                className="grid h-8 w-8 place-items-center rounded-md border border-jade-300/15 text-jade-100/50 hover:border-jade-300/35 hover:text-jade-100"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              <section>
                <p className="micro-label mb-2 flex items-center gap-1.5">
                  <IconGlobe className="h-3 w-3" />
                  {t('settings.language')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ['fa', 'settings.languageFa', 'RTL'],
                    ['en', 'settings.languageEn', 'LTR'],
                  ] as const).map(([value, key, dir]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setLocale(value)}
                      className={cn(
                        'rounded-lg border px-3 py-2.5 text-start transition-all',
                        locale === value
                          ? 'border-jade-300/40 bg-jade-300/10'
                          : 'border-jade-300/10 bg-black/20 hover:border-jade-300/25',
                      )}
                    >
                      <span className="block text-[12px] text-jade-100/85">{t(key)}</span>
                      <span className="micro-label mt-0.5 block !text-[9px]">{dir}</span>
                    </button>
                  ))}
                </div>
              </section>

              <Separator />

              {/* State identity preview — every state can be audited and tested. */}
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <p className="micro-label">{t('core.preview')}</p>
                  <span className="text-[9px] text-jade-100/30">{t('core.previewHint')}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {CORE_STATES.map((state) => {
                    const tint = STATE_COLORS[state];
                    const active = coreState === state;
                    return (
                      <button
                        key={state}
                        type="button"
                        onClick={() => setCoreState(state)}
                        aria-pressed={active}
                        className={cn(
                          'flex items-center gap-2 rounded-lg border px-2 py-1.5 text-start transition-all',
                          active ? 'bg-white/5' : 'border-jade-300/10 hover:bg-white/5',
                        )}
                        style={active ? { borderColor: tint.line, boxShadow: `0 0 18px -8px ${tint.hex}` } : undefined}
                      >
                        <span
                          aria-hidden
                          className="grid h-5 w-5 shrink-0 place-items-center rounded border text-[10px]"
                          style={{ borderColor: tint.line, color: tint.hex, backgroundColor: tint.soft }}
                        >
                          {STATE_GLYPH[state]}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px]" style={{ color: active ? tint.text : undefined }}>
                            {t(`core.${state}`)}
                          </span>
                          <span className="num block text-[9px] text-jade-100/35">
                            {tint.hex.toUpperCase()} · {STATE_NUMBER[state]}
                          </span>
                        </span>
                        {active && <IconCheck className="h-3 w-3 shrink-0" style={{ color: tint.hex }} />}
                      </button>
                    );
                  })}
                </div>
              </section>

              <Separator />

              <section className="space-y-3">
                <SettingRow
                  title={t('settings.motion')}
                  desc={t('settings.motionDesc')}
                  control={
                    <Toggle
                      checked={settings.reduceMotion}
                      onChange={(next) => updateSettings({ reduceMotion: next })}
                      label={t('settings.motion')}
                    />
                  }
                />
                <SettingRow
                  title={t('settings.quality')}
                  desc={t('settings.qualityDesc')}
                  control={
                    <div className="flex gap-1 rounded-md border border-jade-300/12 bg-black/30 p-0.5">
                      {(['high', 'low'] as const).map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => updateSettings({ quality: level })}
                          className={cn(
                            'rounded px-2 py-0.5 text-[10px] transition-colors',
                            settings.quality === level ? 'bg-jade-300/15 text-jade-100' : 'text-jade-100/40',
                          )}
                        >
                          {level === 'high' ? t('settings.qualityHigh') : t('settings.qualityLow')}
                        </button>
                      ))}
                    </div>
                  }
                />
                <SettingRow
                  title={t('settings.sound')}
                  desc={t('settings.soundDesc')}
                  control={
                    <Toggle
                      checked={settings.sound}
                      onChange={(next) => {
                        updateSettings({ sound: next });
                        if (next) {
                          // a toggle click is itself the gesture that unlocks audio
                          enableAudio();
                          window.setTimeout(() => playSound('success'), 60);
                        }
                      }}
                      label={t('settings.sound')}
                    />
                  }
                />

                {/* Volume — interface effects only; assistant voice has its own bus. */}
                <div className={cn('space-y-1.5', !settings.sound && 'opacity-45')}>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="sfx-volume"
                      className="text-[12px] text-jade-100/80"
                    >
                      {t('settings.volume')}
                    </label>
                    <span className="num text-[11px] text-jade-200/80">
                      {Math.round(settings.volume * 100)}
                      <span className="text-jade-100/40">%</span>
                    </span>
                  </div>
                  <input
                    id="sfx-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(settings.volume * 100)}
                    disabled={!settings.sound}
                    onChange={(event) => {
                      updateSettings({ volume: Number(event.target.value) / 100 });
                    }}
                    onPointerUp={() => playSound('listening')}
                    aria-label={t('settings.volume')}
                    aria-valuetext={`${Math.round(settings.volume * 100)}%`}
                    className="sfx-range w-full"
                  />
                  <p className="text-[10px] leading-relaxed text-jade-100/40">{t('settings.volumeDesc')}</p>
                  <p className="flex items-center gap-1.5 text-[10px] text-jade-100/30">
                    <span
                      className={cn(
                        'h-1 w-1 rounded-full',
                        soundReady ? 'bg-jade-300' : 'bg-jade-100/25',
                      )}
                    />
                    {soundReady ? t('settings.audioReady') : t('settings.audioLocked')}
                  </p>
                </div>
                <SettingRow
                  title={t('settings.demoMode')}
                  desc={t('settings.demoModeDesc')}
                  control={<Badge tone="warn">{t('common.demo')}</Badge>}
                />
              </section>

              <Separator />

              <DesktopSettings desktop={desktop} />

              <Separator />

              <section>
                <p className="micro-label mb-1.5 flex items-center gap-1.5">
                  <IconLock className="h-3 w-3" />
                  {t('settings.about')}
                </p>
                <p className="text-[11px] leading-relaxed text-jade-100/45">{t('settings.aboutBody')}</p>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-jade-100/45">
                  <span className="num">
                    DIAKO {desktop.available && desktop.version ? desktop.version : t('app.version')}
                  </span>
                  <span>·</span>
                  <span>React · Three.js · Tailwind</span>
                </div>
              </section>
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-jade-300/10 px-5 py-3">
              <span className="flex items-center gap-1.5 text-[10px] text-jade-100/40">
                <IconPulse className="h-3 w-3" />
                {t('boot.secure')}
              </span>
              <HudButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  updateSettings({ reduceMotion: false, quality: 'high', sound: true, volume: 0.45 });
                  toast(t('settings.reset'), 'info');
                }}
              >
                {t('settings.reset')}
              </HudButton>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function SettingRow({ title, desc, control }: { title: string; desc: string; control: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[12px] text-jade-100/80">{title}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-jade-100/40">{desc}</p>
      </div>
      {control}
    </div>
  );
}
