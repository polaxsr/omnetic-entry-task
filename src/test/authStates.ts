import type {AuthState} from '../store/authSlice';

export const session = {user: {username: 'Anette'}};

export const unknownAuth: AuthState = {
  status: 'unknown',
  user: null,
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
