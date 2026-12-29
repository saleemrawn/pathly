import type { ApplicationStatus, ApplicationSummary } from '@pathly/shared';
import { describe, expect, test } from 'vitest';
import { JOB } from '@/test/jobsApi';
import {
  filterApplications,
  readView,
  sortApplications,
  sortBy,
  writeView,
  type Column,
  type TableView,
} from './tableView';

const DEFAULT_VIEW: TableView = { show: 'open', sort: 'changed', direction: 'desc' };

function make(
  title: string,
  changes: Partial<ApplicationStatus & { company: string; savedAt: string; changedAt: string }>,
): ApplicationSummary {
  const { company = 'Acme', ...rest } = changes;
  return {
    id: title,
    stage: 'saved',
    closedAs: null,
    savedAt: '2026-12-01T10:00:00.000Z',
    changedAt: '2026-12-01T10:00:00.000Z',
    ...rest,
    job: { ...JOB, title, company },
  };
}

const titles = (applications: ApplicationSummary[]) => applications.map(({ job }) => job.title);

describe('the view in the address', () => {
  test('starts on open applications, the latest change first', () => {
    expect(readView(new URLSearchParams())).toEqual(DEFAULT_VIEW);
  });

  test('survives being written and read', () => {
    const view: TableView = { show: 'closed', sort: 'company', direction: 'desc' };

    expect(readView(new URLSearchParams(writeView(view)))).toEqual(view);
  });

  test('ignores what it does not understand', () => {
    const params = new URLSearchParams('show=none&sort=constructor&direction=up');

    expect(readView(params)).toEqual(DEFAULT_VIEW);
  });
});

describe('sortBy', () => {
  test.each<[Column, string]>([
    ['company', 'asc'],
    ['stage', 'asc'],
    ['saved', 'desc'],
  ])('starts %s in the order "%s", then turns it around', (column, direction) => {
    const first = sortBy(DEFAULT_VIEW, column);
    const second = sortBy(first, column);

    expect(first).toEqual({ show: 'open', sort: column, direction });
    expect(second.direction).not.toBe(direction);
    expect(sortBy(second, column)).toEqual(first);
  });
});

test('filterApplications counts accepted as open', () => {
  const applications = [
    make('Accepted', { stage: 'accepted' }),
    make('Rejected', { stage: 'applied', closedAs: 'rejected' }),
  ];

  expect(titles(filterApplications(applications, 'open'))).toEqual(['Accepted']);
  expect(titles(filterApplications(applications, 'closed'))).toEqual(['Rejected']);
  expect(titles(filterApplications(applications, 'all'))).toEqual(['Accepted', 'Rejected']);
});

describe('sortApplications', () => {
  test.each<[Column, string[]]>([
    ['job', ['developer 2', 'Developer 10', 'Engineer']],
    ['company', ['Engineer', 'developer 2', 'Developer 10']],
    // Closed ones come after every stage.
    ['stage', ['Developer 10', 'Engineer', 'developer 2']],
    ['saved', ['Engineer', 'Developer 10', 'developer 2']],
    ['changed', ['developer 2', 'Developer 10', 'Engineer']],
  ])('sorts by %s, both ways', (sort, expected) => {
    const applications = [
      make('Engineer', {
        company: 'acme',
        stage: 'offer',
        savedAt: '2026-12-01T10:00:00.000Z',
        changedAt: '2026-12-09T10:00:00.000Z',
      }),
      make('Developer 10', {
        company: 'Initech',
        stage: 'applied',
        savedAt: '2026-12-02T10:00:00.000Z',
        changedAt: '2026-12-08T10:00:00.000Z',
      }),
      make('developer 2', {
        company: 'Globex',
        closedAs: 'withdrawn',
        savedAt: '2026-12-03T10:00:00.000Z',
        changedAt: '2026-12-07T10:00:00.000Z',
      }),
    ];
    const before = structuredClone(applications);

    expect(titles(sortApplications(applications, { sort, direction: 'asc' }))).toEqual(expected);
    expect(titles(sortApplications(applications, { sort, direction: 'desc' }))).toEqual(
      expected.toReversed(),
    );
    expect(applications).toEqual(before);
  });

  test('puts the latest change first where two are equal, whichever way it sorts', () => {
    const applications = [
      make('Older', { changedAt: '2026-12-01T10:00:00.000Z' }),
      make('Newer', { changedAt: '2026-12-02T10:00:00.000Z' }),
    ];

    for (const direction of ['asc', 'desc'] as const) {
      expect(titles(sortApplications(applications, { sort: 'stage', direction }))).toEqual([
        'Newer',
        'Older',
      ]);
    }
  });
});
