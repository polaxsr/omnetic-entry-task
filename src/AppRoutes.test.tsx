import {render, screen} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router';
import {AppRoutes} from './AppRoutes';
import './i18n/i18n';
import {setupStore} from './store/store';
import type {AuthState} from './store/authSlice';

const anonymous: AuthState = {status: 'anonymous', user: null, csrfToken: null};
const authenticated: AuthState = {
  status: 'authenticated',
  user: {username: 'Anette'},
  csrfToken: 't',
};

function renderAt(path: string | {pathname: string; state: unknown}, auth: AuthState) {
  render(
    <Provider store={setupStore({auth})}>
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </HelmetProvider>
    </Provider>
  );
}

const heading = () => screen.getByRole('heading', {level: 1}).textContent;

describe('routes', () => {
  it('sends a visitor without a session to the login page', () => {
    renderAt('/tasks/ZEN00001', anonymous);
    expect(heading()).toBe('Log in');
  });

  it('lets a visitor without a session register', () => {
    renderAt('/register', anonymous);
    expect(heading()).toBe('Register');
  });

  it('shows a logged-in user their tasks', () => {
    renderAt('/', authenticated);
    expect(heading()).toBe('Tasks');
    renderAt('/tasks/ZEN00001/edit', authenticated);
  });

  it('takes a logged-in user away from the login page', () => {
    renderAt('/login', authenticated);
    expect(heading()).toBe('Tasks');
  });

  it('returns to the page asked for before logging in', () => {
    renderAt({pathname: '/login', state: {from: '/tasks/new'}}, authenticated);
    expect(heading()).toBe('New task');
  });

  it('sends unknown paths to the task list', () => {
    renderAt('/nope', authenticated);
    expect(heading()).toBe('Tasks');
  });
});
