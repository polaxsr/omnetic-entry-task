/** @jest-environment node */
import {api} from '../api/api';
import {anonymousAuth, authenticatedAuth, session} from '../test/authStates';
import {json, mockFetch, problem} from '../test/fetchMock';
import {sessionRefreshed} from './authActions';
import {setupStore} from './store';

const anettesTask = {
  key: 'ZEN00001',
  title: 'Anette’s secret',
  description: '',
  completed: false,
  createdAt: '2026-12-15T09:30:00+00:00',
  updatedAt: '2026-12-15T09:30:00+00:00',
};
const bob = {user: {username: 'Bob'}};

async function storeWithAnettesList() {
  const store = setupStore({auth: authenticatedAuth});
  mockFetch(() => json(200, {items: [anettesTask]}));
  // A subscribed query, as a mounted list page has.
  store.dispatch(api.endpoints.listTasks.initiate());
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(api.endpoints.listTasks.select()(store.getState()).data).toEqual([anettesTask]);
  return store;
}

const listedTasks = (store: ReturnType<typeof setupStore>) =>
  api.endpoints.listTasks.select()(store.getState()).data;

/** The cache is dropped after the request that changed the user has finished. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('the API cache belongs to one user', () => {
  it('is dropped when the session expires, before anyone else registers', async () => {
    const store = await storeWithAnettesList();
    mockFetch(() => problem(401, 'Unauthorized'));
    await store.dispatch(api.endpoints.getTask.initiate('ZEN00001'));
    await settle();

    expect(listedTasks(store)).toBeUndefined();

    const requests = mockFetch((request) =>
      request.url.endsWith('/auth/register') ? json(201, bob) : json(200, {items: []})
    );
    await store.dispatch(api.endpoints.register.initiate({username: 'Bob', password: 'secret'}));
    await settle();
    const bobsList = await store.dispatch(api.endpoints.listTasks.initiate());

    expect(bobsList.data).toEqual([]);
    expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
      '/api/auth/register',
      '/api/tasks',
    ]);
  });

  it('is dropped on logout', async () => {
    const store = await storeWithAnettesList();
    mockFetch(() => new Response(null, {status: 204}));

    await store.dispatch(api.endpoints.logout.initiate());
    await settle();

    expect(listedTasks(store)).toBeUndefined();
  });

  it('is dropped when another tab logged in as someone else', async () => {
    const store = await storeWithAnettesList();

    store.dispatch(sessionRefreshed(bob));
    await settle();

    expect(listedTasks(store)).toBeUndefined();
  });

  it('is kept when another tab logged in as the same user', async () => {
    const store = await storeWithAnettesList();

    store.dispatch(sessionRefreshed(session));
    await settle();

    expect(listedTasks(store)).toEqual([anettesTask]);
  });

  it('starts empty for a user who logs in', async () => {
    const store = setupStore({auth: anonymousAuth});
    mockFetch(() => json(200, session));

    store.dispatch(api.endpoints.getTask.initiate('ZEN00001'));
    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'secret'}));
    await settle();

    expect(store.getState().api.queries).toEqual({});
  });
});
