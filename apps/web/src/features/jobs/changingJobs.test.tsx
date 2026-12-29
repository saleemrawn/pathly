import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { JOB, JOB_PATH, JOBS_PATH, NEW_JOB_ID, serveJobs, SPARSE_JOB } from '@/test/jobsApi';
import { renderApp } from '@/test/renderApp';
import { databaseProblem } from '@/test/responses';
import { server } from '@/test/server';

const JOB_URL = `/postings/${JOB.id}`;

const findPage = (name: string) => screen.findByRole('heading', { level: 1, name });
const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string | RegExp) => screen.getByLabelText(name);

/** Makes a pretend server wait until the test calls `end`. */
function holdAnswer() {
  let end = () => {};
  const isOver = new Promise<void>((resolve) => {
    end = resolve;
  });
  return { isOver, end };
}

async function openEmptyForm() {
  const api = serveJobs();
  renderApp('/postings/new');
  await findPage('Add job');
  return api;
}

describe('adding a job', () => {
  test('can be started from any page', async () => {
    serveJobs();
    renderApp();
    await findPage('Home');

    await userEvent.click(screen.getAllByRole('link', { name: 'Add job' })[0]!);

    expect(await findPage('Add job')).toBeInTheDocument();
  });

  test('needs only a title and a company, then opens the job', async () => {
    const { saved } = await openEmptyForm();

    await userEvent.type(field(/^Job title/), 'Developer');
    await userEvent.type(field(/^Company/), 'Globex{Enter}');

    expect(await findPage('Developer')).toBeInTheDocument();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ title: 'Developer', company: 'Globex', salaryMin: null });
  });

  test('saves every field', async () => {
    const { saved } = await openEmptyForm();

    await userEvent.type(field(/^Job title/), 'Developer');
    await userEvent.type(field(/^Company/), 'Globex');
    await userEvent.type(field('Link to the posting'), 'https://globex.example/1');
    await userEvent.type(field('Date posted'), '2026-12-01');
    await userEvent.selectOptions(field('Work arrangement'), 'On-site');
    await userEvent.type(field('Locations'), 'Paris, France{Enter}Rome, Italy');
    await userEvent.type(field('Remote workers can live in'), 'EU');
    await userEvent.selectOptions(field('Employment type'), 'Contract');
    await userEvent.selectOptions(field('Experience level'), 'Lead');
    await userEvent.type(field('Minimum'), '300');
    await userEvent.type(field('Maximum'), '450.50');
    await userEvent.selectOptions(field('Currency'), 'GBP');
    await userEvent.selectOptions(field('Per'), 'Day');
    await userEvent.type(field('Description'), 'One{Enter}Two');
    await userEvent.click(button('Add job'));

    await findPage('Developer');
    expect(saved).toEqual([
      {
        title: 'Developer',
        company: 'Globex',
        applyUrl: 'https://globex.example/1',
        postedOn: '2026-12-01',
        workArrangement: 'onsite',
        locations: ['Paris, France', 'Rome, Italy'],
        remoteEligibility: ['EU'],
        employmentType: 'contract',
        experienceLevel: 'lead',
        salaryMin: 300,
        salaryMax: 450.5,
        salaryCurrency: 'GBP',
        salaryPeriod: 'day',
        description: 'One\nTwo',
      },
    ]);
  });

  test('explains what is wrong beside each field and moves to the first', async () => {
    const { saved } = await openEmptyForm();

    await userEvent.type(field(/^Company/), 'Globex');
    await userEvent.type(field('Link to the posting'), 'globex.example');
    await userEvent.type(field('Minimum'), '70k');
    await userEvent.click(button('Add job'));

    await waitFor(() => expect(field(/^Job title/)).toHaveFocus());
    expect(field(/^Job title/)).toBeInvalid();
    expect(field(/^Job title/)).toHaveAccessibleDescription('Enter the job title.');
    expect(field('Link to the posting')).toHaveAccessibleDescription(/starts with https/);
    expect(field('Minimum')).toHaveAccessibleDescription(/Enter a number/);
    expect(saved).toEqual([]);
  });

  test('clears the salary error when either amount is corrected', async () => {
    await openEmptyForm();
    await userEvent.type(field('Minimum'), '900');
    await userEvent.type(field('Maximum'), '100');
    await userEvent.click(button('Add job'));
    await waitFor(() => expect(field('Maximum')).toBeInvalid());

    await userEvent.clear(field('Minimum'));
    await userEvent.type(field('Minimum'), '90');

    await waitFor(() => expect(field('Maximum')).toBeValid());
  });

  test('keeps what was typed when saving fails, and can try again', async () => {
    await openEmptyForm();
    server.use(http.post(JOBS_PATH, databaseProblem, { once: true }));
    await userEvent.type(field(/^Job title/), 'Developer');
    await userEvent.type(field(/^Company/), 'Globex');

    await userEvent.click(button('Add job'));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Pathly can’t reach its database'),
    );
    expect(field(/^Job title/)).toHaveValue('Developer');
    await userEvent.click(button('Add job'));

    expect(await findPage('Developer')).toBeInTheDocument();
  });

  test('saves once when submitted twice', async () => {
    await openEmptyForm();
    const saved = { ...JOB, id: NEW_JOB_ID };
    let requests = 0;
    server.use(
      http.post(JOBS_PATH, async () => {
        requests += 1;
        await delay(50);
        return HttpResponse.json(saved, { status: 201 });
      }),
      http.get(JOB_PATH, () => HttpResponse.json(saved)),
    );

    await userEvent.type(field(/^Job title/), 'Developer');
    await userEvent.type(field(/^Company/), 'Globex{Enter}{Enter}');

    await findPage(JOB.title);
    expect(requests).toBe(1);
  });
});

