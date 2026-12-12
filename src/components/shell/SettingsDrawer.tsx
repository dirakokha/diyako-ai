import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import { Badge, HudButton, Separator, Toggle } from '../ui/primitives';
import { IconClose, IconGlobe, IconLock, IconPulse } from '../ui/icons';

export function SettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale, setLocale, settings, updateSettings, toast } = useApp();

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
                      <span className="micro-label mt-0.5 block !text-[8px]">{dir}</span>
                    </button>
                  ))}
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
                      onChange={(next) => updateSettings({ sound: next })}
                      label={t('settings.sound')}
                      disabled
                    />
                  }
                />
                <SettingRow
                  title={t('settings.demoMode')}
                  desc={t('settings.demoModeDesc')}
                  control={<Badge tone="warn">{t('common.demo')}</Badge>}
                />
              </section>

              <Separator />

              <section>
                <p className="micro-label mb-1.5 flex items-center gap-1.5">
                  <IconLock className="h-3 w-3" />
                  {t('settings.about')}
                </p>
                <p className="text-[11px] leading-relaxed text-jade-100/45">{t('settings.aboutBody')}</p>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-jade-100/45">
                  <span className="num">{t('app.version')}</span>
                  <span>·</span>
                  <span>React · Three.js · Tailwind</span>
                </div>
              </section>
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-jade-300/10 px-5 py-3">
              <span className="flex items-center gap-1.5 text-[9.5px] text-jade-100/40">
                <IconPulse className="h-3 w-3" />
                {t('boot.secure')}
              </span>
              <HudButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  updateSettings({ reduceMotion: false, quality: 'high', sound: false });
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
