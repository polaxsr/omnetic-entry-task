import {problem} from './cannedApi';
import {authenticatedAuth} from './authStates';

export const task = (key: string, title: string, completed = false, description = '') => ({
  key,
  title,
  description,
  completed,
  createdAt: '2026-12-15T09:30:00+00:00',
  updatedAt: '2026-12-15T09:30:00+00:00',
});
export const report = task('ZEN00001', 'Write the report', false, 'Due on Friday.');
export const call = task('ZEN00002', 'Call the bank', true);
export const loggedIn = {auth: authenticatedAuth};

/** A tiny in-memory API, so the list refetches into its new state after an action. */
export function server(initial: ReturnType<typeof task>[]) {
  let items = [...initial];
  return (args: {url: string; method?: string; body?: {completed?: boolean}} | string) => {
    const {url, method = 'GET', body} = typeof args === 'string' ? {url: args} : args;
    const key = url.split('/')[2];
    if (method === 'GET' && url === '/tasks') {
      return {data: {items}};
    }
    if (method === 'PATCH') {
      items = items.map((each) => (each.key === key ? {...each, ...body} : each));
      return {data: items.find((each) => each.key === key)};
    }
    if (method === 'DELETE') {
      items = items.filter((each) => each.key !== key);
      return {data: null};
    }
    const found = items.find((each) => each.key === key);
    return found ? {data: found} : problem(404, 'Not Found');
  };
}
