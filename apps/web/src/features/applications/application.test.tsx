import type { Job } from '@pathly/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, test } from 'vitest';
import { APPLICATION_PATH, APPLICATIONS_PATH } from '@/test/applicationHandlers';
import { JOB, serveJobs } from '@/test/jobsApi';
import { renderApp } from '@/test/renderApp';
import { conflict, databaseProblem } from '@/test/responses';
import { server } from '@/test/server';

const JOB_URL = `/postings/${JOB.id}`;
const APPLICATION_ID = '0190a5c0-0000-7000-8000-0000000000b1';
const APPLICATION_URL = `/applications/${APPLICATION_ID}`;

const TRACKED: Job = {
  ...JOB,
  application: { id: APPLICATION_ID, stage: 'saved', closedAs: null },
};
const WITHDRAWN: Job = {
  ...JOB,
  application: { id: APPLICATION_ID, stage: 'saved', closedAs: 'withdrawn' },
};

const findPage = (name: string) => screen.findByRole('heading', { level: 1, name });
const button = (name: string) => screen.getByRole('button', { name });
const findButton = (name: string) => screen.findByRole('button', { name });
const stageHeading = () => screen.getByRole('heading', { level: 2, name: 'Stage' });
const waitForStage = (name: string) =>
  waitFor(() => expect(button(name)).toHaveAttribute('aria-current', 'step'));

async function openApplication() {
  serveJobs([TRACKED]);
  renderApp(APPLICATION_URL);
  await findPage(JOB.title);
}

describe('saving a job', () => {
  test('starts an application, and leads to it', async () => {
    serveJobs([JOB]);
    renderApp(JOB_URL);

    await userEvent.click(await findButton('Save job'));

    const link = await screen.findByRole('link', { name: 'Open application' });
    await waitFor(() => expect(link).toHaveFocus());
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save job' })).not.toBeInTheDocument();
    await userEvent.click(link);
    await waitForStage('Saved');
  });

  test('explains a failure and can try again', async () => {
    serveJobs([JOB]);
    server.use(http.post(APPLICATIONS_PATH, databaseProblem, { once: true }));
    renderApp(JOB_URL);

    await userEvent.click(await findButton('Save job'));
    expect(await screen.findByText(/Pathly can’t reach its database/)).toBeInTheDocument();
    await userEvent.click(button('Save job'));

    expect(await screen.findByRole('link', { name: 'Open application' })).toBeInTheDocument();
  });

  test('shows how the application stands in All postings', async () => {
    serveJobs([WITHDRAWN]);
    renderApp('/postings');
    await findPage('All postings');

    expect(within(screen.getByRole('main')).getByRole('listitem')).toHaveTextContent('Withdrawn');
  });
});

describe('an application’s page', () => {
  test('shows the job and the current stage', async () => {
    await openApplication();

    expect(document.title).toBe(`${JOB.title} · Pathly`);
    expect(button('Saved')).toHaveAttribute('aria-current', 'step');
    expect(button('Applied')).not.toHaveAttribute('aria-current');
    expect(screen.getByText(/Build things\./)).toBeInTheDocument();
    const posting = screen.getByRole('link', { name: /Open posting/ });
    expect(posting).toHaveAttribute('href', JOB.applyUrl);
    const job = screen.getByRole('link', { name: 'Edit or delete job' });
    expect(job).toHaveAttribute('href', JOB_URL);
  });

  test('says so when it does not exist', async () => {
    serveJobs();
    renderApp(APPLICATION_URL);

    expect(await findPage('Application not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Applications' })).toBeInTheDocument();
  });

  test('moves to a stage, says so, and keeps the focus', async () => {
    await openApplication();

    await userEvent.click(button('Applied'));

    await waitForStage('Applied');
    expect(button('Saved')).not.toHaveAttribute('aria-current');
    expect(button('Applied')).toHaveFocus();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Stage: Applied'));
  });

  test('shows what another tab did when a move is refused', async () => {
    await openApplication();
    serveJobs([WITHDRAWN]);
    server.use(http.put(`${APPLICATION_PATH}/stage`, conflict));

    await userEvent.click(button('Applied'));

    expect(await findButton('Reopen')).toBeInTheDocument();
    expect(screen.getByText('Withdrawn')).toBeInTheDocument();
    expect(screen.getByText(/This changed in the meantime/)).toBeInTheDocument();
  });
});

