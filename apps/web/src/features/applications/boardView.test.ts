import type { ApplicationStage, ApplicationSummary, CloseReason } from '@pathly/shared';
import { describe, expect, test } from 'vitest';
import { JOB } from '@/test/jobsApi';
import { applyChanges, groupByStage, nextStage, readLayout } from './boardView';
import { writeView } from './tableView';

function make(
  id: string,
  stage: ApplicationStage,
  day: number,
  closedAs: CloseReason | null = null,
): ApplicationSummary {
  const changedAt = `2026-12-0${day}T10:00:00.000Z`;
  return { id, stage, closedAs, savedAt: changedAt, changedAt, job: JOB };
}

const LATER = Date.parse('2026-12-20T10:00:00.000Z');

describe('readLayout', () => {
  test.each([
    ['', 'board'],
    ['view=table', 'table'],
    ['view=list', 'board'],
  ])('reads "%s" as the %s', (address, layout) => {
    expect(readLayout(new URLSearchParams(address))).toBe(layout);
  });

  test('stays on the table when its filter or order changes', () => {
    const address = writeView({ show: 'closed', sort: 'job', direction: 'asc' });

    expect(readLayout(new URLSearchParams(address))).toBe('table');
  });
});

test('groupByStage has every stage in order, only open applications, the latest first', () => {
  const columns = groupByStage([
    make('old', 'applied', 1),
    make('new', 'applied', 2),
    make('closed', 'applied', 3, 'rejected'),
    make('accepted', 'accepted', 1),
  ]);

  expect(
    columns.map(({ stage, applications }) => [stage, applications.map(({ id }) => id)]),
  ).toEqual([
    ['saved', []],
    ['preparing', []],
    ['applied', ['new', 'old']],
    ['interviewing', []],
    ['offer', []],
    ['accepted', ['accepted']],
  ]);
});

test.each([
  ['saved', 1, 'preparing'],
  ['applied', -1, 'preparing'],
  ['saved', -1, null],
  ['accepted', 1, null],
] as const)('nextStage of %s by %i is %s', (stage, step, expected) => {
  expect(nextStage(stage, step)).toBe(expected);
});

describe('applyChanges', () => {
  test('shows unanswered moves, the last one winning, without changing the original', () => {
    const applications = [make('a', 'saved', 1), make('b', 'saved', 2)];
    const before = structuredClone(applications);

    const shown = applyChanges(applications, [
      { id: 'a', change: { type: 'move', stage: 'preparing' }, submittedAt: LATER },
      { id: 'a', change: { type: 'move', stage: 'applied' }, submittedAt: LATER },
    ]);

    expect(shown).toEqual([
      { ...before[0], stage: 'applied', changedAt: new Date(LATER).toISOString() },
      before[1],
    ]);
    expect(applications).toEqual(before);
  });

  test('leaves an application where it is until the server has closed it', () => {
    const applications = [make('a', 'saved', 1)];

    expect(
      applyChanges(applications, [
        { id: 'a', change: { type: 'close', reason: 'rejected' }, submittedAt: LATER },
      ]),
    ).toEqual(applications);
  });
});
