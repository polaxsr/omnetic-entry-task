/** @jest-environment node */
import {json, mockFetch, problem} from '../test/fetchMock';
import {setupStore} from '../store/store';
import {api} from './api';

const session = {user: {username: 'Anette'}, csrfToken: 'token-1'};
const task = {
  key: 'ZEN00001',
  title: 'First',
  description: '',
  completed: false,
  createdAt: '2026-12-15T09:30:00+00:00',
  updatedAt: '2026-12-15T09:30:00+00:00',
};

describe('base query', () => {
  it('sends the CSRF token from the last login', async () => {
    const requests = mockFetch((request) =>
      request.url.endsWith('/auth/login')
        ? json(200, {...session, csrfToken: 'token-2'})
        : json(201, task)
    );
    const store = setupStore({auth: {status: 'authenticated', ...session}});

    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'secret'}));
    await store.dispatch(api.endpoints.createTask.initiate({title: 'First'}));

    expect(requests.map((request) => request.headers.get('X-CSRF-Token'))).toEqual([
      'token-1',
      'token-2',
    ]);
    expect(requests[1].url).toBe('http://localhost/api/tasks');
  });

  it('sends no token before there is a session', async () => {
    const requests = mockFetch(() => problem(401, 'Unauthorized'));
    const store = setupStore();

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(requests[0].headers.has('X-CSRF-Token')).toBe(false);
  });

  it('logs out in the app when the API says the session is gone', async () => {
    mockFetch(() => problem(401, 'Unauthorized'));
    const store = setupStore({auth: {status: 'authenticated', ...session}});

    await store.dispatch(api.endpoints.listTasks.initiate());

    expect(store.getState().auth).toEqual({status: 'anonymous', user: null, csrfToken: null});
  });

  it('treats a 403 as an error, not as a logout', async () => {
    mockFetch(() => problem(403, 'Forbidden'));
    const store = setupStore({auth: {status: 'authenticated', ...session}});

    await store.dispatch(api.endpoints.deleteTask.initiate('ZEN00001'));

    expect(store.getState().auth.status).toBe('authenticated');
  });
});