describe('editing a job', () => {
  test('starts from the saved details and shows the change everywhere', async () => {
    const { saved } = serveJobs([JOB]);
    renderApp(JOB_URL);
    await userEvent.click(await screen.findByRole('link', { name: 'Edit' }));
    await findPage('Edit job');
    expect(field('Locations')).toHaveValue('Berlin, Germany\nLondon, UK');
    expect(field('Minimum')).toHaveValue('70000');

    await userEvent.clear(field(/^Job title/));
    await userEvent.type(field(/^Job title/), 'Staff Developer');
    await userEvent.click(button('Save changes'));

    expect(await findPage('Staff Developer')).toBeInTheDocument();
    expect(saved[0]).toMatchObject({ title: 'Staff Developer', salaryMin: 70_000 });
    await userEvent.click(screen.getByRole('link', { name: 'All postings' }));
    expect(await screen.findByRole('link', { name: 'Staff Developer' })).toBeInTheDocument();
  });

  test('says so when the job was deleted in the meantime', async () => {
    serveJobs([JOB]);
    renderApp(`${JOB_URL}/edit`);
    await findPage('Edit job');
    serveJobs([]);

    await userEvent.click(button('Save changes'));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('This no longer exists'),
    );
  });
});

describe('editing a job that changed elsewhere', () => {
  test('starts from what is saved now, not from what this tab remembers', async () => {
    serveJobs([JOB]);
    renderApp(JOB_URL);
    const edit = await screen.findByRole('link', { name: 'Edit' });
    serveJobs([{ ...JOB, company: 'Renamed in another tab' }]);

    await userEvent.click(edit);

    await findPage('Edit job');
    expect(field(/^Company/)).toHaveValue('Renamed in another tab');
  });

  test('keeps the form, and what was typed, when the job is deleted elsewhere', async () => {
    serveJobs([JOB]);
    renderApp(`${JOB_URL}/edit`);
    await findPage('Edit job');
    await userEvent.type(field(/^Company/), ' and Sons');
    serveJobs([]);

    act(() => {
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    });
    await delay(50);

    expect(field(/^Company/)).toHaveValue('Acme and Sons');
  });
});

