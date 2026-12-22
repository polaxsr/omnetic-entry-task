import {createApi} from '@reduxjs/toolkit/query/react';
import {createBaseQuery} from './baseQuery';
import type {Credentials, Session, Task, TaskCreate, TaskList, TaskUpdate} from './types';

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
    // Complete and delete change the cache at once and undo on failure; an edit waits for the
    // saved task. No refetch afterwards: no other task changes. Recipes change the draft, so an
    // undo restores this one task only, not other actions that finished meanwhile.
    updateTask: build.mutation<Task, {key: string; changes: TaskUpdate}>({
      query: ({key, changes}) => ({
        url: `/tasks/${encodeURIComponent(key)}`,
        method: 'PATCH',
        body: changes,
      }),
      onQueryStarted: async ({key, changes}, {dispatch, queryFulfilled}) => {
        const update = (saved: Partial<Task>) => [
          dispatch(
            api.util.updateQueryData('listTasks', undefined, (tasks) => {
              const found = tasks.find((task) => task.key === key);
              if (found) {
                Object.assign(found, saved);
              }
            })
          ),
          dispatch(
            api.util.updateQueryData('getTask', key, (task) => {
              Object.assign(task, saved);
            })
          ),
        ];
        const patches =
          changes.completed === undefined ? [] : update({completed: changes.completed});
        try {
          update((await queryFulfilled).data);
        } catch {
          patches.forEach((patch) => patch.undo());
        }
      },
    }),
    deleteTask: build.mutation<void, string>({
      query: (key) => ({url: `/tasks/${encodeURIComponent(key)}`, method: 'DELETE'}),
      onQueryStarted: async (key, {dispatch, queryFulfilled}) => {
        const patch = dispatch(
          api.util.updateQueryData('listTasks', undefined, (tasks) => {
            const index = tasks.findIndex((task) => task.key === key);
            if (index !== -1) {
              tasks.splice(index, 1);
            }
          })
        );
        queryFulfilled.catch(patch.undo);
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
