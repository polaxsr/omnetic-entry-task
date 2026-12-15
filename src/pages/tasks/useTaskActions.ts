import {useCallback, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {api, useDeleteTaskMutation, useUpdateTaskMutation} from '../../api/api';
import {toApiError} from '../../api/apiError';
import {useAppDispatch} from '../../store/store';

/**
 * Complete and delete, shared by the list and the detail page, with one error message. A task
 * with a request running ignores further actions, so a double click sends one request.
 */
export function useTaskActions() {
  const {t} = useTranslation();
  const dispatch = useAppDispatch();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask, deletion] = useDeleteTaskMutation();
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(new Set<string>());
  const forget = useCallback(
    (key: string) => dispatch(api.util.invalidateTags([{type: 'Task', id: key}])),
    [dispatch]
  );

  const run = async (key: string, action: () => Promise<unknown>): Promise<boolean> => {
    if (pending.current.has(key)) {
      return false;
    }
    pending.current.add(key);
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
    } finally {
      pending.current.delete(key);
    }
  };

  return {
    error,
    deleting: deletion.isLoading,
    setCompleted: (key: string, completed: boolean) =>
      run(key, () => updateTask({key, changes: {completed}}).unwrap()),
    remove: (key: string) => run(key, () => deleteTask(key).unwrap()),
    /**
     * Drops a deleted task's cached copy, or Back to its edit page would show it. Call it once
     * nothing shows the task: invalidating a query that is still on screen refetches it (a 404).
     */
    forget,
  };
}
