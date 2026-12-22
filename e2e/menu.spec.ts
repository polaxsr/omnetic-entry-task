import {expect, test} from '@playwright/test';
import {createTasks, register} from './helpers';

// jsdom does no layout, so only a browser can catch this: the open menu once let the next
// rows' buttons show through it (PR #13).
test('the quick-actions menu covers the rows below it', async ({page}) => {
  await register(page);
  const keys = await createTasks(page, ['First', 'Second', 'Third']);
  await page.reload();

  await page.getByRole('button', {name: `Actions for ${keys[0]}`}).click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();

  const below = await page.getByRole('button', {name: `Actions for ${keys[1]}`}).boundingBox();
  expect(below).not.toBeNull();
  const topmost = await page.evaluate(
    ({x, y}) => document.elementFromPoint(x, y)?.closest('[role="menu"]') !== null,
    {x: below!.x + below!.width / 2, y: below!.y + below!.height / 2}
  );
  expect(topmost).toBe(true);
});
