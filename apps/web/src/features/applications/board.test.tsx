import type { ApplicationStage, Job } from '@pathly/shared';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http } from 'msw';
import { describe, expect, test } from 'vitest';
import { APPLICATION_PATH, APPLICATIONS_PATH } from '@/test/applicationHandlers';
import { JOB, serveJobs, SPARSE_JOB } from '@/test/jobsApi';
import { renderApp } from '@/test/renderApp';
import { conflict, databaseProblem, notFound } from '@/test/responses';
import { server } from '@/test/server';

const SAVED: Job = {
  ...JOB,
  application: { id: '0190a5c0-0000-7000-8000-0000000000b1', stage: 'saved', closedAs: null },
};
const ACCEPTED: Job = {
  ...SPARSE_JOB,
  application: { id: '0190a5c0-0000-7000-8000-0000000000b2', stage: 'accepted', closedAs: null },
};
const REJECTED: Job = {
  ...JOB,
  id: '0190a5c0-0000-7000-8000-0000000000a5',
  title: 'Backend Developer',
  application: {
    id: '0190a5c0-0000-7000-8000-0000000000b5',
    stage: 'applied',
    closedAs: 'rejected',
  },
};
const STAGE_PATH = `${APPLICATION_PATH}/stage`;

const column = (name: string) =>
  within(screen.getByRole('region', { name: new RegExp(`^${name}`) }));
const nameOf = ({ title, company }: Job) => `${title} at ${company}`;
const link = (job: Job) => screen.getByRole('link', { name: job.title });
const moveButton = (job: Job) => screen.getByRole('button', { name: `Move ${nameOf(job)}` });
/** An item of a card's menu, which must be open. */
const menuItem = (job: Job, name: string) =>
  within(screen.getByRole('group', { name: `Move ${nameOf(job)} to` })).getByRole('button', {
    name,
  });
const findIn = (name: string, job: Job) => column(name).findByRole('link', { name: job.title });

async function openBoard(jobs: readonly Job[] = [SAVED, ACCEPTED, REJECTED]) {
  serveJobs(jobs);
  renderApp('/applications');
  await screen.findByRole('region', { name: 'Board' });
}

async function choose(job: Job, name: string) {
  await userEvent.click(moveButton(job));
  await userEvent.click(menuItem(job, name));
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Starts dragging a card, which the others notice in the next frame. */
async function pickUp(job: Job) {
  const card = link(job).closest('li')!;
  fireEvent.dragStart(card, {
    dataTransfer: { setData: () => {}, setDragImage: () => {}, types: [] },
  });
  await act(nextFrame);
  expect(card).toHaveClass('opacity-50');
}

/** Records the stages the server is asked for, then lets the usual answers through. */
function recordMoves(): ApplicationStage[] {
  const stages: ApplicationStage[] = [];
  server.use(
    http.put(STAGE_PATH, async ({ request }) => {
      const { stage } = (await request.clone().json()) as { stage: ApplicationStage };
      stages.push(stage);
      await delay(20);
    }),
  );
  return stages;
}

test('opens first, with open applications under their stages', async () => {
  await openBoard();

  expect(screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent)).toEqual([
    'Saved (1)',
    'Preparing (0)',
    'Applied (0)',
    'Interviewing (0)',
    'Offer (0)',
    'Accepted (1)',
  ]);
  expect(column('Saved').getByRole('link', { name: SAVED.title })).toHaveAttribute(
    'href',
    `/applications/${SAVED.application!.id}`,
  );
  expect(screen.queryByText(REJECTED.title)).not.toBeInTheDocument();
});

test('switches to the table and back', async () => {
  await openBoard();
  const view = within(screen.getByRole('navigation', { name: 'View' }));
  expect(view.getByRole('link', { name: 'Board' })).toHaveAttribute('aria-current', 'true');

  await userEvent.click(view.getByRole('link', { name: 'Table' }));
  expect(screen.getByRole('table')).toBeInTheDocument();
  await userEvent.click(view.getByRole('link', { name: 'Board' }));

  expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
});

test('says when no application is open', async () => {
  await openBoard([REJECTED]);

  expect(screen.getByText('No open applications.')).toBeInTheDocument();
});

