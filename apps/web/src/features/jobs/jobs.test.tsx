import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { JOB, JOBS_PATH, serveJobs, SPARSE_JOB } from '@/test/jobsApi';
import { renderApp } from '@/test/renderApp';
import { databaseProblem } from '@/test/responses';
import { server } from '@/test/server';

const JOB_URL = `/postings/${JOB.id}`;

const findPage = (name: string) => screen.findByRole('heading', { level: 1, name });
/** The value of a detail, found by its name. */
const detail = (name: string) => screen.getByText(name, { selector: 'dt' }).nextElementSibling;

describe('All postings', () => {
  test('is in the menu and invites the user to add a first job', async () => {
    serveJobs();
    renderApp();

    await userEvent.click(await screen.findByRole('link', { name: 'All postings' }));

    await findPage('All postings');
    expect(await screen.findByText('No jobs yet')).toBeInTheDocument();
    const main = within(screen.getByRole('main'));
    expect(main.getByRole('link', { name: 'Add job' })).toHaveAttribute('href', '/postings/new');
  });

  test('lists each job with what is known about it', async () => {
    serveJobs([JOB, SPARSE_JOB]);
    renderApp('/postings');
    await findPage('All postings');

    const [full, sparse] = within(screen.getByRole('main')).getAllByRole('listitem');

    expect(screen.getByText('2 jobs')).toBeInTheDocument();
    expect(full).toHaveTextContent('Senior Full-stack Developer');
    expect(full).toHaveTextContent('Acme');
    expect(full).toHaveTextContent('Hybrid');
    expect(full).toHaveTextContent('Berlin, Germany');
    expect(full).toHaveTextContent('€70,000–€85,000 a year');
    expect(sparse).toHaveTextContent('Location not stated');
    expect(sparse).toHaveTextContent('Salary not stated');
  });

  test('opens a job', async () => {
    serveJobs([JOB]);
    renderApp('/postings');

    await userEvent.click(await screen.findByRole('link', { name: JOB.title }));

    expect(await findPage(JOB.title)).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  test('explains a problem and recovers', async () => {
    serveJobs([JOB]);
    server.use(http.get(JOBS_PATH, databaseProblem, { once: true }));
    renderApp('/postings');
    expect(await screen.findByRole('alert')).toHaveTextContent('Pathly can’t reach its database');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: JOB.title })).toBeInTheDocument();
  });
});

describe('a job’s page', () => {
  test('shows every detail', async () => {
    serveJobs([JOB]);
    renderApp(JOB_URL);
    await findPage(JOB.title);

    expect(document.title).toBe(`${JOB.title} · Pathly`);
    expect(detail('Locations')).toHaveTextContent('Berlin, Germany');
    expect(detail('Remote from')).toHaveTextContent('EU');
    expect(detail('Arrangement')).toHaveTextContent('Hybrid');
    expect(detail('Employment')).toHaveTextContent('Full-time');
    expect(detail('Experience level')).toHaveTextContent('Senior');
    expect(detail('Salary')).toHaveTextContent('€70,000–€85,000 a year');
    expect(detail('Posted')).toHaveTextContent('20 Dec 2026');
    expect(screen.getByText(/Build things\./)).toHaveTextContent('With people.');
  });

  test('opens the posting in a new tab that cannot reach back', async () => {
    serveJobs([JOB]);
    renderApp(JOB_URL);

    const link = await screen.findByRole('link', { name: /Open posting/ });

    expect(link).toHaveAttribute('href', JOB.applyUrl);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('says which details the posting does not state', async () => {
    serveJobs([SPARSE_JOB]);
    renderApp(`/postings/${SPARSE_JOB.id}`);
    await findPage(SPARSE_JOB.title);

    for (const name of ['Locations', 'Remote from', 'Arrangement', 'Salary', 'Posted']) {
      expect(detail(name)).toHaveTextContent('Not stated');
    }
    expect(screen.getByText('No description was added.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open posting/ })).not.toBeInTheDocument();
  });

  test('shows a description as text, never as a page', async () => {
    serveJobs([{ ...JOB, description: '<img src="x" alt="planted"> <b>Hello</b>' }]);
    renderApp(JOB_URL);
    await findPage(JOB.title);

    expect(screen.getByText(/<b>Hello<\/b>/)).toBeInTheDocument();
    expect(screen.queryByAltText('planted')).not.toBeInTheDocument();
  });

  test.each(['', '/edit'])(
    'says so when the job does not exist (address ends "%s")',
    async (end) => {
      serveJobs();
      renderApp(`${JOB_URL}${end}`);

      expect(await findPage('Job not found')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Go to All postings' })).toBeInTheDocument();
    },
  );
});
