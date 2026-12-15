import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {useGetSessionQuery} from '../api/api';
import {useAppSelector} from '../store/store';

/**
 * Asks the API once whether the browser already has a session, and holds the routes back until
 * it knows: otherwise a logged-in user would see the login page flash on every reload.
 */
export function SessionGate({children}: {children: ReactNode}) {
  const {t} = useTranslation();
  const status = useAppSelector((state) => state.auth.status);
  const {isError, isFetching, refetch} = useGetSessionQuery();

  if (status !== 'unknown') {
    return children;
  }
  if (isError && !isFetching) {
    return (
      <div role="alert">
        <p>{t('session.unavailable')}</p>
        <button type="button" onClick={() => void refetch()}>
          {t('action.retry')}
        </button>
      </div>
    );
  }
  return <p role="status">{t('session.loading')}</p>;
}
