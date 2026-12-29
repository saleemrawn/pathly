import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { E2E_PORT } from './env';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const home = (page: Page) => page.getByRole('heading', { level: 1, name: 'Home' });

test('opens an empty Home page with a menu that lists only Home', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  await page.goto('/');

  await expect(home(page)).toBeVisible();
  await expect(page.getByText('Nothing needs your attention')).toBeVisible();
  const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
  await expect(links).toHaveText(['Home']);
  expect(problems).toEqual([]);
});

test('puts the menu at the side on a desktop and at the bottom on a phone', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await expect(home(page)).toBeVisible();

  const menu = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
  const viewport = page.viewportSize();
  if (!menu || !viewport) throw new Error('The menu is not visible');

  if (isMobile) {
    expect(menu.width).toBe(viewport.width);
    expect(menu.y + menu.height).toBe(viewport.height);
  } else {
    expect(menu.x).toBe(0);
    expect(menu.height).toBe(viewport.height);
  }
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(viewport.width);
});

test('shows a missing page and leads back to Home', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

  await page.getByRole('link', { name: 'Go to Home' }).press('Enter');

  await expect(home(page)).toBeVisible();
});

test('explains a database problem and recovers', async ({ page }) => {
  await page.route('**/api/workspace', (route) =>
    route.fulfill({
      status: 503,
      json: { error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable.' } },
    }),
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Pathly can’t reach its database');

  await page.unroute('**/api/workspace');
  await page.getByRole('button', { name: 'Try again' }).press('Enter');

  await expect(home(page)).toBeVisible();
});

test('refuses requests from other websites', async ({ page, request }) => {
  const forged = await request.get('/api/workspace', {
    headers: { Origin: 'https://evil.example' },
  });
  expect(forged.status()).toBe(403);

  // The same app under another name is another website to the browser.
  await page.goto(`http://127.0.0.1:${E2E_PORT}/`);
  await expect(page.locator('body')).toContainText('FORBIDDEN');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no detectable accessibility problems in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });

    for (const [path, heading] of [
      ['/', 'Home'],
      ['/no-such-page', 'Page not found'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
      expect(violations).toEqual([]);
    }

    await page.route('**/api/workspace', (route) => route.abort());
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
    expect(violations).toEqual([]);
  });
}
