import {expect, type Page} from '@playwright/test';

/** A username no earlier run has taken: the database keeps users between runs. */
export const uniqueName = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const password = 'e2e-secret-password';

/** Registers through the form and waits for the task list. */
export async function register(page: Page, username = uniqueName('e2e')) {
  await page.goto('/register');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', {exact: true}).fill(password);
  await page.getByRole('button', {name: 'Register'}).click();
  await expect(page.getByRole('heading', {name: `Hello ${username}!`})).toBeVisible();
  return username;
}

export async function logIn(page: Page, username: string) {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', {exact: true}).fill(password);
  await page.getByRole('button', {name: 'Log in'}).click();
}

/**
 * Creates tasks through the API from inside the page, so the request is same-origin as the app's
 * own (the API checks the origin of changes, ADR-0005). Returns their keys.
 */
export async function createTasks(page: Page, titles: string[]): Promise<string[]> {
  return page.evaluate(async (all) => {
    const keys: string[] = [];
    for (const title of all) {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({title, description: ''}),
      });
      if (!response.ok) throw new Error(`POST /api/tasks answered ${response.status}`);
      keys.push(((await response.json()) as {key: string}).key);
    }
    return keys;
  }, titles);
}
