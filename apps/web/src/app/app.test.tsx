import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { breakDatabase, server, WORKSPACE_PATH } from '@/test/server';

const findHome = () => screen.findByRole('heading', { level: 1, name: 'Home' });

describe('navigation', () => {
  test('lists only the pages that exist: Home and All postings', async () => {
    renderApp();
    await findHome();

    const menu = within(screen.getByRole('navigation', { name: 'Main' })).getByRole('list');
    const links = within(menu).getAllByRole('link');

    expect(links.map((link) => link.textContent)).toEqual(['Home', 'All postings']);
    expect(links[0]).toHaveAttribute('aria-current', 'page');
    expect(links[1]).not.toHaveAttribute('aria-current');
  });

  test('offers keyboard users a way past the menu', async () => {
    renderApp();
    await findHome();

    await userEvent.tab();

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
  });
});

describe('Home', () => {
  test('says it is empty and what will appear there', async () => {
    renderApp();
    await findHome();

    expect(screen.getByText('Nothing needs your attention')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Follow-ups'),
        expect.stringContaining('Interviews'),
        expect.stringContaining('Quiet applications'),
      ]),
    );
  });

  test('names the page in the browser tab', async () => {
    renderApp();
    await findHome();

    expect(document.title).toBe('Home · Pathly');
  });
});

describe('an unknown address', () => {
  test('says the page does not exist and leads back to Home', async () => {
    renderApp('/no-such-page');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Page not found · Pathly');

    await userEvent.click(screen.getByRole('link', { name: 'Go to Home' }));

    expect(await findHome()).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

describe('connecting to the server', () => {
  test('says it is loading until the server answers', async () => {
    server.use(
      http.get(WORKSPACE_PATH, async () => {
        await delay('infinite');
      }),
    );
    renderApp();

    // Empty at first, then filled: screen readers announce changes, not text that was always there.
    expect(await screen.findByRole('status')).toBeEmptyDOMElement();
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Loading');
    });
    expect(document.title).toBe('Loading · Pathly');
    expect(screen.queryByRole('heading', { name: 'Home' })).not.toBeInTheDocument();
  });

  test('explains that the database cannot be reached', async () => {
    breakDatabase();
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Pathly can’t reach its database');
  });

  test('explains that the server cannot be reached', async () => {
    server.use(http.get(WORKSPACE_PATH, () => HttpResponse.error()));
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Pathly can’t reach its server');
  });

  test('explains it too when a server in between answers instead', async () => {
    server.use(http.get(WORKSPACE_PATH, () => new HttpResponse(null, { status: 502 })));
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Pathly can’t reach its server');
  });

  test('announces the problem without reading out the button', async () => {
    breakDatabase();
    renderApp();

    expect(within(await screen.findByRole('alert')).queryByRole('button')).toBeNull();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('stays put when the user comes back to the tab, so focus is not lost', async () => {
    breakDatabase();
    renderApp();
    const retry = await screen.findByRole('button', { name: 'Try again' });
    retry.focus();
    let requests = 0;
    server.use(
      http.get(WORKSPACE_PATH, () => {
        requests += 1;
        return HttpResponse.error();
      }),
    );

    act(() => {
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    });
    await delay(50);

    expect(requests).toBe(0);
    expect(retry).toHaveFocus();
  });

  test.each([
    ['an answer it does not understand', () => HttpResponse.json({ surprise: true })],
    ['an answer that is not JSON', () => HttpResponse.text('<html>')],
  ])('copes with %s', async (_case, answer) => {
    server.use(http.get(WORKSPACE_PATH, answer));
    renderApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  test('opens the page after a successful retry and keeps keyboard focus', async () => {
    breakDatabase();
    renderApp();
    const retry = await screen.findByRole('button', { name: 'Try again' });

    server.resetHandlers();
    await userEvent.click(retry);

    expect(await findHome()).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  test('keeps focus on the button and reports the problem again when a retry fails', async () => {
    breakDatabase();
    renderApp();
    const retry = await screen.findByRole('button', { name: 'Try again' });

    await userEvent.click(retry);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Pathly can’t reach its database');
    });
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus();
  });
});
