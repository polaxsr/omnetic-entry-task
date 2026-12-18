import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import {sessionExpired, sessionRefreshed} from '../store/authActions';
import type {AuthState} from '../store/authSlice';
import type {Session} from './types';

interface StateWithAuth {
  auth: AuthState;
}

/**
 * fetchBaseQuery plus the session rules of the API (ADR-0005):
 * - every request carries the session's CSRF token as `X-CSRF-Token`. The token lives only in
 *   memory: `register`, `login` and `GET /api/auth/me` return it;
 * - a 403 on a change means the token is stale (the session was renewed in another tab): fetch
 *   the current one from `GET /api/auth/me` and send the change once more, unless the user
 *   changed (then only a logout is sent again);
 * - a 401 means there is no session (expired, ended elsewhere, or never started): the app
 *   forgets the user, which sends them to the login page.
 *
 * The session itself is the HttpOnly cookie the browser sends; JavaScript never sees it.
 */
export function createBaseQuery(
  baseUrl = '/api'
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> {
  const baseQuery = fetchBaseQuery({
    baseUrl,
    prepareHeaders(headers, {getState}) {
      const {csrfToken} = (getState() as StateWithAuth).auth;
      if (csrfToken !== null && !headers.has('X-CSRF-Token')) {
        headers.set('X-CSRF-Token', csrfToken);
      }
      return headers;
    },
  });

  return async (args, api, extraOptions) => {
    let result = await baseQuery(args, api, extraOptions);

    if (result.error?.status === 403 && api.type === 'mutation') {
      const current = await baseQuery('/auth/me', api, extraOptions);
      if (current.data !== undefined) {
        const session = current.data as Session;
        const sameUser =
          session.user.username === (api.getState() as StateWithAuth).auth.user?.username;
        if (sameUser) {
          api.dispatch(sessionRefreshed(session));
          // prepareHeaders reads the state again, so the retry carries the new token.
          result = await baseQuery(args, api, extraOptions);
        } else if (api.endpoint === 'logout') {
          // Log out still ends the session; switching users first would abort it (store.ts).
          result = await baseQuery(
            {url: '/auth/logout', method: 'POST', headers: {'X-CSRF-Token': session.csrfToken}},
            api,
            extraOptions
          );
          // Still logged in, so show who really is: reads would already load their tasks.
          if (result.error !== undefined && result.error.status !== 401) {
            api.dispatch(sessionRefreshed(session));
          }
        } else {
          // Keys are per user (ADR-0006): replaying as someone else would change their task.
          api.dispatch(sessionRefreshed(session));
        }
      } else if (current.error?.status === 401) {
        result = current;
      }
    }

    // The session check itself is left to the auth slice, which ignores an answer that arrives
    // after a login or logout has replaced the session it asked about.
    if (result.error?.status === 401 && api.endpoint !== 'getSession') {
      api.dispatch(sessionExpired());
    }
    return result;
  };
}
