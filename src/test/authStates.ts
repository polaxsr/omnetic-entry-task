import type {AuthState} from '../store/authSlice';

export const session = {user: {username: 'Anette'}, csrfToken: 'token-1'};

export const unknownAuth: AuthState = {
  status: 'unknown',
  user: null,
  csrfToken: null,
  loggedOut: false,
  sessionEnded: false,
};
export const anonymousAuth: AuthState = {...unknownAuth, status: 'anonymous'};
export const authenticatedAuth: AuthState = {
  status: 'authenticated',
  ...session,
  loggedOut: false,
  sessionEnded: false,
};
