import {createAction} from '@reduxjs/toolkit';

/**
 * The API answered 401: there is no session, whatever the app thought. Lives apart from the auth slice so the base query can dispatch it without an
 * import cycle (slice → api → base query → slice).
 */
export const sessionExpired = createAction('auth/sessionExpired');
