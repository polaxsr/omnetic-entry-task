import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import {sessionExpired} from '../store/authActions';

/**
 * fetchBaseQuery that forgets the user on a 401, which sends them to the login page. The session
 * is the HttpOnly cookie; CSRF is checked by origin, so requests carry no token (ADR-0005).
 */
export function createBaseQuery(
  baseUrl = '/api'
): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> {
  const baseQuery = fetchBaseQuery({baseUrl});

  return async (args, api, extraOptions) => {
    const result = await baseQuery(args, api, extraOptions);
    // The session check itself is left to the auth slice, which ignores an answer that arrives
    // after a login or logout has replaced the session it asked about.
    if (result.error?.status === 401 && api.endpoint !== 'getSession') {
      api.dispatch(sessionExpired());
    }
    return result;
  };
}