test('an application that another tab removed is no longer shown after a failed move', async () => {
  await openApplication();
  serveJobs([JOB]);

  await userEvent.click(button('Applied'));

  expect(await findPage('Application not found')).toBeInTheDocument();
  expect(screen.getByRole('main')).toHaveFocus();
});

describe('closing an application', () => {
  test('keeps its stage, returns to it when reopened, and never loses the focus', async () => {
    await openApplication();
    await userEvent.click(button('Interviewing'));
    await waitForStage('Interviewing');

    await userEvent.click(button('Close application'));
    const dialog = within(screen.getByRole('dialog', { name: 'Close this application?' }));
    await userEvent.click(dialog.getByRole('button', { name: 'No response' }));

    expect(await screen.findByText('It was closed in the stage Interviewing.')).toBeInTheDocument();
    expect(screen.getByText('No response')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Applied' })).not.toBeInTheDocument();
    await waitFor(() => expect(stageHeading()).toHaveFocus());

    await userEvent.click(button('Reopen'));

    await waitForStage('Interviewing');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(stageHeading()).toHaveFocus());
  });

  test('changes nothing when cancelled', async () => {
    await openApplication();

    await userEvent.click(button('Close application'));
    await userEvent.click(button('Cancel'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button('Saved')).toHaveAttribute('aria-current', 'step');
  });

  test('explains a failure inside the dialog and can try again', async () => {
    await openApplication();
    server.use(http.post(`${APPLICATION_PATH}/close`, databaseProblem, { once: true }));

    await userEvent.click(button('Close application'));
    await userEvent.click(button('Rejected'));
    const dialog = within(screen.getByRole('dialog'));
    expect(await dialog.findByText(/Pathly can’t reach its database/)).toBeInTheDocument();
    await userEvent.click(button('Rejected'));

    expect(await findButton('Reopen')).toBeInTheDocument();
  });

  test('does not ask again after reopening one that another tab closed meanwhile', async () => {
    await openApplication();
    await userEvent.click(button('Close application'));
    serveJobs([WITHDRAWN]);
    server.use(http.post(`${APPLICATION_PATH}/close`, conflict));

    await userEvent.click(button('Rejected'));
    expect(await screen.findByText(/This changed in the meantime/)).toBeInTheDocument();
    await userEvent.click(await findButton('Reopen'));

    await waitForStage('Saved');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('leaves the focus alone when another tab closes it', async () => {
    await openApplication();
    const link = screen.getByRole('link', { name: 'Edit or delete job' });
    link.focus();
    serveJobs([WITHDRAWN]);

    act(() => {
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    });

    expect(await findButton('Reopen')).toBeInTheDocument();
    expect(link).toHaveFocus();
  });
});

describe('removing an application', () => {
  test('undoes the save and returns to the job', async () => {
    await openApplication();

    await userEvent.click(button('Remove from applications'));

    expect(await findButton('Save job')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
    await userEvent.click(screen.getByRole('link', { name: 'Applications' }));
    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
  });

  test('explains a refusal, and shows what another tab did', async () => {
    await openApplication();
    serveJobs([{ ...JOB, application: { id: APPLICATION_ID, stage: 'applied', closedAs: null } }]);
    server.use(http.delete(APPLICATION_PATH, conflict));

    await userEvent.click(button('Remove from applications'));

    await waitForStage('Applied');
    expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    expect(screen.getByText(/This changed in the meantime/)).toBeInTheDocument();
    await waitFor(() => expect(stageHeading()).toHaveFocus());
  });

  test('is no longer offered once it has moved on', async () => {
    await openApplication();
    const remove = button('Remove from applications');

    await userEvent.click(button('Applied'));

    await waitFor(() => expect(remove).not.toBeInTheDocument());
  });
});

test('deleting a tracked job warns about its application and removes both', async () => {
  serveJobs([TRACKED]);
  renderApp(JOB_URL);
  await findPage(JOB.title);

  await userEvent.click(button('Delete'));
  expect(screen.getByRole('dialog')).toHaveTextContent('with your application and its history');
  await userEvent.click(button('Delete job'));

  await findPage('All postings');
  await userEvent.click(screen.getByRole('link', { name: 'Applications' }));
  expect(await screen.findByText('No applications yet')).toBeInTheDocument();
});
