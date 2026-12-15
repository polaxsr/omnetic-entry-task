import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {api} from '../api/api';
import type {Session, User} from '../api/types';
import {sessionExpired} from './authActions';

export interface AuthState {
  /** `unknown` until `GET /api/auth/me` has answered once. */
  status: 'unknown' | 'authenticated' | 'anonymous';
  user: User | null;
  /** The session's CSRF token, kept in memory only (never in storage, ADR-0005). */
  csrfToken: string | null;
}

const initialState: AuthState = {status: 'unknown', user: null, csrfToken: null};

const loggedIn = (_state: AuthState, {payload}: PayloadAction<Session>): AuthState => ({
  status: 'authenticated',
  user: payload.user,
  csrfToken: payload.csrfToken,
});

const loggedOut = (): AuthState => ({status: 'anonymous', user: null, csrfToken: null});

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(sessionExpired, loggedOut)
      // Login rotates the session and its token: always keep the newest one.
      .addMatcher(api.endpoints.getSession.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.login.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.register.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.logout.matchFulfilled, loggedOut)
      .addMatcher(api.endpoints.getSession.matchRejected, (state, {payload}) =>
        // No session. Any other failure (offline, 5xx) leaves the status unknown, so the app
        // offers a retry instead of a login form that cannot work either.
        payload?.status === 401 ? loggedOut() : state
      );
  },
});
