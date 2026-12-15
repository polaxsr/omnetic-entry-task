import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useDeleteTaskMutation, useUpdateTaskMutation} from '../../api/api';
import {toApiError} from '../../api/apiError';

/** Complete and delete, shared by the list and the detail page, with one error message. */
export function useTaskActions() {
  const {t} = useTranslation();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
      await action();
      return true;
    } catch (failure) {
      const apiError = toApiError(failure as Parameters<typeof toApiError>[0]);
      setError(
        apiError?.status === null
          ? t('error.network')
          : (apiError?.message ?? t('error.unexpected'))
      );
      return false;
    }
  };

  return {
    error,
    setCompleted: (key: string, completed: boolean) =>
      run(() => updateTask({key, changes: {completed}}).unwrap()),
    remove: (key: string) => run(() => deleteTask(key).unwrap()),
  };
}
