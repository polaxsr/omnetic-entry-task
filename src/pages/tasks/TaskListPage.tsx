import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import {useListTasksQuery} from '../../api/api';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {Card} from '../../components/Card';
import {EmptyState} from '../../components/EmptyState';
import {PageTitle} from '../../components/PageTitle';
import {useAppSelector} from '../../store/store';
import {formatDate} from './format';
import {TaskItem} from './TaskItem';
import {useTaskActions} from './useTaskActions';
import styles from './Tasks.module.css';

export function TaskListPage() {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const username = useAppSelector((state) => state.auth.user?.username ?? '');
  const {data: tasks, isLoading, isError, refetch} = useListTasksQuery();
  const actions = useTaskActions();

  const open = tasks?.filter((task) => !task.completed) ?? [];
  const done = tasks?.filter((task) => task.completed) ?? [];

  const section = (title: string, list: typeof open) => (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <ul className={styles.list}>
        {list.map((task) => (
          <TaskItem
            key={task.key}
            task={task}
            onCompletedChange={(completed) => void actions.setCompleted(task.key, completed)}
            onDelete={() => void actions.remove(task.key)}
          />
        ))}
      </ul>
    </section>
  );

  return (
    <Card>
      <PageTitle page={t('page.tasks')} />
      <div className={styles.head}>
        <div>
          <h1 className={styles.heading}>{t('tasks.greeting', {username})}</h1>
          <p className={styles.muted}>{formatDate(new Date())}</p>
        </div>
        <Button icon="add" onClick={() => void navigate('/tasks/new')}>
          {t('tasks.add')}
        </Button>
      </div>

      {actions.error && <Alert>{actions.error}</Alert>}

      {isLoading && <p role="status">{t('tasks.loading')}</p>}
      {isError && (
        <Alert>
          {t('tasks.loadFailed')}{' '}
          <Button variant="ghost" onClick={() => void refetch()}>
            {t('action.retry')}
          </Button>
        </Alert>
      )}

      {tasks &&
        (open.length > 0 ? (
          section(t('tasks.todo'), open)
        ) : (
          <EmptyState title={t('tasks.emptyTitle')} text={t('tasks.emptyText')} />
        ))}
      {done.length > 0 && section(t('tasks.completed'), done)}
    </Card>
  );
}
