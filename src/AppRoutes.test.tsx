import {render, screen} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import {Provider} from 'react-redux';
import {MemoryRouter, useLocation} from 'react-router';
import {AppRoutes} from './AppRoutes';
import './i18n/i18n';
import {setupStore} from './store/store';
import type {AuthState} from './store/authSlice';
import {anonymousAuth, authenticatedAuth, unknownAuth} from './test/authStates';

type Entry = string | {pathname: string; search?: string; state: unknown};

/** Shows where the router ended up and with which state, next to the page itself. */
function Where() {
  const location = useLocation();
  return <output data-testid="where">{JSON.stringify([location.pathname, location.state])}</output>;
}

function renderAt(path: Entry, auth: AuthState) {
  render(
    <Provider store={setupStore({auth})}>
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
          <Where />
        </MemoryRouter>
      </HelmetProvider>
    </Provider>
  );
}

const heading = () => screen.getByRole('heading', {level: 1}).textContent;
const where = () => JSON.parse(screen.getByTestId('where').textContent ?? '[]');

describe('routes', () => {
  it.each([
    ['/', 'Tasks'],
    ['/tasks/new', 'New task'],
    ['/tasks/ZEN00001', 'Task'],
    ['/tasks/ZEN00001/edit', 'Edit task'],
  ])('shows a logged-in user %s', (path, title) => {
    renderAt(path, authenticatedAuth);
    expect(heading()).toBe(title);
  });

  it('sends a visitor without a session to the login page, remembering the page', () => {
    renderAt('/tasks/new?from=menu', anonymousAuth);
    expect(heading()).toBe('It’s good to have you back!');
    expect(where()).toEqual(['/login', {from: '/tasks/new?from=menu'}]);
  });

  it('also while the session is still unknown', () => {
    renderAt('/tasks/new', unknownAuth);
    expect(heading()).toBe('It’s good to have you back!');
  });

  it('forgets the page after Log out, so the next user starts on their task list', () => {
    renderAt('/tasks/ZEN00007/edit', {...anonymousAuth, loggedOut: true});
    expect(where()).toEqual(['/login', null]);
  });

  it('lets a visitor without a session register', () => {
    renderAt('/register', anonymousAuth);
    expect(heading()).toBe('Create your account!');
  });

  it('takes a logged-in user away from the login page', () => {
    renderAt('/login', authenticatedAuth);
    expect(heading()).toBe('Tasks');
  });

  it('returns to the page asked for before logging in', () => {
    renderAt({pathname: '/login', state: {from: '/tasks/new?from=menu'}}, authenticatedAuth);
    expect(where()).toEqual(['/tasks/new', null]);
    expect(heading()).toBe('New task');
  });

  it('ignores a return path that is not a string', () => {
    renderAt({pathname: '/login', state: {from: {pathname: '/tasks/new'}}}, authenticatedAuth);
    expect(heading()).toBe('Tasks');
  });

  it('sends unknown paths to the task list', () => {
    renderAt('/nope', authenticatedAuth);
    expect(heading()).toBe('Tasks');
  });
});
