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
      // Another user may have been logged in before: never show their cached tasks.
      invalidatesTags: ['Task'],
    }),
    logout: build.mutation<void, void>({
      query: () => ({url: '/auth/logout', method: 'POST'}),
      async onQueryStarted(_, {dispatch, queryFulfilled}) {
        try {
          await queryFulfilled;
          dispatch(api.util.resetApiState());
        } catch {
          // The page shows the error; the cache stays as it was.
        }
      },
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
    updateTask: build.mutation<Task, {key: string; changes: TaskUpdate}>({
      query: ({key, changes}) => ({
        url: `/tasks/${encodeURIComponent(key)}`,
        method: 'PATCH',
        body: changes,
      }),
      invalidatesTags: (_task, _error, {key}) => [
        {type: 'Task', id: key},
        {type: 'Task', id: 'LIST'},
      ],
    }),
    deleteTask: build.mutation<void, string>({
      query: (key) => ({url: `/tasks/${encodeURIComponent(key)}`, method: 'DELETE'}),
      // Only the list: refetching the deleted task itself would just get a 404.
      invalidatesTags: [{type: 'Task', id: 'LIST'}],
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
