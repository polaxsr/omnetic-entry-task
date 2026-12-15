import {Navigate, Outlet, useLocation} from 'react-router';
import {useAppSelector} from '../store/store';

/** Routes for logged-in users. Anyone else goes to the login page and comes back after. */
export function RequireAuth() {
  const {status, loggedOut} = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (status !== 'authenticated') {
    // After Log out the next login starts on the task list, not on the last user's page.
    const state = loggedOut ? null : {from: location.pathname + location.search};
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}
