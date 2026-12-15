import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import {sessionExpired} from '../store/authActions';
import type {AuthState} from '../store/authSlice';

interface StateWithAuth {
  auth: AuthState;
}

/**
 * fetchBaseQuery plus the two session rules of the API (ADR-0005):
 * - every request carries the session's CSRF token as `X-CSRF-Token`. The token lives only in
 *   memory: `register`, `login` and `GET /api/auth/me` return it;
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
      if (csrfToken !== null) {
        headers.set('X-CSRF-Token', csrfToken);
      }
      return headers;
    },
  });

  return async (args, api, extraOptions) => {
    const result = await baseQuery(args, api, extraOptions);
    if (result.error?.status === 401) {
      api.dispatch(sessionExpired());
    }
    return result;
  };
}
