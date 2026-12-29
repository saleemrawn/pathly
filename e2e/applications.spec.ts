import { expect, test, type Page } from '@playwright/test';
import { expectAccessible } from './accessibility';
import { addJob, heading, menu, nameJob } from './jobs';

const stage = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const expectStage = (page: Page, name: string) =>
  expect(stage(page, name)).toHaveAttribute('aria-current', 'step');

/** Adds a job, saves it, and opens its application. */
async function addApplication(page: Page, title: string, company?: string): Promise<void> {
  await addJob(page, title, company);
  await page.getByRole('button', { name: 'Save job' }).click();
  await page.getByRole('link', { name: 'Open application' }).click();
  await expect(page).toHaveURL(/\/applications\/[^/]+$/);
  await expectStage(page, 'Saved');
}

test('follows an application through its stages by keyboard', async ({ page }, testInfo) => {
  const title = nameJob('Platform Engineer', testInfo);
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  // Save: the focus moves from the button to the link that replaces it.
  await addJob(page, title);
  await page.getByRole('button', { name: 'Save job' }).press('Enter');
  const open = page.getByRole('link', { name: 'Open application' });
  await expect(open).toBeFocused();
  await page.keyboard.press('Enter');
  await expectStage(page, 'Saved');

  // Move
  await stage(page, 'Interviewing').press('Enter');
  await expectStage(page, 'Interviewing');
  await expect(stage(page, 'Interviewing')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Remove from applications' })).toBeHidden();

  // Close: Escape changes nothing and returns to the button.
  const close = page.getByRole('button', { name: 'Close application' });
  await close.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(close).toBeFocused();
  await close.press('Enter');
  await page.getByRole('button', { name: 'No response' }).press('Enter');
  await expect(page.getByText('It was closed in the stage Interviewing.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Stage' })).toBeFocused();

  // Closed ones are in the table, behind a filter.
  await menu(page).getByRole('link', { name: 'Applications' }).press('Enter');
  await expect(heading(page, 'Applications')).toBeVisible();
  await expect(page.getByRole('link', { name: title })).toBeHidden();
  await page.getByRole('link', { name: 'Table' }).press('Enter');
  await page.getByRole('link', { name: /^Closed/ }).press('Enter');
  await page.getByRole('link', { name: title }).press('Enter');

  // Reopen
  await page.getByRole('button', { name: 'Reopen' }).press('Enter');
  await expectStage(page, 'Interviewing');
  await expect(page.getByRole('heading', { name: 'Stage' })).toBeFocused();
  await page.reload();
  await expectStage(page, 'Interviewing');
  expect(problems).toEqual([]);
});

test('sorts the table and keeps the order after opening an application', async ({
  page,
}, testInfo) => {
  const first = nameJob('Aardvark Keeper', testInfo);
  const last = nameJob('Zebra Keeper', testInfo);
  await addApplication(page, last);
  await addApplication(page, first);
  await page.goto('/applications?view=table');
  const ours = page.getByRole('rowheader').getByRole('link', { name: /Keeper/ });
  const inThisRun = ours.filter({ hasText: `(${testInfo.project.name} ${testInfo.retry})` });
  await expect(inThisRun).toHaveText([first, last]); // The latest change comes first.

  const jobHeading = page.getByRole('button', { name: 'Job', exact: true });
  const jobColumn = page.getByRole('columnheader', { name: 'Job' });
  await jobHeading.press('Enter');
  // The rows were already in this order, so only the heading shows that the table was sorted.
  await expect(jobColumn).toHaveAttribute('aria-sort', 'ascending');
  await expect(inThisRun).toHaveText([first, last]);
  await jobHeading.press('Enter');
  await expect(inThisRun).toHaveText([last, first]);
  await expect(jobColumn).toHaveAttribute('aria-sort', 'descending');

  await inThisRun.first().click();
  await expect(heading(page, last)).toBeVisible();
  await page.goBack();
  await expect(inThisRun).toHaveText([last, first]);
});

test('undoes a save, and hides the application of a deleted job', async ({ page }, testInfo) => {
  const title = nameJob('Mistaken Job', testInfo);
  await addApplication(page, title);

  await page.getByRole('button', { name: 'Remove from applications' }).click();
  await expect(page.getByRole('button', { name: 'Save job' })).toBeVisible();
  await expect(page).toHaveURL(/\/postings\/[^/]+$/);

  await page.getByRole('button', { name: 'Save job' }).click();
  await expect(page.getByRole('link', { name: 'Open application' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('dialog')).toContainText('your application and its history');
  await page.getByRole('button', { name: 'Delete job' }).click();
  await expect(heading(page, 'All postings')).toBeVisible();
  await page.goto('/applications?view=table&show=all');
  await expect(heading(page, 'Applications')).toBeVisible();
  await expect(page.getByRole('link', { name: title })).toBeHidden();
});

test('fits long words on the screen', async ({ page }, testInfo) => {
  const title = nameJob('Donaudampfschifffahrtsgesellschaft'.repeat(3), testInfo);
  await addApplication(page, title, 'a'.repeat(200));
  await stage(page, 'Interviewing').click();
  await expectStage(page, 'Interviewing');
  await page.getByRole('button', { name: 'Close application' }).click();
  await page.getByRole('button', { name: 'No response' }).click();
  await expect(page.getByRole('button', { name: 'Reopen' })).toBeVisible();

  for (const path of [page.url(), '/applications?view=table&show=closed', '/postings']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Add job' })).toBeVisible();
    await expect(page.getByText('No response').first()).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  }
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no detectable accessibility problems in ${colorScheme}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await addApplication(page, nameJob(`Accessible application, ${colorScheme}`, testInfo));
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Close application' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Withdrawn' }).click();
    await expect(page.getByRole('button', { name: 'Reopen' })).toBeVisible();
    await expectAccessible(page);

    await page.goto('/applications?view=table&show=all');
    await expect(page.getByRole('table')).toBeVisible();
    await expectAccessible(page);

    await page.goto('/postings');
    await expect(page.getByText('Withdrawn').first()).toBeVisible();
    await expectAccessible(page);
  });
}
