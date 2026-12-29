import { expect, type Page, type TestInfo } from '@playwright/test';

/** Jobs stay in the database for the whole run, so every test names its own. */
export const nameJob = (title: string, { project, retry }: TestInfo) =>
  `${title} (${project.name} ${retry})`;

export const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
export const menu = (page: Page) => page.getByRole('navigation', { name: 'Main' });

export async function addJob(page: Page, title: string, company = 'Acme'): Promise<void> {
  await page.goto('/postings/new');
  await page.getByLabel('Job title').fill(title);
  await page.getByLabel('Company').fill(company);
  await page.getByRole('button', { name: 'Add job' }).click();
  await expect(heading(page, title)).toBeVisible();
}
