/** @jest-environment node */
import {api} from '../api/api';
import {anonymousAuth, authenticatedAuth} from '../test/authStates';
import {json, mockFetch, problem} from '../test/fetchMock';
import {syncSessionAcrossTabs} from './sessionSync';
import {setupStore} from './store';

const bob = {user: {username: 'Bob'}};
const stops: Array<() => void> = [];

/** A tab: its own store, joined to the others through a channel of the same name. */
function tab(auth = authenticatedAuth) {
  const store = setupStore({auth});
  const channel = new BroadcastChannel('zentask-test-session');
  stops.push(syncSessionAcrossTabs(store, channel), () => channel.close());
  return store;
}

const until = async (condition: () => boolean) => {
  for (let i = 0; i < 50 && !condition(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

afterEach(() => stops.splice(0).forEach((stop) => stop()));

describe('the session across tabs', () => {
  it('follows a login as someone else in another tab', async () => {
    const anettesTab = tab();
    const bobsTab = tab(anonymousAuth);
    mockFetch(() => json(200, bob));

    await bobsTab.dispatch(api.endpoints.login.initiate({username: 'Bob', password: 'secret'}));
    await until(() => anettesTab.getState().auth.user?.username === 'Bob');

    expect(anettesTab.getState().auth.user).toEqual({username: 'Bob'});
  });

  it('follows a logout in another tab', async () => {
    const thisTab = tab();
    const otherTab = tab();
    mockFetch((request) =>
      request.url.endsWith('/auth/me')
        ? problem(401, 'Unauthorized')
        : new Response(null, {status: 204})
    );

    await otherTab.dispatch(api.endpoints.logout.initiate());
    await until(() => thisTab.getState().auth.status === 'anonymous');

    expect(thisTab.getState().auth).toEqual({...anonymousAuth, sessionEnded: true});
  });
});