describe('moving a card', () => {
  test('by menu keeps the focus on the card and announces it', async () => {
    await openBoard();

    await choose(SAVED, 'Applied');

    expect(await findIn('Applied', SAVED)).toBeInTheDocument();
    await waitFor(() => expect(moveButton(SAVED)).toHaveFocus());
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(`${nameOf(SAVED)} moved to Applied.`),
    );
    await userEvent.click(moveButton(SAVED));
    expect(menuItem(SAVED, 'Applied')).toHaveAttribute('aria-current', 'true');
  });

  test('by keyboard goes one stage each way, and stops at both ends', async () => {
    await openBoard();
    const stages = recordMoves();
    link(SAVED).focus();

    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await findIn('Preparing', SAVED);
    await waitFor(() => expect(link(SAVED)).toHaveFocus());
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    await findIn('Saved', SAVED);
    link(ACCEPTED).focus();
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');

    await waitFor(() => expect(stages).toEqual(['preparing', 'saved']));
  });

  test.each([
    ['an arrow alone', { key: 'ArrowRight' }],
    ['another shortcut', { key: 'ArrowRight', shiftKey: true, ctrlKey: true }],
    ['a key held down', { key: 'ArrowRight', shiftKey: true, repeat: true }],
  ])('ignores %s', async (_name, keys) => {
    await openBoard();
    const stages = recordMoves();

    fireEvent.keyDown(link(SAVED), keys);
    await act(() => delay(50));

    expect(stages).toEqual([]);
    expect(column('Saved').getByRole('link', { name: SAVED.title })).toBeInTheDocument();
  });

  test('by dragging highlights the column under it, and moves there', async () => {
    await openBoard();
    const stages = recordMoves();
    const target = screen.getByRole('region', { name: /^Offer/ });
    const usualLook = target.className;

    await pickUp(SAVED);
    fireEvent.dragEnter(target);
    await waitFor(() => expect(target.className).not.toBe(usualLook));
    fireEvent.drop(target);

    expect(await findIn('Offer', SAVED)).toBeInTheDocument();
    expect(target.className).toBe(usualLook);
    expect(stages).toEqual(['offer']);
  });

  test('by dragging changes nothing when it is dropped where it was', async () => {
    await openBoard();
    const stages = recordMoves();
    const home = screen.getByRole('region', { name: /^Saved/ });

    await pickUp(SAVED);
    fireEvent.dragEnter(home);
    fireEvent.drop(home);
    await act(() => delay(50));

    expect(stages).toEqual([]);
    expect(column('Saved').getByRole('link', { name: SAVED.title })).toBeInTheDocument();
  });

  test('sends quick moves in order, and never jumps back', async () => {
    await openBoard();
    const stages = recordMoves();
    link(SAVED).focus();

    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await findIn('Preparing', SAVED);
    await waitFor(() => expect(link(SAVED)).toHaveFocus());
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await findIn('Applied', SAVED);

    await waitFor(() => {
      expect(column('Applied').getByRole('link', { name: SAVED.title })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('moved to Applied');
    });
    expect(stages).toEqual(['preparing', 'applied']);
  });

  test('puts it back and says why when saving fails', async () => {
    await openBoard();
    server.use(http.put(STAGE_PATH, databaseProblem));

    await choose(SAVED, 'Offer');

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        `${nameOf(SAVED)} was not moved. Pathly can’t reach its database.`,
      ),
    );
    expect(column('Saved').getByRole('link', { name: SAVED.title })).toBeInTheDocument();
    await waitFor(() => expect(moveButton(SAVED)).toHaveFocus());

    server.resetHandlers();
    serveJobs([SAVED]);
    await choose(SAVED, 'Offer');
    await waitFor(() => expect(screen.getByRole('alert')).toBeEmptyDOMElement());
  });

  test('explains when another tab got there first, and keeps the focus on the board', async () => {
    await openBoard();
    server.use(
      http.put(STAGE_PATH, () => {
        serveJobs([{ ...SAVED, application: { ...SAVED.application!, closedAs: 'withdrawn' } }]);
        return conflict();
      }),
    );

    await choose(SAVED, 'Offer');

    await waitFor(() => expect(screen.queryByText(SAVED.title)).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent('This changed in the meantime');
    expect(screen.getByRole('region', { name: 'Board' })).toHaveFocus();
  });
});

