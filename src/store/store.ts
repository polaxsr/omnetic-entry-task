import {combineReducers, configureStore, createListenerMiddleware} from '@reduxjs/toolkit';
import {useDispatch, useSelector} from 'react-redux';
import {api} from '../api/api';
import {authSlice} from './authSlice';

const rootReducer = combineReducers({
  [api.reducerPath]: api.reducer,
  auth: authSlice.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/**
 * A new store: one for the app, a fresh one per test.
 *
 * The API cache belongs to one user. Whenever the user changes (log in, log out, a session
 * that expired, a login as someone else in another tab), every cached response is dropped, so
 * nobody ever sees the previous user's tasks.
 */
export function setupStore(preloadedState?: Partial<RootState>) {
  const userChange = createListenerMiddleware<RootState>();
  userChange.startListening({
    predicate: (_action, current, previous) =>
      current.auth.user?.username !== previous.auth.user?.username,
    effect: async (_action, {delay, dispatch}) => {
      // resetApiState aborts requests in flight, including the one that changed the user
      // (a 401, or the session check after another tab logged in). Let that one finish first.
      await delay(0);
      dispatch(api.util.resetApiState());
    },
  });

  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(userChange.middleware).concat(api.middleware),
  });
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
