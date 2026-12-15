import {Navigate, Outlet, useLocation} from 'react-router';
import {useAppSelector} from '../store/store';

/** Routes for logged-in users. Anyone else goes to the login page and comes back after. */
export function RequireAuth() {
  const status = useAppSelector((state) => state.auth.status);
  const location = useLocation();

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{from: location.pathname}} />;
  }
  return <Outlet />;
}
