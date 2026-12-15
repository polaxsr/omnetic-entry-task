import {createAction} from '@reduxjs/toolkit';
import type {Session} from '../api/types';

/*
 * Actions the base query dispatches. They live apart from the auth slice so the base query can
 * import them without an import cycle (slice → api → base query → slice).
 */

/** The API answered 401: there is no session, whatever the app thought. */
export const sessionExpired = createAction('auth/sessionExpired');

/**
 * A fresh `GET /api/auth/me` after a 403: the CSRF token was stale because the session was
 * renewed elsewhere, for example by a login in another tab, possibly as another user.
 */
export const sessionRefreshed = createAction<Session>('auth/sessionRefreshed');
