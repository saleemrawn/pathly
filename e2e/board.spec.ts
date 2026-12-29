import { expect, test, type Page } from '@playwright/test';
import { expectAccessible } from './accessibility';
import { addJob, heading, nameJob } from './jobs';

const column = (page: Page, name: string) =>
  page.getByRole('region', { name: new RegExp(`^${name}`) });
const cardIn = (page: Page, stage: string, title: string) =>
  column(page, stage).getByRole('link', { name: title });
const moveButton = (page: Page, title: string) =>
  page.getByRole('button', { name: `Move ${title}` });
const menu = (page: Page, title: string) => page.getByRole('group', { name: `Move ${title}` });

/** Adds a job, saves it, and opens the board. */
async function addCard(page: Page, title: string, company?: string): Promise<void> {
  await addJob(page, title, company);
  await page.getByRole('button', { name: 'Save job' }).click();
  await expect(page.getByRole('link', { name: 'Open application' })).toBeVisible();
  await page.goto('/applications');
  await expect(cardIn(page, 'Saved', title)).toBeVisible();
}

/** Collects what the browser complains about, such as a style that the security policy blocks. */
function watchConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}

test('moves a card by dragging', async ({ page, isMobile }, testInfo) => {
  test.skip(isMobile, 'A phone uses the menu. Its long press cannot be imitated here.');
  const title = nameJob('Dragged Engineer', testInfo);
  await addCard(page, title);
  const problems = watchConsole(page);

  // By its title, because a browser would rather drag the link than the card.
  await cardIn(page, 'Saved', title).dragTo(column(page, 'Offer'));

  await expect(cardIn(page, 'Offer', title)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(`${title} at Acme moved to Offer.`);
  await expect(heading(page, 'Applications')).toBeVisible();
  await page.reload();
  await expect(cardIn(page, 'Offer', title)).toBeVisible();
  expect(problems).toEqual([]);
});

test('moves a card with the arrow keys, and keeps the focus on it', async ({ page }, testInfo) => {
  const title = nameJob('Keyboard Engineer', testInfo);
  await addCard(page, title);

  await cardIn(page, 'Saved', title).press('Shift+ArrowRight');
  await expect(cardIn(page, 'Preparing', title)).toBeFocused();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(cardIn(page, 'Applied', title)).toBeFocused();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(cardIn(page, 'Preparing', title)).toBeFocused();
  await expect(page.getByRole('status')).toHaveText(`${title} at Acme moved to Preparing.`);

  await page.reload();
  await expect(cardIn(page, 'Preparing', title)).toBeVisible();
});

test('moves and closes a card by menu, with the keyboard only', async ({ page }, testInfo) => {
  const title = nameJob('Menu Engineer', testInfo);
  await addCard(page, title);
  const button = moveButton(page, title);

  // Escape changes nothing and returns to the button.
  await button.press('Enter');
  await expect(menu(page, title)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(menu(page, title).getByRole('button', { name: 'Saved' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu(page, title)).toBeHidden();
  await expect(button).toBeFocused();

  // Tabbing past the end hides it, so that it does not cover the next card.
  await button.press('Enter');
  await menu(page, title).getByRole('button', { name: 'Close application…' }).press('Tab');
  await expect(menu(page, title)).toBeHidden();

  // Move
  await button.press('Enter');
  await menu(page, title).getByRole('button', { name: 'Interviewing' }).press('Enter');
  await expect(cardIn(page, 'Interviewing', title)).toBeVisible();
  await expect(button).toBeFocused();
  await expect(menu(page, title)).toBeHidden();

  // Close: cancelling returns to the button.
  const close = menu(page, title).getByRole('button', { name: 'Close application…' });
  await button.press('Enter');
  await close.press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).press('Enter');
  await expect(button).toBeFocused();
  await button.press('Enter');
  await close.press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: 'Rejected' }).press('Enter');
  await expect(page.getByRole('link', { name: title })).toBeHidden();
  await expect(page.getByRole('region', { name: 'Board' })).toBeFocused();

  await page.getByRole('link', { name: 'Table' }).click();
  await page.getByRole('link', { name: /^Closed/ }).click();
  await expect(page.getByRole('row', { name: title })).toContainText('Rejected');
});

test('opens the menu on the screen, and a card by its link', async ({ page }, testInfo) => {
  const title = nameJob('Placed Engineer', testInfo);
  await addCard(page, title);

  await moveButton(page, title).click();
  await expect(menu(page, title)).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');

  await cardIn(page, 'Saved', title).click();
  await expect(heading(page, title)).toBeVisible();
});

test('fits long words on the screen', async ({ page }, testInfo) => {
  const title = nameJob('Donaudampfschifffahrtsgesellschaft'.repeat(3), testInfo);
  await addCard(page, title, 'a'.repeat(200));

  const width = await page.evaluate(() => document.documentElement.scrollWidth);

  expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no detectable accessibility problems in ${colorScheme}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const title = nameJob(`Accessible card, ${colorScheme}`, testInfo);
    await addCard(page, title);
    await expectAccessible(page);

    await moveButton(page, title).click();
    await expect(menu(page, title)).toBeVisible();
    await expectAccessible(page);
  });
}
