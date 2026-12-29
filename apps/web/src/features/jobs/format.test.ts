import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { formatAge, formatSalary, type Salary } from './format';

const YEARLY: Salary = {
  salaryMin: 70_000,
  salaryMax: 85_000,
  salaryCurrency: 'EUR',
  salaryPeriod: 'year',
};

describe('formatSalary', () => {
  test.each<[string, Partial<Salary>, string | null]>([
    ['a range', {}, '€70,000–€85,000 a year'],
    ['one amount', { salaryMax: 70_000 }, '€70,000 a year'],
    ['a minimum only', { salaryMax: null }, 'From €70,000 a year'],
    ['a maximum only', { salaryMin: null }, 'Up to €85,000 a year'],
    [
      'an hourly rate with cents',
      { salaryMin: 37.5, salaryMax: 37.5, salaryPeriod: 'hour' },
      '€37.50 an hour',
    ],
    ['no currency', { salaryCurrency: null }, '70,000–85,000 a year (currency not stated)'],
    ['no period', { salaryPeriod: null }, '€70,000–€85,000 (period not stated)'],
    [
      'neither',
      { salaryCurrency: null, salaryPeriod: null },
      '70,000–85,000 (currency and period not stated)',
    ],
    ['no amounts', { salaryMin: null, salaryMax: null }, null],
  ])('describes %s', (_case, changes, expected) => {
    expect(formatSalary({ ...YEARLY, ...changes })).toBe(expected);
  });
});

describe('formatAge', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 29, 9, 0) });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test.each([
    ['2026-12-29', 'Posted today'],
    ['2026-12-28', 'Posted yesterday'],
    ['2026-12-20', 'Posted 9 days ago'],
    ['2026-11-28', 'Posted 28 Nov 2026'],
    // Allowed when saving, because the server's day can be ahead of the browser's.
    ['2026-12-30', 'Posted today'],
  ])('describes a job posted on %s as "%s"', (postedOn, expected) => {
    expect(formatAge({ postedOn, createdAt: new Date().toISOString() })).toBe(expected);
  });

  test('says when it was added if the posting has no date', () => {
    const createdAt = new Date(2026, 11, 28, 23, 30).toISOString();

    expect(formatAge({ postedOn: null, createdAt })).toBe('Added yesterday');
  });
});
