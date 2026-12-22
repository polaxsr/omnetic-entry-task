import {expect, test} from '@playwright/test';
import {createTasks, logIn, register} from './helpers';

test('a session that ends under the user leads back to the page after login', async ({page}) => {
  const username = await register(page);
  await page.getByRole('button', {name: 'Add task'}).click();
  await page.getByLabel('Task name').fill('After expiry');

  await page.context().clearCookies();
  await page.getByRole('button', {name: 'Create task'}).click();

  await expect(page.getByText('Your session has ended. Log in again to continue.')).toBeVisible();
  await logIn(page, username);
  await expect(page.getByRole('heading', {name: 'New task'})).toBeVisible();
});

test('another tab follows a logout and a login as someone else', async ({context}) => {
  const first = await context.newPage();
  const anette = await register(first);
  await createTasks(first, ['Anette’s task']);
  const second = await context.newPage();
  await second.goto('/');
  await expect(second.getByRole('link', {name: 'Anette’s task'})).toBeVisible();

  await first.getByRole('button', {name: `Account menu for ${anette}`}).click();
  await first.getByRole('menuitem', {name: 'Log out'}).click();
  await expect(first).toHaveURL('/login');
  await expect(second.getByText('Your session has ended. Log in again to continue.')).toBeVisible();

  const bob = await register(first);
  await expect(second.getByRole('heading', {name: `Hello ${bob}!`})).toBeVisible();
  await expect(second.getByText('Anette’s task')).toHaveCount(0);
});
