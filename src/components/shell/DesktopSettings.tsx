import { useApp, type DesktopState } from '../../state/AppContext';
import { cn } from '../../lib/utils';
import { Badge, HudButton, Toggle } from '../ui/primitives';
import { IconDesktop, IconEye, IconEyeOff, IconPower, IconTray } from '../ui/icons';

/**
 * Desktop-only settings section.
 *
 * Rendered inside the existing SettingsDrawer so the visual language is
 * unchanged. On the web (`desktop.available === false`) it collapses to a
 * single explanatory line instead of showing dead controls — the browser build
 * must never imply it can manage Windows startup or the tray.
 */
export function DesktopSettings({ desktop }: { desktop: DesktopState }) {
  const { t } = useApp();

  if (!desktop.available) {
    return (
      <section>
        <p className="micro-label mb-2 flex items-center gap-1.5">
          <IconDesktop className="h-3 w-3" />
          {t('desktop.section')}
        </p>
        <p className="rounded-md border border-jade-300/10 bg-black/25 px-3 py-2 text-[11px] leading-relaxed text-jade-100/45">
          {t('desktop.browserNotice')}
        </p>
      </section>
    );
  }

  const { prefs } = desktop;

  return (
    <section>
      <p className="micro-label mb-2 flex items-center justify-between gap-1.5">
        <span className="flex items-center gap-1.5">
          <IconDesktop className="h-3 w-3" />
          {t('desktop.section')}
        </span>
        <span className="latin text-[9px] font-normal normal-case tracking-normal text-jade-100/30">
          {desktop.platform} · {desktop.version}
        </span>
      </p>

      {/* ---- startup -------------------------------------------------- */}
      <SettingRow
        title={t('desktop.startup')}
        desc={t('desktop.startupDesc')}
        control={
          <Toggle
            checked={desktop.autostart}
            disabled={desktop.autostartBusy}
            onChange={(next) => void desktop.toggleAutostart(next)}
            label={t('desktop.startup')}
          />
        }
      />
      <p
        className={cn(
          'mb-2 flex items-center gap-1.5 text-[10px]',
          desktop.autostart ? 'text-jade-200/80' : 'text-jade-100/40',
        )}
        aria-live="polite"
      >
        <span
          className={cn(
            'h-1 w-1 shrink-0 rounded-full',
            desktop.autostart ? 'bg-jade-300' : 'bg-jade-100/25',
          )}
        />
        {desktop.autostart ? t('desktop.startupOn') : t('desktop.startupOff')}
        <span className="ms-auto text-jade-100/25">{t('desktop.verified')}</span>
      </p>

      {/* ---- floating assistant --------------------------------------- */}
      <SettingRow
        title={t('desktop.assistant')}
        desc={t('desktop.assistantDesc')}
        control={
          <Toggle
            checked={prefs.launchAssistant}
            onChange={(next) => desktop.setPref('launchAssistant', next)}
            label={t('desktop.assistant')}
          />
        }
      />
      <div className="mb-2 flex items-center gap-1.5">
        <HudButton
          size="sm"
          variant="ghost"
          onClick={desktop.showAssistantWindow}
          disabled={desktop.assistantVisible}
          icon={<IconEye className="h-3 w-3" />}
        >
          {t('desktop.assistantShow')}
        </HudButton>
        <HudButton
          size="sm"
          variant="ghost"
          onClick={desktop.hideAssistantWindow}
          disabled={!desktop.assistantVisible}
          icon={<IconEyeOff className="h-3 w-3" />}
        >
          {t('desktop.assistantHide')}
        </HudButton>
      </div>

      {/* ---- start minimized ------------------------------------------ */}
      <SettingRow
        title={t('desktop.startMinimized')}
        desc={t('desktop.startMinimizedDesc')}
        control={
          <Toggle
            checked={prefs.startMinimized}
            onChange={(next) => desktop.setPref('startMinimized', next)}
            label={t('desktop.startMinimized')}
          />
        }
      />

      {/* ---- close button behaviour ----------------------------------- */}
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] text-jade-100/80">{t('desktop.closeBehavior')}</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-jade-100/40">
            {t('desktop.closeBehaviorDesc')}
          </p>
        </div>
        <div className="flex shrink-0 gap-1 rounded-md border border-jade-300/12 bg-black/30 p-0.5">
          {([true, false] as const).map((toTray) => (
            <button
              key={String(toTray)}
              type="button"
              aria-pressed={prefs.closeToTray === toTray}
              onClick={() => desktop.setPref('closeToTray', toTray)}
              className={cn(
                'rounded px-2 py-0.5 text-[10px] transition-colors',
                prefs.closeToTray === toTray ? 'bg-jade-300/15 text-jade-100' : 'text-jade-100/40',
              )}
            >
              {toTray ? t('desktop.closeToTray') : t('desktop.closeQuit')}
            </button>
          ))}
        </div>
      </div>

      {/* ---- tray + quit ---------------------------------------------- */}
      <div className="mt-2 rounded-md border border-jade-300/10 bg-black/25 px-3 py-2">
        <p className="flex items-center gap-1.5 text-[11px] text-jade-100/70">
          <IconTray className="h-3 w-3" />
          {t('desktop.tray')}
          <Badge tone="ok" className="ms-auto">
            {t('desktop.verified')}
          </Badge>
        </p>
        <p className="mt-1 text-[10px] leading-relaxed text-jade-100/40">{t('desktop.trayDesc')}</p>
        <HudButton
          size="sm"
          variant="danger"
          className="mt-2 w-full"
          onClick={desktop.quit}
          icon={<IconPower className="h-3 w-3" />}
        >
          {t('desktop.quit')}
        </HudButton>
      </div>
    </section>
  );
}

function SettingRow({
  title,
  desc,
  control,
}: {
  title: string;
  desc: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <div className="min-w-0">
        <p className="text-[12px] text-jade-100/80">{title}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-jade-100/40">{desc}</p>
      </div>
      {control}
    </div>
  );
}
