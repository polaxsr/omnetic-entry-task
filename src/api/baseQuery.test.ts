/** @jest-environment node */
import {setupStore} from '../store/store';
import {anonymousAuth, authenticatedAuth, session} from '../test/authStates';
import {json, mockFetch, problem} from '../test/fetchMock';
import {api} from './api';

const task = {
  key: 'ZEN00001',
  title: 'First',
  description: '',
  completed: false,
  createdAt: '2026-12-15T09:30:00+00:00',
  updatedAt: '2026-12-15T09:30:00+00:00',
};

const path = (request: Request) => `${request.method} ${new URL(request.url).pathname}`;

describe('base query', () => {
  it('sends the CSRF token from the last login', async () => {
    const requests = mockFetch((request) =>
      request.url.endsWith('/auth/login')
        ? json(200, {...session, csrfToken: 'token-2'})
        : json(201, task)
    );
    const store = setupStore({auth: authenticatedAuth});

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
    const store = setupStore({auth: authenticatedAuth});

    await store.dispatch(api.endpoints.listTasks.initiate());

    expect(store.getState().auth).toEqual({...anonymousAuth, sessionEnded: true});
  });

  it('renews a stale CSRF token and sends the change once more', async () => {
    // The session was renewed in another tab: the old token gets 403, the cookie still works.
    const requests = mockFetch((request) => {
      if (request.url.endsWith('/auth/me')) {
        return json(200, {...session, csrfToken: 'token-2'});
      }
      return request.headers.get('X-CSRF-Token') === 'token-2'
        ? json(201, task)
        : problem(403, 'Forbidden');
    });
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.createTask.initiate({title: 'First'}));

    expect(result.data).toEqual(task);
    expect(requests.map(path)).toEqual(['POST /api/tasks', 'GET /api/auth/me', 'POST /api/tasks']);
    expect(store.getState().auth.csrfToken).toBe('token-2');
  });

  it('retries only once', async () => {
    const requests = mockFetch((request) =>
      request.url.endsWith('/auth/me') ? json(200, session) : problem(403, 'Forbidden')
    );
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.deleteTask.initiate('ZEN00001'));

    expect(result.error).toMatchObject({status: 403});
    expect(requests).toHaveLength(3);
    expect(store.getState().auth.status).toBe('authenticated');
  });

  it('logs out in the app when the stale token belonged to a session that is gone', async () => {
    mockFetch((request) =>
      request.url.endsWith('/auth/me') ? problem(401, 'Unauthorized') : problem(403, 'Forbidden')
    );
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.createTask.initiate({title: 'First'}));

    expect(result.error).toMatchObject({status: 401});
    expect(store.getState().auth.status).toBe('anonymous');
  });

  it('keeps the 403 when the session check itself fails', async () => {
    const requests = mockFetch((request) =>
      request.url.endsWith('/auth/me')
        ? Promise.reject(new TypeError('Failed to fetch'))
        : problem(403, 'Forbidden')
    );
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.deleteTask.initiate('ZEN00001'));

    expect(result.error).toMatchObject({status: 403});
    expect(requests.map(path)).toEqual(['DELETE /api/tasks/ZEN00001', 'GET /api/auth/me']); // no retry
    expect(store.getState().auth.status).toBe('authenticated');
  });

  it('still logs out when the stale token was replaced by another user’s login', async () => {
    const requests = mockFetch((request) => {
      if (request.url.endsWith('/auth/me')) {
        return json(200, {user: {username: 'Bob'}, csrfToken: 'bob-token'});
      }
      // A real network answer takes longer than a tick, as the store's user-change reset waits.
      return request.headers.get('X-CSRF-Token') === 'bob-token'
        ? new Promise<Response>((resolve) =>
            setTimeout(() => resolve(new Response(null, {status: 204})), 20)
          )
        : problem(403, 'Forbidden');
    });
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.logout.initiate());

    expect(result.error).toBeUndefined();

    expect(requests.map(path)).toEqual([
      'POST /api/auth/logout',
      'GET /api/auth/me',
      'POST /api/auth/logout',
    ]);
    expect(store.getState().auth).toEqual({...anonymousAuth, loggedOut: true});
  });

  it('switches to the other user when that logout fails too', async () => {
    mockFetch((request) => {
      if (request.url.endsWith('/auth/me')) {
        return json(200, {user: {username: 'Bob'}, csrfToken: 'bob-token'});
      }
      return request.headers.get('X-CSRF-Token') === 'bob-token'
        ? problem(500, 'Internal Server Error')
        : problem(403, 'Forbidden');
    });
    const store = setupStore({auth: authenticatedAuth});

    await store.dispatch(api.endpoints.logout.initiate());

    expect(store.getState().auth.user).toEqual({username: 'Bob'});
  });

  it('does not renew the token for reads', async () => {
    const requests = mockFetch(() => problem(403, 'Forbidden'));
    const store = setupStore({auth: authenticatedAuth});

    await store.dispatch(api.endpoints.listTasks.initiate());

    expect(requests).toHaveLength(1);
  });
});
