export type Locale = 'fa' | 'en';
export type Direction = 'rtl' | 'ltr';

const localeTag: Record<Locale, string> = {
  fa: 'fa-IR',
  en: 'en-GB',
};

export function formatNumber(value: number, locale: Locale, digits = 0): string {
  return new Intl.NumberFormat(localeTag[locale], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatPercent(value: number, locale: Locale, digits = 0): string {
  const formatted = formatNumber(value, locale, digits);
  return locale === 'fa' ? `${formatted}٪` : `${formatted}%`;
}

export function formatTime(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(localeTag[locale], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatClock(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(localeTag[locale], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatDate(date: Date, locale: Locale, long = true): string {
  return new Intl.DateTimeFormat(localeTag[locale], {
    weekday: long ? 'long' : undefined,
    day: 'numeric',
    month: long ? 'long' : '2-digit',
    year: long ? undefined : 'numeric',
  }).format(date);
}

/** "۱۲ دقیقه پیش" / "12 min ago" */
export function formatRelative(date: Date, locale: Locale, now = new Date()): string {
  const diffMs = date.getTime() - now.getTime();
  const rtf = new Intl.RelativeTimeFormat(localeTag[locale], { numeric: 'auto' });
  const minutes = Math.round(diffMs / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}

export function formatDuration(seconds: number, locale: Locale): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return locale === 'fa'
    ? `${formatNumber(m, locale)}:${formatNumber(rest, locale).padStart(2, '۰')}`
    : `${m}:${String(rest).padStart(2, '0')}`;
}
