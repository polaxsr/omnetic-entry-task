import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {Button} from '../../components/Button';
import {Card} from '../../components/Card';
import {PageTitle} from '../../components/PageTitle';
import styles from './Tasks.module.css';

/**
 * A task that could not be shown: a 404 (missing, or another user's: the API does not tell them
 * apart) or a failed request, which can be retried.
 */
export function TaskLoadError({error, retry}: {error: unknown; retry: () => void}) {
  const {t} = useTranslation();
  const notFound =
    typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
  const heading = t(notFound ? 'task.notFound' : 'task.loadFailed');

  return (
    <Card>
      <PageTitle page={heading} />
      <h1 className={styles.heading}>{heading}</h1>
      <p className={styles.full}>{t(notFound ? 'task.notFoundText' : 'error.network')}</p>
      <div className={styles.actions}>
        {!notFound && <Button onClick={retry}>{t('action.retry')}</Button>}
        <Link to="/">{t('task.backToList')}</Link>
      </div>
    </Card>
  );
}
