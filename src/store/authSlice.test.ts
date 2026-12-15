/** @jest-environment node */
import {api} from '../api/api';
import {json, mockFetch, problem} from '../test/fetchMock';
import {setupStore} from './store';

const session = {user: {username: 'Anette'}, csrfToken: 'token-1'};

describe('auth state', () => {
  it('starts unknown and becomes authenticated when a session exists', async () => {
    mockFetch(() => json(200, session));
    const store = setupStore();
    expect(store.getState().auth.status).toBe('unknown');

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(store.getState().auth).toEqual({status: 'authenticated', ...session});
  });

  it('becomes anonymous when there is no session', async () => {
    mockFetch(() => problem(401, 'Unauthorized'));
    const store = setupStore();

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(store.getState().auth.status).toBe('anonymous');
  });

  it('stays unknown when the API cannot be reached, so the app can offer a retry', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    const store = setupStore();

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(store.getState().auth.status).toBe('unknown');
  });

  it('stays anonymous after a failed login', async () => {
    mockFetch(() => problem(401, 'Unauthorized', {detail: 'Invalid username or password.'}));
    const store = setupStore({auth: {status: 'anonymous', user: null, csrfToken: null}});

    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'wrong'}));

    expect(store.getState().auth.status).toBe('anonymous');
  });

  it('registers and logs in with the returned session', async () => {
    mockFetch(() => json(201, session));
    const store = setupStore({auth: {status: 'anonymous', user: null, csrfToken: null}});

    await store.dispatch(api.endpoints.register.initiate({username: 'Anette', password: 'secret'}));

    expect(store.getState().auth).toEqual({status: 'authenticated', ...session});
  });

  it('forgets the user, the token and every cached task on logout', async () => {
    mockFetch((request) =>
      request.method === 'POST' ? new Response(null, {status: 204}) : json(200, {items: []})
    );
    const store = setupStore({auth: {status: 'authenticated', ...session}});
    await store.dispatch(api.endpoints.listTasks.initiate());

    await store.dispatch(api.endpoints.logout.initiate());

    expect(store.getState().auth).toEqual({status: 'anonymous', user: null, csrfToken: null});
    expect(store.getState().api.queries).toEqual({});
  });
});
