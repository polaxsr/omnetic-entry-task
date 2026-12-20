import type {AuthState} from '../store/authSlice';

export const session = {user: {username: 'Anette'}};

export const unknownAuth: AuthState = {status: 'unknown'};
export const anonymousAuth: AuthState = {status: 'anonymous', reason: 'initial'};
export const loggedOutAuth: AuthState = {status: 'anonymous', reason: 'loggedOut'};
export const sessionEndedAuth: AuthState = {status: 'anonymous', reason: 'sessionEnded'};
export const authenticatedAuth: AuthState = {status: 'authenticated', ...session};
