import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {api} from '../api/api';
import type {Session, User} from '../api/types';
import {sessionExpired, sessionRefreshed} from './authActions';

export interface AuthState {
  /** `unknown` until `GET /api/auth/me` has answered once. */
  status: 'unknown' | 'authenticated' | 'anonymous';
  user: User | null;
  /** The session's CSRF token, kept in memory only (never in storage, ADR-0005). */
  csrfToken: string | null;
  /**
   * The user ended the session with Log out. The login page then starts afresh instead of
   * returning to the page they were on, which may belong to the next user's keys (ADR-0006).
   */
  loggedOut: boolean;
  /**
   * The session ended under a logged-in user without Log out (it expired, or another tab logged
   * out). The login page says so, instead of appearing for no visible reason.
   */
  sessionEnded: boolean;
}

const initialState: AuthState = {
  status: 'unknown',
  user: null,
  csrfToken: null,
  loggedOut: false,
  sessionEnded: false,
};

const loggedIn = (_state: AuthState, {payload}: PayloadAction<Session>): AuthState => ({
  status: 'authenticated',
  user: payload.user,
  csrfToken: payload.csrfToken,
  loggedOut: false,
  sessionEnded: false,
});

const anonymous = (loggedOut: boolean, sessionEnded = false): AuthState => ({
  status: 'anonymous',
  user: null,
  csrfToken: null,
  loggedOut,
  sessionEnded,
});

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // A session that ends without Log out keeps the way back to the page the user was on.
      .addCase(sessionExpired, (state) =>
        anonymous(
          state.status !== 'authenticated' && state.loggedOut,
          state.status === 'authenticated' || state.sessionEnded
        )
      )
      .addCase(sessionRefreshed, loggedIn)
      // Login rotates the session and its token: always keep the newest one.
      .addMatcher(api.endpoints.login.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.register.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.logout.matchFulfilled, () => anonymous(true))
      // Log out answered 401: the session was already gone, but the user still asked to leave.
      .addMatcher(api.endpoints.logout.matchRejected, (state, {payload}) =>
        payload?.status === 401 ? anonymous(true) : state
      )
      // The first answer decides the status. A later one may describe a session that a login
      // or logout has replaced since, so it is ignored.
      .addMatcher(api.endpoints.getSession.matchFulfilled, (state, action) =>
        state.status === 'unknown' ? loggedIn(state, action) : state
      )
      .addMatcher(api.endpoints.getSession.matchRejected, (state, {payload}) =>
        // No session. Any other failure (offline, 5xx) leaves the status unknown, so the app
        // offers a retry instead of a login form that cannot work either.
        state.status === 'unknown' && payload?.status === 401 ? anonymous(false) : state
      );
  },
});
