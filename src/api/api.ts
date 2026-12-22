import {createApi} from '@reduxjs/toolkit/query/react';
import {toApiError} from './apiError';
import {createBaseQuery} from './baseQuery';
import type {Credentials, Session, Task, TaskCreate, TaskList, TaskUpdate} from './types';

/**
 * A failed change the server answered (a 404: deleted in another tab) may leave the cache wrong,
 * so the list is asked again. Offline, that request would fail too.
 */
const serverAnswered = (failure: unknown) =>
  toApiError((failure as {error?: unknown}).error)?.status != null;

/** Every endpoint of docs/api/openapi.yaml. Paths are relative to `/api`. */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: createBaseQuery(),
  tagTypes: ['Task'],
  endpoints: (build) => ({
    getSession: build.query<Session, void>({
      query: () => '/auth/me',
    }),
    register: build.mutation<Session, Credentials>({
      query: (credentials) => ({url: '/auth/register', method: 'POST', body: credentials}),
    }),
    login: build.mutation<Session, Credentials>({
      query: (credentials) => ({url: '/auth/login', method: 'POST', body: credentials}),
    }),
    // The store drops the whole cache whenever the user changes (src/store/store.ts), so these
    // endpoints need no cache handling of their own.
    logout: build.mutation<void, void>({
      query: () => ({url: '/auth/logout', method: 'POST'}),
    }),

    listTasks: build.query<Task[], void>({
      query: () => '/tasks',
      transformResponse: (response: TaskList) => response.items,
      providesTags: (tasks = []) => [
        {type: 'Task', id: 'LIST'},
        ...tasks.map((task) => ({type: 'Task' as const, id: task.key})),
      ],
    }),
    getTask: build.query<Task, string>({
      query: (key) => `/tasks/${encodeURIComponent(key)}`,
      providesTags: (_task, _error, key) => [{type: 'Task', id: key}],
    }),
    createTask: build.mutation<Task, TaskCreate>({
      query: (task) => ({url: '/tasks', method: 'POST', body: task}),
      invalidatesTags: [{type: 'Task', id: 'LIST'}],
    }),
    // Complete and delete change the cache at once; an edit waits for the saved task. A failure
    // is undone by key, not with RTK's patch undo: that replays array positions, which another
    // delete may have shifted meanwhile. No refetch after success: no other task changes.
    updateTask: build.mutation<Task, {key: string; changes: TaskUpdate}>({
      query: ({key, changes}) => ({
        url: `/tasks/${encodeURIComponent(key)}`,
        method: 'PATCH',
        body: changes,
      }),
      onQueryStarted: async ({key, changes: {completed}}, {dispatch, getState, queryFulfilled}) => {
        const update = (saved: Partial<Task>) => {
          dispatch(
            api.util.updateQueryData('listTasks', undefined, (tasks) => {
              const found = tasks.find((task) => task.key === key);
              if (found) {
                Object.assign(found, saved);
              }
            })
          );
          dispatch(
            api.util.updateQueryData('getTask', key, (task) => {
              Object.assign(task, saved);
            })
          );
        };
        const before =
          api.endpoints.listTasks
            .select()(getState())
            .data?.find((task) => task.key === key) ??
          api.endpoints.getTask.select(key)(getState()).data;
        if (completed !== undefined) {
          update({completed});
        }
        try {
          update((await queryFulfilled).data);
        } catch (failure) {
          if (completed !== undefined && before) {
            update({completed: before.completed});
          }
          if (serverAnswered(failure)) {
            dispatch(
              api.util.invalidateTags([
                {type: 'Task', id: key},
                {type: 'Task', id: 'LIST'},
              ])
            );
          }
        }
      },
    }),
    deleteTask: build.mutation<void, string>({
      query: (key) => ({url: `/tasks/${encodeURIComponent(key)}`, method: 'DELETE'}),
      onQueryStarted: async (key, {dispatch, getState, queryFulfilled}) => {
        const tasks = api.endpoints.listTasks.select()(getState()).data ?? [];
        const index = tasks.findIndex((task) => task.key === key);
        const following = tasks.slice(index + 1).map((task) => task.key);
        dispatch(
          api.util.updateQueryData('listTasks', undefined, (draft) =>
            draft.filter((task) => task.key !== key)
          )
        );
        try {
          await queryFulfilled;
        } catch (failure) {
          // Back in front of the first following row still listed, without the network that may
          // just have failed.
          dispatch(
            api.util.updateQueryData('listTasks', undefined, (draft) => {
              if (index === -1 || draft.some((task) => task.key === key)) {
                return;
              }
              const at = draft.findIndex((task) => following.includes(task.key));
              draft.splice(at === -1 ? draft.length : at, 0, tasks[index]);
            })
          );
          if (serverAnswered(failure)) {
            dispatch(api.util.invalidateTags([{type: 'Task', id: 'LIST'}]));
          }
        }
      },
    }),
  }),
});

export const {
  useGetSessionQuery,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useListTasksQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = api;
