import type { Job, SalaryPeriod } from '@pathly/shared';
import { formatDaysAgo, LOCALE, toLocalDate } from '@/shared/utils/dates';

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

/** Says when a job was posted, or when it was added if the posting has no date. */
export function formatAge({ postedOn, createdAt }: Pick<Job, 'postedOn' | 'createdAt'>): string {
  return postedOn === null
    ? `Added ${formatDaysAgo(toLocalDate(new Date(createdAt)))}`
    : `Posted ${formatDaysAgo(postedOn)}`;
}
