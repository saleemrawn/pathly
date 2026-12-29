import type { Job, SalaryPeriod } from '@pathly/shared';

/** Fixed, like the app's language. It also writes dates as "20 Dec 2026", which is never unclear. */
const LOCALE = 'en-GB';
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_LENGTH = 'YYYY-MM-DD'.length;
/** Older than this, the date itself says more than the number of days. */
const MAX_DAYS_AGO = 30;

const PERIOD_TEXT: Readonly<Record<SalaryPeriod, string>> = Object.freeze({
  hour: 'an hour',
  day: 'a day',
  week: 'a week',
  month: 'a month',
  year: 'a year',
});

export type Salary = Pick<Job, 'salaryMin' | 'salaryMax' | 'salaryCurrency' | 'salaryPeriod'>;

/** Describes a salary, and says which part of it is unknown. Null when no amount is stated. */
export function formatSalary(salary: Salary): string | null {
  const { salaryCurrency: currency, salaryPeriod: period } = salary;
  const amounts = formatAmounts(salary);
  if (amounts === null) return null;

  const missing = [currency === null && 'currency', period === null && 'period'].filter(Boolean);
  return [
    amounts,
    period !== null && PERIOD_TEXT[period],
    missing.length > 0 && `(${missing.join(' and ')} not stated)`,
  ]
    .filter(Boolean)
    .join(' ');
}

function formatAmounts({ salaryMin, salaryMax, salaryCurrency }: Salary): string | null {
  const formatter = new Intl.NumberFormat(LOCALE, {
    ...(salaryCurrency !== null && { style: 'currency', currency: salaryCurrency }),
    // "€70,000" and "€37.50", but never "€70,000.00".
    trailingZeroDisplay: 'stripIfInteger',
  });
  const format = (amount: number) => formatter.format(amount);
  if (salaryMin !== null && salaryMax !== null) {
    return salaryMin === salaryMax
      ? format(salaryMin)
      : `${format(salaryMin)}–${format(salaryMax)}`;
  }
  if (salaryMin !== null) return `From ${format(salaryMin)}`;
  if (salaryMax !== null) return `Up to ${format(salaryMax)}`;
  return null;
}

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

/** Says when a job was posted, or when it was added if the posting has no date. */
export function formatAge({ postedOn, createdAt }: Pick<Job, 'postedOn' | 'createdAt'>): string {
  return postedOn === null
    ? `Added ${formatDaysAgo(toLocalDate(new Date(createdAt)))}`
    : `Posted ${formatDaysAgo(postedOn)}`;
}

function formatDaysAgo(date: string): string {
  const elapsed = Date.parse(toLocalDate(new Date())) - Date.parse(date);
  const days = Math.max(0, Math.round(elapsed / DAY_MS));
  if (days > MAX_DAYS_AGO) return formatDate(date);
  return new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' }).format(-days, 'day');
}