describe('leaving while a job is being saved', () => {
  /** Fills in the form, submits it, and asks for Home while the server is still busy. */
  const leaveWhileSaving = async (answer: () => Response) => {
    await openEmptyForm();
    const busy = holdAnswer();
    server.use(
      http.post(JOBS_PATH, async () => {
        await busy.isOver;
        return answer();
      }),
    );
    await userEvent.type(field(/^Job title/), 'Developer');
    await userEvent.type(field(/^Company/), 'Globex{Enter}');
    await waitFor(() => expect(button('Add job')).toHaveAttribute('aria-disabled', 'true'));
    await userEvent.click(screen.getByRole('link', { name: 'Home' }));
    return busy.end;
  };

  test('waits for the save, then goes where the user wanted', async () => {
    const answer = await leaveWhileSaving(() => HttpResponse.json(JOB, { status: 201 }));
    const dialog = await screen.findByRole('dialog', { name: 'Still saving…' });
    expect(within(dialog).queryByRole('button', { name: 'Discard' })).not.toBeInTheDocument();

    answer();

    expect(await findPage('Home')).toBeInTheDocument();
  });

  test('asks what to do with the changes when the save fails', async () => {
    const answer = await leaveWhileSaving(databaseProblem);
    await screen.findByRole('dialog', { name: 'Still saving…' });

    answer();

    const dialog = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }));
    expect(field(/^Job title/)).toHaveValue('Developer');
    expect(screen.getByRole('alert')).toHaveTextContent('Pathly can’t reach its database');
  });
});

describe('leaving a form', () => {
  const startTyping = async () => {
    await openEmptyForm();
    await userEvent.type(field('Description'), 'Something long');
  };

  test('asks first when there are unsaved changes, and can stay', async () => {
    await startTyping();

    await userEvent.click(screen.getByRole('link', { name: 'Home' }));
    const dialog = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(field('Description')).toHaveValue('Something long');
  });

  test('leaves when the user confirms', async () => {
    await startTyping();

    await userEvent.click(screen.getByRole('link', { name: 'Home' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));

    expect(await findPage('Home')).toBeInTheDocument();
  });

  test('has the browser ask before the tab closes', async () => {
    await startTyping();

    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  test('does not ask when nothing was changed', async () => {
    serveJobs([JOB]);
    renderApp(`${JOB_URL}/edit`);
    await findPage('Edit job');

    await userEvent.click(screen.getByRole('link', { name: 'Cancel' }));

    expect(await findPage(JOB.title)).toBeInTheDocument();
  });
});

describe('deleting a job', () => {
  const askToDelete = async () => {
    renderApp(JOB_URL);
    await findPage(JOB.title);
    await userEvent.click(button('Delete'));
    return within(await screen.findByRole('dialog', { name: 'Delete this job?' }));
  };

  test('asks first, then removes it from the list', async () => {
    serveJobs([JOB, SPARSE_JOB]);
    const dialog = await askToDelete();
    expect(dialog.getByText(/can’t undo/)).toBeInTheDocument();

    await userEvent.click(dialog.getByRole('button', { name: 'Delete job' }));

    await findPage('All postings');
    expect(screen.getByText('1 job')).toBeInTheDocument();
    expect(screen.queryByText(JOB.title)).not.toBeInTheDocument();
  });

  test('changes nothing when cancelled', async () => {
    serveJobs([JOB]);
    const dialog = await askToDelete();

    await userEvent.click(dialog.getByRole('button', { name: 'Keep job' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await findPage(JOB.title)).toBeInTheDocument();
  });

  test('explains a failure and lets the user try again', async () => {
    serveJobs([JOB]);
    server.use(http.delete(JOB_PATH, databaseProblem, { once: true }));
    const dialog = await askToDelete();

    await userEvent.click(dialog.getByRole('button', { name: 'Delete job' }));
    await waitFor(() =>
      expect(dialog.getByRole('alert')).toHaveTextContent('Pathly can’t reach its database'),
    );
    await userEvent.click(dialog.getByRole('button', { name: 'Delete job' }));

    expect(await findPage('All postings')).toBeInTheDocument();
  });

  test('stays open while deleting, even if the browser closes the dialog', async () => {
    serveJobs([JOB]);
    const busy = holdAnswer();
    server.use(
      http.delete(JOB_PATH, async () => {
        await busy.isOver;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const dialog = await askToDelete();
    await userEvent.click(dialog.getByRole('button', { name: 'Delete job' }));

    const element = screen.getByRole<HTMLDialogElement>('dialog');
    element.close();
    fireEvent(element, new Event('close'));

    expect(element.open).toBe(true);
    busy.end();
    expect(await findPage('All postings')).toBeInTheDocument();
  });

  test('treats a job that is already gone as deleted', async () => {
    serveJobs([JOB]);
    const dialog = await askToDelete();
    serveJobs([]);

    await userEvent.click(dialog.getByRole('button', { name: 'Delete job' }));

    expect(await findPage('All postings')).toBeInTheDocument();
  });
});
