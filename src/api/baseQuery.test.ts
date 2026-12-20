/** @jest-environment node */
import {setupStore} from '../store/store';
import {anonymousAuth, authenticatedAuth} from '../test/authStates';
import {mockFetch, problem} from '../test/fetchMock';
import {api} from './api';

describe('base query', () => {
  it('logs out in the app when the API says the session is gone', async () => {
    mockFetch(() => problem(401, 'Unauthorized'));
    const store = setupStore({auth: authenticatedAuth});

    await store.dispatch(api.endpoints.listTasks.initiate());

    expect(store.getState().auth).toEqual({...anonymousAuth, sessionEnded: true});
  });

  it('sends no CSRF token: the API checks the origin instead', async () => {
    const requests = mockFetch(() => problem(403, 'Forbidden'));
    const store = setupStore({auth: authenticatedAuth});

    const result = await store.dispatch(api.endpoints.deleteTask.initiate('ZEN00001'));

    expect(result.error).toMatchObject({status: 403});
    expect(requests).toHaveLength(1);
    expect(requests[0].headers.has('X-CSRF-Token')).toBe(false);
    expect(store.getState().auth).toEqual(authenticatedAuth);
  });
});
