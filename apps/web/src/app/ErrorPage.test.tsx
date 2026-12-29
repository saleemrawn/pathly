import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';

vi.mock('@/features/home', () => ({
  HomePage: () => {
    throw new Error('A bug in the page');
  },
}));

beforeEach(() => {
  // React and React Router both log the error, which is right but noisy here.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('a page that breaks says so and keeps the menu', async () => {
  renderApp();

  expect(
    await screen.findByRole('heading', { level: 1, name: 'This page stopped working' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  expect(screen.queryByText(/A bug in the page/)).not.toBeInTheDocument();
});
