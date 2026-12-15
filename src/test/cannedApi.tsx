import {render} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router';
import App from '../App';
import '../i18n/i18n';
import {setupStore, type RootState} from '../store/store';

/*
 * Screen tests run the real app with canned API answers. jsdom has no fetch, so each test file
 * replaces the base query:
 *
 *   const mockAnswer = jest.fn();
 *   jest.mock('../api/baseQuery', () => ({createBaseQuery: () => (args: unknown) => mockAnswer(args)}));
 *   mockAnswer.mockImplementation(answers({'GET /auth/me': unauthorized}));
 */

type Args = string | {url: string; method?: string; body?: unknown};
type Answer = {data: unknown} | {error: unknown} | Promise<unknown>;

/** What the base query gets: `GET /auth/me`, `POST /auth/login` and so on. */
export const requestLine = (args: Args) =>
  typeof args === 'string' ? `GET ${args}` : `${args.method ?? 'GET'} ${args.url}`;

/** Answers by request line; a request with no answer fails the test. */
export function answers(table: Record<string, Answer | ((args: Args) => Answer)>) {
  return (args: Args) => {
    const answer = table[requestLine(args)];
    if (answer === undefined) {
      throw new Error(`No canned answer for ${requestLine(args)}`);
    }
    return typeof answer === 'function' ? answer(args) : answer;
  };
}

export const problem = (status: number, title: string, extra: object = {}) => ({
  error: {status, data: {type: 'about:blank', title, status, ...extra}},
});

export const unauthorized = problem(401, 'Unauthorized');
export const offline = {error: {status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch'}};

export function renderApp(path: string, preloadedState?: Partial<RootState>) {
  const store = setupStore(preloadedState);
  render(
    <Provider store={store}>
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </HelmetProvider>
    </Provider>
  );
  return store;
}
