import type {KeyboardEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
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
 * One row of the task list. The row opens the task (click, or Enter when focused); the checkbox
 * and the quick-actions menu inside it keep their clicks and keys to themselves.
 */
export function TaskItem({task, onCompletedChange, onDelete}: TaskItemProps) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const open = () => void navigate(`/tasks/${task.key}`);

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      open();
    }
  };

  return (
    <li
      className={[styles.item, task.completed && styles.done].filter(Boolean).join(' ')}
      tabIndex={0}
      aria-label={t('task.open', {title: task.title, key: task.key})}
      onClick={open}
      onKeyDown={onKeyDown}
    >
      <Checkbox
        checked={task.completed}
        onChange={onCompletedChange}
        label={t(task.completed ? 'task.markIncompleteOf' : 'task.completeOf', {title: task.title})}
      />
      <div className={styles.body}>
        <p className={styles.title}>
          {task.title}
          <span className={styles.key}>{task.key}</span>
        </p>
        {task.description !== '' && <p className={styles.description}>{task.description}</p>}
      </div>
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
    </li>
  );
}
