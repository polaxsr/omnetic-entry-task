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
import {Skeleton} from '../../components/Skeleton';
import {errorMessage} from '../../api/errorMessage';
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
    return (
      <Card>
        <Skeleton label={t('tasks.loading')} rows={1} />
      </Card>
    );
  }
  if (key !== undefined && !task) {
    return <TaskLoadError error={error} retry={() => void refetch()} />;
  }
  return <TaskForm key={task?.key ?? 'new'} task={task} />;
}

interface SubmitResult {
  missingTitle: boolean;
  failure: ApiError | null;
}

function TaskForm({task}: {task?: Task}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const [createTask, creating] = useCreateTaskMutation();
  const [updateTask, updating] = useUpdateTaskMutation();
  const busy = creating.isLoading || updating.isLoading;
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [result, setResult] = useState<SubmitResult>({missingTitle: false, failure: null});
  const {missingTitle, failure} = result;
  const titleInput = useRef<HTMLInputElement>(null);
  const descriptionInput = useRef<HTMLTextAreaElement>(null);

  const titleError = missingTitle ? t('field.mandatory') : failure?.fieldErrors.title;
  const descriptionError = failure?.fieldErrors.description;
  const formMessage = failure && !titleError && !descriptionError ? errorMessage(failure, t) : null;

  // After a failed submit, focus the first field with an error, so a screen reader reads it.
  // Keyed on the result object (see CredentialsForm), not the translated messages.
  useEffect(() => {
    if (result.missingTitle || result.failure?.fieldErrors.title) {
      titleInput.current?.focus();
    } else if (result.failure?.fieldErrors.description) {
      descriptionInput.current?.focus();
    }
  }, [result]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) {
      return;
    }
    const empty = title.trim() === '';
    setResult({missingTitle: empty, failure: null});
    if (empty) {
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
      setResult({missingTitle: false, failure: toApiError(error)});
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
