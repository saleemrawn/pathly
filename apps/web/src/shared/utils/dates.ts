/** Fixed, like the app's language. It also writes dates as "20 Dec 2026", which is never unclear. */
export const LOCALE = 'en-GB';
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_LENGTH = 'YYYY-MM-DD'.length;
/** Older than this, the date itself says more than the number of days. */
const MAX_DAYS_AGO = 30;

/** Formats a calendar date, such as 2026-12-20. It stays the same day in every time zone. */
export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** The calendar date where the user is, at a moment in time. */
export function toLocalDate(moment: Date): string {
  const sinceUtc = moment.getTimezoneOffset() * 60 * 1000;
  return new Date(moment.getTime() - sinceUtc).toISOString().slice(0, DATE_LENGTH);
}

/** Says how long ago a calendar date was, such as "yesterday", or gives an old date itself. */
export function formatDaysAgo(date: string): string {
  const elapsed = Date.parse(toLocalDate(new Date())) - Date.parse(date);
  const days = Math.max(0, Math.round(elapsed / DAY_MS));
  if (days > MAX_DAYS_AGO) return formatDate(date);
  return new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' }).format(-days, 'day');
}
