import {Navigate, Outlet, useLocation} from 'react-router';
import {useAppSelector} from '../store/store';

/** Routes for logged-in users. Anyone else goes to the login page and comes back after. */
export function RequireAuth() {
  const auth = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (auth.status !== 'authenticated') {
    // After Log out the next login starts on the task list, not on the last user's page.
    const state =
      auth.status === 'anonymous' && auth.reason === 'loggedOut'
        ? null
        : {from: location.pathname + location.search};
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}
