import {createAction} from '@reduxjs/toolkit';
import type {Session} from '../api/types';

// Apart from the auth slice, so the base query can import them without an import cycle.

/** The API answered 401: there is no session, whatever the app thought. */
export const sessionExpired = createAction('auth/sessionExpired');

/** Another tab logged in, and `GET /api/auth/me` named the session's user. */
export const sessionRefreshed = createAction<Session>('auth/sessionRefreshed');
