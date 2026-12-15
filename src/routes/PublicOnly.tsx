import {Navigate, Outlet, useLocation} from 'react-router';
import {useAppSelector} from '../store/store';

/** Login and register. A logged-in user goes on to the page they asked for, or the task list. */
export function PublicOnly() {
  const status = useAppSelector((state) => state.auth.status);
  const location = useLocation();
  const from = (location.state as {from?: unknown} | null)?.from;

  if (status === 'authenticated') {
    return <Navigate to={typeof from === 'string' ? from : '/'} replace />;
  }
  return <Outlet />;
}
