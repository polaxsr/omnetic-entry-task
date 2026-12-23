import {expect, test} from '@playwright/test';
import {createTasks, register} from './helpers';

test('on a phone, Add task is pinned to the bottom and never covers the last task', async ({
  page,
}) => {
  await register(page);
  const titles = Array.from({length: 25}, (_, index) => `Task ${index + 1}`);
  // Enough rows to scroll, so the last one ends up where the pinned button is.
  await createTasks(page, titles);
  await page.reload();
  await expect(page.getByRole('link', {name: 'Task 25'})).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const viewport = page.viewportSize()!;
  const add = (await page.getByRole('button', {name: 'Add task'}).boundingBox())!;
  const last = (await page.getByRole('link', {name: 'Task 25'}).boundingBox())!;
  expect(add.y + add.height).toBeGreaterThan(viewport.height - 40);
  expect(last.y + last.height).toBeLessThanOrEqual(add.y);
});