describe('when several changes fail', () => {
  test('explains each one, until it succeeds', async () => {
    await openBoard();
    server.use(http.put(STAGE_PATH, databaseProblem));
    await choose(SAVED, 'Offer');
    await choose(ACCEPTED, 'Offer');
    const alert = screen.getByRole('alert');
    await waitFor(() => expect(alert).toHaveTextContent(`${nameOf(ACCEPTED)} was not moved.`));
    expect(alert).toHaveTextContent(`${nameOf(SAVED)} was not moved.`);

    server.resetHandlers();
    serveJobs([SAVED, ACCEPTED]);
    await choose(SAVED, 'Offer');

    await findIn('Offer', SAVED);
    expect(alert).not.toHaveTextContent(`${nameOf(SAVED)} was not moved.`);
    expect(alert).toHaveTextContent(`${nameOf(ACCEPTED)} was not moved.`);
  });

  test('says nothing once a second move of the same card worked', async () => {
    await openBoard();
    server.use(
      http.put(
        STAGE_PATH,
        async () => {
          await delay(50);
          return databaseProblem();
        },
        { once: true },
      ),
    );

    await choose(SAVED, 'Preparing');
    await findIn('Preparing', SAVED);
    await choose(SAVED, 'Applied');

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('moved to Applied.'));
    expect(column('Applied').getByRole('link', { name: SAVED.title })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  test('does not mistake a failed move for a failure to close', async () => {
    await openBoard();
    server.use(
      http.put(STAGE_PATH, async () => {
        await delay(100);
        return databaseProblem();
      }),
    );

    await choose(SAVED, 'Offer');
    await choose(ACCEPTED, 'Close application…');
    const dialog = within(await screen.findByRole('dialog'));
    const message = await screen.findByText(new RegExp(`${nameOf(SAVED)} was not moved`));
    expect(dialog.getByRole('alert')).toBeEmptyDOMElement();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));

    expect(message).toBeInTheDocument();
  });
});

describe('the focus', () => {
  test('hides the menu when it moves on to another card', async () => {
    await openBoard();
    await userEvent.click(moveButton(SAVED));
    menuItem(SAVED, 'Close application…').focus();

    act(() => link(ACCEPTED).focus());

    expect(
      screen.queryByRole('group', { name: `Move ${nameOf(SAVED)} to` }),
    ).not.toBeInTheDocument();
    expect(link(ACCEPTED)).toHaveFocus();
  });

  test('is not called back to a card that the user has left', async () => {
    await openBoard();
    const card = link(SAVED);
    act(() => card.focus());
    act(() => card.blur());
    await act(() => delay(10));

    // Moves the card without the focus coming near it, as another tab would.
    await pickUp(SAVED);
    const target = screen.getByRole('region', { name: /^Offer/ });
    fireEvent.dragEnter(target);
    fireEvent.drop(target);

    await findIn('Offer', SAVED);
    await act(() => delay(50));
    expect(document.body).toHaveFocus();
  });
});

describe('closing from a card', () => {
  test('asks how it ended and takes the card away', async () => {
    await openBoard();

    await choose(SAVED, 'Close application…');
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Rejected' }));

    await waitFor(() => expect(screen.queryByText(SAVED.title)).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(`${nameOf(SAVED)} closed as Rejected.`);
    await waitFor(() => expect(screen.getByRole('region', { name: 'Board' })).toHaveFocus());
  });

  test('can be cancelled', async () => {
    await openBoard();

    await choose(SAVED, 'Close application…');
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(link(SAVED)).toBeInTheDocument();
  });

  test('keeps the dialog open when it fails', async () => {
    await openBoard();
    server.use(http.post(`${APPLICATION_PATH}/close`, databaseProblem));

    await choose(SAVED, 'Close application…');
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Rejected' }));

    expect(await dialog.findByText(/can’t reach its database/)).toBeInTheDocument();
  });

  test('closes the dialog when the application is already gone', async () => {
    await openBoard();
    await choose(SAVED, 'Close application…');
    server.use(
      http.post(`${APPLICATION_PATH}/close`, notFound),
      http.get(APPLICATIONS_PATH, () => Response.json({ applications: [] })),
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Rejected' }));

    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
