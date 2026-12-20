/** @jest-environment node */
import {api} from '../api/api';
import {
  anonymousAuth,
  authenticatedAuth,
  loggedOutAuth,
  session,
  sessionEndedAuth,
} from '../test/authStates';
import {json, mockFetch, problem} from '../test/fetchMock';
import {setupStore} from './store';

const noContent = () => new Response(null, {status: 204});

describe('auth state', () => {
  it('starts unknown and becomes authenticated when a session exists', async () => {
    mockFetch(() => json(200, session));
    const store = setupStore();
    expect(store.getState().auth.status).toBe('unknown');

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(store.getState().auth).toEqual(authenticatedAuth);
  });

  it('becomes anonymous when there is no session', async () => {
    mockFetch(() => problem(401, 'Unauthorized'));
    const store = setupStore();

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(store.getState().auth).toEqual(anonymousAuth);
  });

  it('stays unknown when the API cannot be reached, so the app can offer a retry', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    const store = setupStore();

    await store.dispatch(api.endpoints.getSession.initiate());

    expect(store.getState().auth.status).toBe('unknown');
  });

  it('ignores a session check that answers after a login', async () => {
    let answerSessionCheck: (response: Response) => void = () => undefined;
    mockFetch((request) =>
      request.url.endsWith('/auth/me')
        ? new Promise<Response>((resolve) => (answerSessionCheck = resolve))
        : json(200, session)
    );
    const store = setupStore({auth: anonymousAuth});
    const sessionCheck = store.dispatch(api.endpoints.getSession.initiate());

    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'secret'}));
    answerSessionCheck(problem(401, 'Unauthorized'));
    await sessionCheck;

    expect(store.getState().auth).toEqual(authenticatedAuth);
  });

  it('ignores a late session check that names another user', async () => {
    let answerSessionCheck: (response: Response) => void = () => undefined;
    mockFetch((request) =>
      request.url.endsWith('/auth/me')
        ? new Promise<Response>((resolve) => (answerSessionCheck = resolve))
        : json(200, session)
    );
    const store = setupStore({auth: anonymousAuth});
    const sessionCheck = store.dispatch(api.endpoints.getSession.initiate());

    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'secret'}));
    answerSessionCheck(json(200, {user: {username: 'Bob'}}));
    await sessionCheck;

    expect(store.getState().auth).toEqual(authenticatedAuth);
  });

  it('stays anonymous after a failed login', async () => {
    mockFetch(() => problem(401, 'Unauthorized', {detail: 'Invalid username or password.'}));
    const store = setupStore({auth: anonymousAuth});

    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'wrong'}));

    expect(store.getState().auth.status).toBe('anonymous');
  });

  it('keeps why the user is anonymous through a failed login', async () => {
    mockFetch(() => problem(401, 'Unauthorized', {detail: 'Invalid username or password.'}));
    const store = setupStore({auth: sessionEndedAuth});

    await store.dispatch(api.endpoints.login.initiate({username: 'Anette', password: 'wrong'}));

    expect(store.getState().auth).toEqual(sessionEndedAuth);
  });

  it('registers and logs in with the returned session', async () => {
    mockFetch(() => json(201, session));
    const store = setupStore({auth: anonymousAuth});

    await store.dispatch(api.endpoints.register.initiate({username: 'Anette', password: 'secret'}));

    expect(store.getState().auth).toEqual(authenticatedAuth);
  });

  it('forgets the user on logout, and remembers that the user left', async () => {
    mockFetch(noContent);
    const store = setupStore({auth: authenticatedAuth});

    await store.dispatch(api.endpoints.logout.initiate());

    expect(store.getState().auth).toEqual(loggedOutAuth);
  });

  it('logs out even when the session had already expired', async () => {
    mockFetch(() => problem(401, 'Unauthorized'));
    const store = setupStore({auth: authenticatedAuth});

    await store.dispatch(api.endpoints.logout.initiate());

    expect(store.getState().auth).toEqual(loggedOutAuth);
  });

  it('stays logged in when logout cannot reach the API', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.logout.initiate());

    expect(result.error).toMatchObject({status: 'FETCH_ERROR'});
    expect(store.getState().auth.status).toBe('authenticated');
  });
});
