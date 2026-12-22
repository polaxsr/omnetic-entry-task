import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {useGetSessionQuery} from '../api/api';
import {Button} from '../components/Button';
import {useAppSelector} from '../store/store';
import styles from './SessionGate.module.css';

/**
 * Asks the API once whether the browser already has a session, and holds the routes back until
 * it knows: otherwise a logged-in user would see the login page flash on every reload.
 */
export function SessionGate({children}: {children: ReactNode}) {
  const {t} = useTranslation();
  const status = useAppSelector((state) => state.auth.status);
  // Only until the status is known: afterwards login and logout keep it up to date, and a late
  // answer could describe a session that no longer exists.
  const {isError, isFetching, refetch} = useGetSessionQuery(undefined, {
    skip: status !== 'unknown',
  });

  if (status !== 'unknown') {
    return children;
  }
  if (isError && !isFetching) {
    return (
      <div role="alert">
        <p>{t('session.unavailable')}</p>
        <Button onClick={() => void refetch()}>{t('action.retry')}</Button>
      </div>
    );
  }
  return (
    <p role="status" className={styles.loading}>
      {t('session.loading')}
    </p>
  );
}
