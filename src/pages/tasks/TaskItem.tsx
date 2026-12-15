import {useTranslation} from 'react-i18next';
import {Link, useNavigate} from 'react-router';
import type {Task} from '../../api/types';
import {Checkbox} from '../../components/Checkbox';
import {Menu} from '../../components/Menu';
import styles from './Tasks.module.css';

interface TaskItemProps {
  task: Task;
  onCompletedChange: (completed: boolean) => void;
  onDelete: () => void;
}

/**
 * One row of the task list. The title is a link whose click area covers the row, so the whole
 * row opens the task and screen readers announce it as a link; the checkbox and the menu sit
 * above that area.
 */
export function TaskItem({task, onCompletedChange, onDelete}: TaskItemProps) {
  const {t} = useTranslation();
  const navigate = useNavigate();

  return (
    <li
      className={[styles.item, task.completed && styles.done].filter(Boolean).join(' ')}
      data-task-key={task.key}
    >
      <span className={styles.control}>
        <Checkbox
          checked={task.completed}
          onChange={onCompletedChange}
          label={t(task.completed ? 'task.markIncompleteOf' : 'task.completeOf', {
            title: task.title,
          })}
        />
      </span>
      <div className={styles.body}>
        <p className={styles.title}>
          <Link to={`/tasks/${task.key}`} className={styles.link}>
            {task.title}
          </Link>
          <span className={styles.key}>{task.key}</span>
        </p>
        {task.description !== '' && <p className={styles.description}>{task.description}</p>}
      </div>
      <span className={styles.control}>
        <Menu
          label={t('task.actions', {key: task.key})}
          items={[
            {
              label: t(task.completed ? 'task.markIncomplete' : 'task.complete'),
              onSelect: () => onCompletedChange(!task.completed),
            },
            {label: t('task.edit'), onSelect: () => void navigate(`/tasks/${task.key}/edit`)},
            {label: t('task.delete'), onSelect: onDelete, tone: 'danger'},
          ]}
        />
      </span>
    </li>
  );
}
