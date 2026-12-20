import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {api} from '../api/api';
import type {Session, User} from '../api/types';
import {sessionExpired, sessionRefreshed} from './authActions';

export type AuthState =
  /** Until `GET /api/auth/me` has answered once. */
  | {status: 'unknown'}
  | {status: 'authenticated'; user: User}
  | {
      status: 'anonymous';
      /**
       * `loggedOut`: the user ended the session with Log out, so the login page starts afresh
       * instead of returning to a page that may belong to the next user's keys (ADR-0006).
       * `sessionEnded`: it ended without Log out (it expired, or another tab logged out), so the
       * login page says so instead of appearing for no visible reason.
       */
      reason: 'initial' | 'loggedOut' | 'sessionEnded';
    };

const initialState = {status: 'unknown'} satisfies AuthState as AuthState;

const loggedIn = (_state: AuthState, {payload}: PayloadAction<Session>): AuthState => ({
  status: 'authenticated',
  user: payload.user,
});

type AnonymousReason = Extract<AuthState, {status: 'anonymous'}>['reason'];

const anonymous = (reason: AnonymousReason): AuthState => ({
  status: 'anonymous',
  reason,
});

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // A session that ends without Log out keeps the way back to the page the user was on.
      .addCase(sessionExpired, (state) => {
        if (state.status === 'authenticated') return anonymous('sessionEnded');
        return state.status === 'anonymous' ? state : anonymous('initial');
      })
      .addCase(sessionRefreshed, loggedIn)
      .addMatcher(api.endpoints.login.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.register.matchFulfilled, loggedIn)
      .addMatcher(api.endpoints.logout.matchFulfilled, () => anonymous('loggedOut'))
      // Log out answered 401: the session was already gone, but the user still asked to leave.
      .addMatcher(api.endpoints.logout.matchRejected, (state, {payload}) =>
        payload?.status === 401 ? anonymous('loggedOut') : state
      )
      // The first answer decides the status. A later one may describe a session that a login
      // or logout has replaced since, so it is ignored.
      .addMatcher(api.endpoints.getSession.matchFulfilled, (state, action) =>
        state.status === 'unknown' ? loggedIn(state, action) : state
      )
      .addMatcher(api.endpoints.getSession.matchRejected, (state, {payload}) =>
        // No session. Any other failure (offline, 5xx) leaves the status unknown, so the app
        // offers a retry instead of a login form that cannot work either.
        state.status === 'unknown' && payload?.status === 401 ? anonymous('initial') : state
      );
  },
});

export const selectUser = ({auth}: {auth: AuthState}): User | null =>
  auth.status === 'authenticated' ? auth.user : null;

export const selectAnonymousReason = ({auth}: {auth: AuthState}): AnonymousReason | null =>
  auth.status === 'anonymous' ? auth.reason : null;
