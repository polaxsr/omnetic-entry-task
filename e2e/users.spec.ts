import {expect, test} from '@playwright/test';
import {createTasks, register} from './helpers';

test('another user cannot see a task, even with its key', async ({page: anette, browser}) => {
  await register(anette);
  const [key] = await createTasks(anette, ['Anette’s secret']);

  // Keys are per user (ADR-0006): a new user has no task with that key, and cannot reach hers.
  const bobContext = await browser.newContext();
  const bob = await bobContext.newPage();
  await register(bob);
  for (const path of [`/tasks/${key}`, `/tasks/${key}/edit`]) {
    await bob.goto(path);
    await expect(bob.getByRole('heading', {name: 'Task not found'})).toBeVisible();
    await expect(bob.getByText('Anette’s secret')).toHaveCount(0);
  }
  const status = await bob.evaluate(
    async (taskKey) =>
      (
        await fetch(`/api/tasks/${taskKey}`, {
          method: 'PATCH',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({completed: true}),
        })
      ).status,
    key
  );
  expect(status).toBe(404);
  await bobContext.close();
});
