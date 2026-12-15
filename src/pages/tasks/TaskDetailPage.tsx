import {useTranslation} from 'react-i18next';
import {Link, useNavigate, useParams} from 'react-router';
import {useGetTaskQuery} from '../../api/api';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {Card} from '../../components/Card';
import {Checkbox} from '../../components/Checkbox';
import {IconButton} from '../../components/IconButton';
import {PageTitle} from '../../components/PageTitle';
import {useTaskActions} from './useTaskActions';
import styles from './Tasks.module.css';

/** One task in full, with edit, complete and delete. */
export function TaskDetailPage() {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const {key = ''} = useParams();
  const {data: task, error, isLoading, refetch} = useGetTaskQuery(key);
  const actions = useTaskActions();

  if (isLoading) {
    return <p role="status">{t('tasks.loading')}</p>;
  }
  if (!task) {
    const notFound = error !== undefined && 'status' in error && error.status === 404;
    return (
      <Card>
        <PageTitle page={t('task.notFound')} />
        <h1 className={styles.heading}>{t(notFound ? 'task.notFound' : 'task.loadFailed')}</h1>
        <p className={styles.full}>{t(notFound ? 'task.notFoundText' : 'error.network')}</p>
        <div className={styles.actions}>
          {!notFound && <Button onClick={() => void refetch()}>{t('action.retry')}</Button>}
          <Link to="/">{t('task.backToList')}</Link>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <PageTitle page={task.title} />
      <div className={styles.formHead}>
        <IconButton
          icon="backwards"
          shape="round"
          label={t('task.back')}
          onClick={() => void navigate('/')}
        />
        <h1 className={styles.heading}>{task.title}</h1>
        <span className={styles.key}>{task.key}</span>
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
        <label className={styles.toggle}>
          <Checkbox
            checked={task.completed}
            onChange={(completed) => void actions.setCompleted(task.key, completed)}
            label={t(task.completed ? 'task.markIncomplete' : 'task.markCompleted')}
          />
          <span aria-hidden="true">
            {t(task.completed ? 'task.markIncomplete' : 'task.markCompleted')}
          </span>
        </label>
        <Button
          variant="danger"
          onClick={async () => {
            if (await actions.remove(task.key)) {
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
