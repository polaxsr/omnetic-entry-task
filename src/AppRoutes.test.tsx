import {act, fireEvent, render, screen} from '@testing-library/react';
import {Provider} from 'react-redux';
import {MemoryRouter, useLocation} from 'react-router';
import {AppRoutes} from './AppRoutes';
import './i18n/i18n';
import {sessionRefreshed} from './store/authActions';
import {setupStore} from './store/store';
import type {AuthState} from './store/authSlice';
import {anonymousAuth, authenticatedAuth, unknownAuth} from './test/authStates';
import {answers} from './test/cannedApi';

const task = {
  key: 'ZEN00001',
  title: 'First',
  description: '',
  completed: false,
  createdAt: '2026-12-15T09:30:00+00:00',
  updatedAt: '2026-12-15T09:30:00+00:00',
};
const mockAnswer = jest.fn();
jest.mock('./api/baseQuery', () => ({createBaseQuery: () => (args: unknown) => mockAnswer(args)}));
beforeEach(() =>
  mockAnswer.mockImplementation(
    answers({'GET /tasks': {data: {items: [task]}}, 'GET /tasks/ZEN00001': {data: task}})
  )
);

type Entry = string | {pathname: string; search?: string; state: unknown};

/** Shows where the router ended up and with which state, next to the page itself. */
function Where() {
  const location = useLocation();
  return <output data-testid="where">{JSON.stringify([location.pathname, location.state])}</output>;
}

function renderAt(path: Entry, auth: AuthState) {
  render(
    <Provider store={setupStore({auth})}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <Where />
      </MemoryRouter>
    </Provider>
  );
}

const heading = async () => (await screen.findByRole('heading', {level: 1})).textContent;
const where = () => JSON.parse(screen.getByTestId('where').textContent ?? '[]');

describe('routes', () => {
  it.each([
    ['/', 'Hello Anette!'],
    ['/tasks/new', 'New task'],
    ['/tasks/ZEN00001', 'First'],
    ['/tasks/ZEN00001/edit', 'First'],
  ])('shows a logged-in user %s', async (path, title) => {
    renderAt(path, authenticatedAuth);
    expect(await heading()).toBe(title);
  });

  it('sends a visitor without a session to the login page, remembering the page', async () => {
    renderAt('/tasks/new?from=menu', anonymousAuth);
    expect(await heading()).toBe('It’s good to have you back!');
    expect(where()).toEqual(['/login', {from: '/tasks/new?from=menu'}]);
  });

  it('also while the session is still unknown', async () => {
    renderAt('/tasks/new', unknownAuth);
    expect(await heading()).toBe('It’s good to have you back!');
  });

  it('forgets the page after Log out, so the next user starts on their task list', async () => {
    renderAt('/tasks/ZEN00007/edit', {...anonymousAuth, loggedOut: true});
    expect(where()).toEqual(['/login', null]);
  });

  it('lets a visitor without a session register', async () => {
    renderAt('/register', anonymousAuth);
    expect(await heading()).toBe('Create your account!');
  });

  it('takes a logged-in user away from the login page', async () => {
    renderAt('/login', authenticatedAuth);
    expect(await heading()).toBe('Hello Anette!');
  });

  it('returns to the page asked for before logging in', async () => {
    renderAt({pathname: '/login', state: {from: '/tasks/new?from=menu'}}, authenticatedAuth);
    expect(where()).toEqual(['/tasks/new', null]);
    expect(await heading()).toBe('New task');
  });

  it('ignores a return path that is not a string', async () => {
    renderAt({pathname: '/login', state: {from: {pathname: '/tasks/new'}}}, authenticatedAuth);
    expect(await heading()).toBe('Hello Anette!');
  });

  it('drops what the previous user left on screen when another user takes over', async () => {
    const store = setupStore({auth: authenticatedAuth});
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/tasks/new']}>
          <AppRoutes />
        </MemoryRouter>
      </Provider>
    );
    const name = await screen.findByLabelText('Task name');
    fireEvent.change(name, {target: {value: 'Anette’s draft'}});

    act(() => {
      store.dispatch(sessionRefreshed({user: {username: 'Bob'}, csrfToken: 'bob-token'}));
    });

    expect(await screen.findByLabelText('Task name')).toHaveValue('');
  });

  it('sends unknown paths to the task list', async () => {
    renderAt('/nope', authenticatedAuth);
    expect(await heading()).toBe('Hello Anette!');
  });
});
