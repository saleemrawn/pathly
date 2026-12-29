import type { Job } from '@pathly/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { APPLICATIONS_PATH } from '@/test/applicationHandlers';
import { JOB, serveJobs, SPARSE_JOB } from '@/test/jobsApi';
import { renderApp } from '@/test/renderApp';
import { databaseProblem } from '@/test/responses';
import { server } from '@/test/server';

const SAVED: Job = {
  ...JOB,
  application: { id: '0190a5c0-0000-7000-8000-0000000000b1', stage: 'saved', closedAs: null },
};
const OFFERED: Job = {
  ...JOB,
  id: '0190a5c0-0000-7000-8000-0000000000a5',
  title: 'Backend Developer',
  company: 'Globex',
  createdAt: '2026-12-01T10:00:00.000Z',
  application: { id: '0190a5c0-0000-7000-8000-0000000000b5', stage: 'offer', closedAs: null },
};
const REJECTED: Job = {
  ...SPARSE_JOB,
  application: {
    id: '0190a5c0-0000-7000-8000-0000000000b2',
    stage: 'interviewing',
    closedAs: 'rejected',
  },
};

const button = (name: string) => screen.getByRole('button', { name });
const links = () => screen.getAllByRole('rowheader').map((cell) => within(cell).getByRole('link'));
/** The job titles in the table, from top to bottom. */
const titles = () => links().map((link) => link.textContent);

async function openTable(end = '') {
  serveJobs([SAVED, OFFERED, REJECTED]);
  renderApp(`/applications?view=table${end}`);
  await screen.findByRole('table');
}

test('is in the menu and explains how to start', async () => {
  serveJobs([JOB]);
  renderApp();

  await userEvent.click(await screen.findByRole('link', { name: 'Applications' }));

  expect(await screen.findByRole('heading', { level: 1, name: 'Applications' })).toBeVisible();
  expect(await screen.findByText('No applications yet')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to All postings' })).toBeInTheDocument();
});

test('starts with open applications, and filters', async () => {
  await openTable();
  const filter = within(screen.getByRole('navigation', { name: 'Filter' }));
  expect(titles()).toEqual([SAVED.title, OFFERED.title]);
  expect(filter.getByRole('link', { name: 'Open (2)' })).toHaveAttribute('aria-current', 'true');

  await userEvent.click(filter.getByRole('link', { name: 'Closed (1)' }));

  expect(titles()).toEqual([REJECTED.title]);
  expect(screen.getByRole('cell', { name: 'Rejected in Interviewing' })).toBeInTheDocument();
  await userEvent.click(filter.getByRole('link', { name: 'All (3)' }));
  expect(titles()).toHaveLength(3);
});

test('sorts by a heading, and turns the order around', async () => {
  await openTable();
  const heading = (name: string) => screen.getByRole('columnheader', { name });
  expect(heading('Last change')).toHaveAttribute('aria-sort', 'descending');

  await userEvent.click(button('Stage'));
  expect(heading('Stage')).toHaveAttribute('aria-sort', 'ascending');
  expect(heading('Last change')).not.toHaveAttribute('aria-sort');
  expect(titles()).toEqual([SAVED.title, OFFERED.title]);
  await userEvent.click(button('Stage'));

  expect(heading('Stage')).toHaveAttribute('aria-sort', 'descending');
  expect(titles()).toEqual([OFFERED.title, SAVED.title]);
  expect(button('Stage')).toHaveFocus();
});

test('takes the filter and the order from the address', async () => {
  await openTable('&show=all&sort=job&direction=desc');

  expect(titles()).toEqual([SAVED.title, REJECTED.title, OFFERED.title]);
});

test.each([
  ['closed', SAVED, 'No closed applications.'],
  ['open', REJECTED, 'No open applications.'],
])('says when none are %s', async (show, job, message) => {
  serveJobs([job]);
  renderApp(`/applications?view=table&show=${show}`);

  expect(await screen.findByText(message)).toBeInTheDocument();
});

test('shows a change made on an application’s page', async () => {
  await openTable();
  await userEvent.click(links()[0]!);
  await userEvent.click(await screen.findByRole('button', { name: 'Accepted' }));
  await waitFor(() => expect(button('Accepted')).toHaveAttribute('aria-current', 'step'));

  await userEvent.click(screen.getByRole('link', { name: 'Applications' }));
  await userEvent.click(await screen.findByRole('link', { name: 'Table' }));

  await waitFor(() =>
    expect(screen.getByRole('row', { name: new RegExp(SAVED.title) })).toHaveTextContent(
      'Accepted',
    ),
  );
});

describe('when the applications cannot be fetched', () => {
  test('explains the problem and recovers', async () => {
    serveJobs([SAVED]);
    server.use(http.get(APPLICATIONS_PATH, databaseProblem, { once: true }));
    renderApp('/applications?view=table');
    expect(await screen.findByRole('alert')).toHaveTextContent('Pathly can’t reach its database');

    await userEvent.click(button('Try again'));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});
