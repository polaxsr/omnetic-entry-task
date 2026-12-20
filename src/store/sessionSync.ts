import {addListener, isAnyOf} from '@reduxjs/toolkit';
import {api} from '../api/api';
import {sessionExpired, sessionRefreshed} from './authActions';
import type {AppStore} from './store';

const sessionChanged = isAnyOf(
  api.endpoints.login.matchFulfilled,
  api.endpoints.register.matchFulfilled,
  api.endpoints.logout.matchFulfilled
);

/**
 * Tabs share the session cookie: when one logs in or out, the others ask whose session it is now,
 * so they never show or change another user's tasks (ADR-0005). Returns a function that stops.
 */
export function syncSessionAcrossTabs(store: AppStore, channel: BroadcastChannel): () => void {
  const stop = store.dispatch(
    addListener({matcher: sessionChanged, effect: () => channel.postMessage('session')})
  );
  channel.onmessage = async () => {
    const current = await store.dispatch(
      api.endpoints.getSession.initiate(undefined, {forceRefetch: true, subscribe: false})
    );
    if (current.data !== undefined) {
      store.dispatch(sessionRefreshed(current.data));
    } else if (
      current.error !== undefined &&
      'status' in current.error &&
      current.error.status === 401
    ) {
      store.dispatch(sessionExpired());
    }
  };
  return () => {
    stop();
    channel.onmessage = null;
  };
}
