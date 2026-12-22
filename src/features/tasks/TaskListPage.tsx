import {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import {useListTasksQuery} from '../../api/api';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {Card} from '../../components/Card';
import {EmptyState} from '../../components/EmptyState';
import {PageTitle} from '../../components/PageTitle';
import {Skeleton} from '../../components/Skeleton';
import {useAppSelector} from '../../store/store';
import {selectUser} from '../../store/authSlice';
import {formatDate} from './format';
import {TaskItem} from './TaskItem';
import {useTaskActions} from './useTaskActions';
import styles from './Tasks.module.css';

export function TaskListPage() {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const username = useAppSelector(selectUser)?.username ?? '';
  const {data: tasks, isLoading, isError, refetch} = useListTasksQuery();
  const actions = useTaskActions();

  const open = tasks?.filter((task) => !task.completed) ?? [];
  const done = tasks?.filter((task) => task.completed) ?? [];

  // A row that moves to the other section, or disappears, takes keyboard focus with it. Once the
  // list shows the change, focus goes to the moved row's checkbox, or after a delete to the next
  // row's link (else the Add task button).
  const list = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [focusAfter, setFocusAfter] = useState<
    {key: string; completed: boolean} | {deleted: string; next: string | null} | null
  >(null);

  useEffect(() => {
    if (!focusAfter || !tasks) {
      return;
    }
    const row = (key: string) => list.current?.querySelector(`[data-task-key="${key}"]`);
    if ('deleted' in focusAfter) {
      if (tasks.some((task) => task.key === focusAfter.deleted)) {
        return; // the list does not show the change yet
      }
      const next = focusAfter.next === null ? null : row(focusAfter.next)?.querySelector('a');
      (next ?? addButton.current)?.focus();
    } else {
      if (
        !tasks.some(
          (task) => task.key === focusAfter.key && task.completed === focusAfter.completed
        )
      ) {
        return;
      }
      row(focusAfter.key)?.querySelector('input')?.focus();
    }
    setFocusAfter(null);
  }, [focusAfter, tasks]);

  // The list changes before the server answers. Focus follows at once, and goes back to the
  // row when the action fails (or was ignored) and the row returns.
  const setCompleted = async (key: string, completed: boolean) => {
    setFocusAfter({key, completed});
    if (!(await actions.setCompleted(key, completed))) {
      setFocusAfter({key, completed: !completed});
    }
  };

  const remove = async (key: string) => {
    const order = [...open, ...done];
    const index = order.findIndex((task) => task.key === key);
    const next = order[index + 1] ?? order[index - 1];
    setFocusAfter({deleted: key, next: next?.key ?? null});
    if (await actions.remove(key)) {
      actions.forget(key);
    } else {
      setFocusAfter({key, completed: order[index].completed});
    }
  };

  const section = (title: string, list: typeof open) => (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <ul className={styles.list}>
        {list.map((task) => (
          <TaskItem
            key={task.key}
            task={task}
            onCompletedChange={(completed) => void setCompleted(task.key, completed)}
            onDelete={() => void remove(task.key)}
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
        <Button
          ref={addButton}
          icon="add"
          className={styles.addTask}
          onClick={() => void navigate('/tasks/new')}
        >
          {t('tasks.add')}
        </Button>
      </div>

      {actions.error && <Alert>{actions.error}</Alert>}

      {isLoading && <Skeleton label={t('tasks.loading')} rows={3} />}
      {isError && (
        <Alert>
          {t('tasks.loadFailed')}{' '}
          <Button variant="ghost" onClick={() => void refetch()}>
            {t('action.retry')}
          </Button>
        </Alert>
      )}

      <div ref={list} className={styles.rows}>
        {tasks &&
          (open.length > 0 ? (
            section(t('tasks.todo'), open)
          ) : (
            <EmptyState
              title={t(done.length > 0 ? 'tasks.emptyTitle' : 'tasks.noneTitle')}
              text={t(done.length > 0 ? 'tasks.emptyText' : 'tasks.noneText')}
            />
          ))}
        {done.length > 0 && section(t('tasks.completed'), done)}
      </div>
    </Card>
  );
}
