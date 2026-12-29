import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { expectAccessible } from './accessibility';

/** Jobs stay in the database for the whole run, so every test names its own. */
const nameJob = (title: string, { project, retry }: TestInfo) =>
  `${title} (${project.name} ${retry})`;

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const menu = (page: Page) => page.getByRole('navigation', { name: 'Main' });

async function addJob(page: Page, title: string, company = 'Acme'): Promise<void> {
  await page.goto('/postings/new');
  await page.getByLabel('Job title').fill(title);
  await page.getByLabel('Company').fill(company);
  await page.getByRole('button', { name: 'Save job' }).click();
  await expect(heading(page, title)).toBeVisible();
}

test('adds, finds, edits and deletes a job by keyboard', async ({ page }, testInfo) => {
  const title = nameJob('Full-stack Developer', testInfo);
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  // Add
  await page.goto('/');
  await page.getByRole('link', { name: 'Add job' }).press('Enter');
  await expect(heading(page, 'Add job')).toBeVisible();
  await page.getByLabel('Job title').focus();
  await page.keyboard.type(title);
  await page.keyboard.press('Tab');
  await page.keyboard.type('Acme');
  await page.getByLabel('Link to the posting').fill('https://acme.example/jobs/1');
  await page.getByLabel('Date posted').fill('2026-12-01');
  await page.getByLabel('Work arrangement').selectOption('Remote');
  await page.getByLabel('Locations').fill('Berlin, Germany\nLondon, UK');
  await page.getByLabel('Minimum').fill('70,000');
  await page.getByLabel('Currency').selectOption('EUR');
  await page.getByLabel('Per', { exact: true }).selectOption('Year');
  await page.getByLabel('Description').fill('First line\nSecond line');
  await page.getByRole('button', { name: 'Save job' }).press('Enter');

  await expect(heading(page, title)).toBeVisible();
  await expect(page.getByText('From €70,000 a year')).toBeVisible();
  await expect(page.getByText('1 Dec 2026')).toBeVisible();

  // Find
  await menu(page).getByRole('link', { name: 'All postings' }).press('Enter');
  await expect(heading(page, 'All postings')).toBeVisible();
  await page.getByRole('link', { name: title }).press('Enter');
  await expect(heading(page, title)).toBeVisible();

  // Edit
  await page.getByRole('link', { name: 'Edit' }).press('Enter');
  await expect(page.getByLabel('Locations')).toHaveValue('Berlin, Germany\nLondon, UK');
  await expect(page.getByLabel('Date posted')).toHaveValue('2026-12-01');
  await page.getByLabel('Company').fill('Globex');
  await page.getByLabel('Company').press('Enter');
  await expect(page.getByText('Globex', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Globex', { exact: true })).toBeVisible();

  // Delete: the dialog starts on the safe choice, and Escape returns to the button.
  const deleteButton = page.getByRole('button', { name: 'Delete' });
  await deleteButton.press('Enter');
  await expect(page.getByRole('button', { name: 'Keep job' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(deleteButton).toBeFocused();
  await deleteButton.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  await expect(heading(page, 'All postings')).toBeVisible();
  await expect(page.getByRole('link', { name: title })).toBeHidden();
  expect(problems).toEqual([]);
});

test('asks before unsaved changes are lost', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Add job' }).click();
  const description = page.getByLabel('Description');
  await description.fill('A long description');
  const dialog = page.getByRole('dialog', { name: 'Discard your changes?' });

  // The menu
  await menu(page).getByRole('link', { name: 'Home' }).click();
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(dialog).toBeHidden();
  await expect(description).toHaveValue('A long description');

  // The browser's Back button
  await page.goBack();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(description).toHaveValue('A long description');
  await expect(page).toHaveURL(/\/postings\/new$/);

  // Closing the tab, which the browser itself asks about
  const asked = page.waitForEvent('dialog');
  await page.close({ runBeforeUnload: true });
  const browserDialog = await asked;
  expect(browserDialog.type()).toBe('beforeunload');
  await browserDialog.dismiss();
  await expect(description).toHaveValue('A long description');

  await menu(page).getByRole('link', { name: 'Home' }).click();
  await dialog.getByRole('button', { name: 'Discard' }).click();
  await expect(heading(page, 'Home')).toBeVisible();
});

test('refuses a date that is only half typed', async ({ page }) => {
  await page.goto('/postings/new');
  await page.getByLabel('Job title').fill('Developer');
  await page.getByLabel('Company').fill('Acme');
  const date = page.getByLabel('Date posted');
  await date.focus();
  await page.keyboard.type('12');

  await page.getByRole('button', { name: 'Save job' }).click();

  await expect(page.getByText('Enter the whole date, or clear it.')).toBeVisible();
  await expect(date).toBeFocused();
});

test('fits long words on the screen and keeps Add job in reach', async ({ page }, testInfo) => {
  const title = nameJob('Donaudampfschifffahrtsgesellschaft'.repeat(3), testInfo);
  await addJob(page, title, 'a'.repeat(200));
  const url = page.url();

  for (const path of [url, `${url}/edit`, '/postings']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    await expect(page.getByRole('link', { name: 'Add job' })).toBeInViewport();
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no detectable accessibility problems in ${colorScheme}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await addJob(page, nameJob(`Accessible job, ${colorScheme}`, testInfo));
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press('Escape');

    await page.goto('/postings');
    await expect(heading(page, 'All postings')).toBeVisible();
    await expectAccessible(page);

    await page.goto('/postings/new');
    await page.getByRole('button', { name: 'Save job' }).click();
    await expect(page.getByText('Enter the job title.')).toBeVisible();
    await expectAccessible(page);
  });
}
