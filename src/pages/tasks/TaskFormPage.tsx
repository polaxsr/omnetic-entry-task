import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {useNavigate, useParams} from 'react-router';
import {useCreateTaskMutation, useGetTaskQuery, useUpdateTaskMutation} from '../../api/api';
import {toApiError, type ApiError} from '../../api/apiError';
import type {Task} from '../../api/types';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {Card} from '../../components/Card';
import {TextArea, TextField} from '../../components/Field';
import {IconButton} from '../../components/IconButton';
import {PageTitle} from '../../components/PageTitle';
import {errorMessage} from '../errorMessage';
import {TaskLoadError} from './TaskLoadError';
import styles from './Tasks.module.css';

/** `/tasks/new` and `/tasks/:key/edit`. Editing waits for the task before showing the form. */
export function TaskFormPage() {
  const {t} = useTranslation();
  const {key} = useParams();
  const {
    data: task,
    isLoading,
    error,
    refetch,
  } = useGetTaskQuery(key ?? '', {skip: key === undefined});

  if (key !== undefined && isLoading) {
    return <p role="status">{t('tasks.loading')}</p>;
  }
  if (key !== undefined && !task) {
    return <TaskLoadError error={error} retry={() => void refetch()} />;
  }
  return <TaskForm key={task?.key ?? 'new'} task={task} />;
}

function TaskForm({task}: {task?: Task}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const [createTask, creating] = useCreateTaskMutation();
  const [updateTask, updating] = useUpdateTaskMutation();
  const busy = creating.isLoading || updating.isLoading;
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [missingTitle, setMissingTitle] = useState(false);
  const [failure, setFailure] = useState<ApiError | null>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const descriptionInput = useRef<HTMLTextAreaElement>(null);
  const focusFirstError = useRef(false);

  const titleError = missingTitle ? t('field.mandatory') : failure?.fieldErrors.title;
  const descriptionError = failure?.fieldErrors.description;
  const formMessage = failure && !titleError && !descriptionError ? errorMessage(failure, t) : null;

  useEffect(() => {
    if (focusFirstError.current) {
      focusFirstError.current = false;
      if (titleError) {
        titleInput.current?.focus();
      } else if (descriptionError) {
        descriptionInput.current?.focus();
      }
    }
  });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) {
      return;
    }
    const empty = title.trim() === '';
    setMissingTitle(empty);
    setFailure(null);
    if (empty) {
      focusFirstError.current = true;
      return;
    }
    try {
      if (task) {
        await updateTask({key: task.key, changes: {title, description}}).unwrap();
      } else {
        await createTask({title, description}).unwrap();
      }
      void navigate('/');
    } catch (error) {
      focusFirstError.current = true;
      setFailure(toApiError(error as Parameters<typeof toApiError>[0]));
    }
  };

  const heading = task ? task.title : t('form.newTask');

  return (
    <Card>
      <PageTitle page={task ? t('page.editTask') : t('page.newTask')} />
      <div className={styles.pageHead}>
        <IconButton
          icon="backwards"
          shape="round"
          label={t('task.back')}
          onClick={() => void navigate('/')}
        />
        <div className={styles.pageTitle}>
          <h1 className={styles.heading}>{heading}</h1>
          {task && <span className={styles.key}>{task.key}</span>}
        </div>
      </div>
      <form noValidate onSubmit={(event) => void onSubmit(event)}>
        {formMessage && <Alert>{formMessage}</Alert>}
        <TextField
          ref={titleInput}
          label={t('form.title')}
          required
          value={title}
          error={titleError}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextArea
          ref={descriptionInput}
          label={t('form.description')}
          value={description}
          error={descriptionError}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className={styles.formActions}>
          <Button variant="ghost" stretchOnMobile onClick={() => void navigate('/')}>
            {t(task ? 'form.discard' : 'form.cancel')}
          </Button>
          <Button type="submit" icon="forward" stretchOnMobile busy={busy}>
            {t(task ? 'form.save' : 'form.create')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
