import {useEffect, useRef} from 'react';
import {useTranslation} from 'react-i18next';
import {useNavigate, useParams} from 'react-router';
import {useGetTaskQuery} from '../../api/api';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {Card} from '../../components/Card';
import {Checkbox} from '../../components/Checkbox';
import {IconButton} from '../../components/IconButton';
import {PageTitle} from '../../components/PageTitle';
import {Skeleton} from '../../components/Skeleton';
import {TaskLoadError} from './TaskLoadError';
import {useTaskActions} from './useTaskActions';
import styles from './Tasks.module.css';

/** One task in full, with edit, complete and delete. */
export function TaskDetailPage() {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const {key = ''} = useParams();
  const {data: task, error, isLoading, refetch} = useGetTaskQuery(key);
  const actions = useTaskActions();
  // Forget the task once this page has gone: the query's own cleanup, declared above, has
  // unsubscribed by then, so the invalidation removes the entry instead of refetching it.
  const deleted = useRef(false);
  const {forget} = actions;
  useEffect(
    () => () => {
      if (deleted.current) {
        forget(key);
      }
    },
    [forget, key]
  );

  if (isLoading) {
    return (
      <Card>
        <Skeleton label={t('tasks.loading')} rows={1} />
      </Card>
    );
  }
  if (!task) {
    return <TaskLoadError error={error} retry={() => void refetch()} />;
  }

  return (
    <Card className={task.completed ? styles.done : undefined}>
      <PageTitle page={task.title} />
      <div className={styles.pageHead}>
        <IconButton
          icon="backwards"
          shape="round"
          label={t('task.back')}
          onClick={() => void navigate('/')}
        />
        <div className={styles.titleRow}>
          <span className={styles.detailCheck}>
            <Checkbox
              checked={task.completed}
              onChange={(completed) => void actions.setCompleted(task.key, completed)}
              label={t(task.completed ? 'task.markIncomplete' : 'task.markCompleted')}
            />
          </span>
          <div className={styles.pageTitle}>
            <h1 className={styles.heading}>{task.title}</h1>
            <span className={styles.key}>{task.key}</span>
          </div>
        </div>
      </div>
      {actions.error && <Alert>{actions.error}</Alert>}
      <p className={styles.full}>
        {task.description !== '' ? (
          task.description
        ) : (
          <span className={styles.muted}>{t('task.noDescription')}</span>
        )}
      </p>
      <div className={styles.actions}>
        <Button icon="forward" onClick={() => void navigate(`/tasks/${task.key}/edit`)}>
          {t('task.edit')}
        </Button>
        <Button
          variant="danger"
          busy={actions.deleting}
          onClick={async () => {
            if (await actions.remove(task.key)) {
              deleted.current = true;
              void navigate('/', {replace: true});
            }
          }}
        >
          {t('task.delete')}
        </Button>
      </div>
    </Card>
  );
}
