import {expect, test} from '@playwright/test';
import {register} from './helpers';

test('a new user creates, completes, edits and deletes a task', async ({page}) => {
  await register(page);
  await expect(page.getByText('No tasks yet')).toBeVisible();

  await page.getByRole('button', {name: 'Add task'}).click();
  await page.getByRole('button', {name: 'Create task'}).click();
  await expect(page.getByLabel('Task name')).toBeFocused();
  await expect(page.getByLabel('Task name')).toHaveAccessibleDescription('The field is mandatory');

  await page.getByLabel('Task name').fill('Write the report');
  await page.getByLabel('Description (Optional)').fill('Due on Friday.');
  await page.getByRole('button', {name: 'Create task'}).click();
  const todo = page.getByRole('region', {name: 'To-do'});
  await expect(todo.getByRole('link', {name: 'Write the report'})).toBeVisible();
  await expect(todo.getByText('ZEN00001')).toBeVisible();

  await page.getByRole('checkbox', {name: 'Complete Write the report'}).click();
  const done = page.getByRole('checkbox', {name: 'Mark Write the report as incomplete'});
  await expect(page.getByRole('region', {name: 'Completed'}).getByRole('checkbox')).toBeChecked();
  await expect(done).toBeFocused();

  await page.getByRole('link', {name: 'Write the report'}).click();
  await expect(page).toHaveTitle('Write the report - Zentask');
  await page.getByRole('button', {name: 'Edit'}).click();
  await expect(page.getByLabel('Task name')).toHaveValue('Write the report');
  await page.getByLabel('Task name').fill('Send the report');
  await page.getByRole('button', {name: 'Save changes'}).click();
  await expect(page.getByRole('link', {name: 'Send the report'})).toBeVisible();

  await page.getByRole('button', {name: 'Actions for ZEN00001'}).click();
  await page.getByRole('menuitem', {name: 'Delete'}).click();
  await expect(page.getByText('No tasks yet')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Add task'})).toBeFocused();

  // The task is gone on the server too, not only from the screen.
  await page.reload();
  await expect(page.getByText('No tasks yet')).toBeVisible();
});
