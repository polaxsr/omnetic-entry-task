import {fireEvent, screen} from '@testing-library/react';
import {sessionExpired} from '../../store/authActions';
import {answers, problem, renderApp} from '../../test/cannedApi';
import {loggedIn} from '../../test/tasks';

const mockAnswer = jest.fn();
jest.mock('../../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

beforeEach(() => mockAnswer.mockReset());

describe('session that ends under the user', () => {
  it('says so on the login page, and returns to the form after logging in again', async () => {
    const canned = answers({
      'POST /auth/login': {data: {user: {username: 'Anette'}}},
    });
    mockAnswer.mockImplementation((args) => {
      if (typeof args === 'object' && args.url === '/tasks') {
        store.dispatch(sessionExpired()); // what the real base query does on a 401 (baseQuery.test.ts)
        return problem(401, 'Unauthorized');
      }
      return canned(args);
    });
    const store = renderApp('/tasks/new', loggedIn);

    fireEvent.change(screen.getByLabelText('Task name'), {target: {value: 'After expiry'}});
    fireEvent.click(screen.getByRole('button', {name: 'Create task'}));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your session has ended. Log in again to continue.'
    );
    fireEvent.change(screen.getByLabelText('Username'), {target: {value: 'Anette'}});
    fireEvent.change(screen.getByLabelText('Password'), {target: {value: 'secret'}});
    fireEvent.click(screen.getByRole('button', {name: 'Log in'}));

    expect(await screen.findByRole('heading', {name: 'New task'})).toBeInTheDocument();
  });

  it('does not say it ended when the user logged out', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks': {data: {items: []}}, 'POST /auth/logout': {data: null}})
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Account menu for Anette'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Log out'}));

    expect(
      await screen.findByRole('heading', {name: 'It’s good to have you back!'})
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Your session has ended. Log in again to continue.')
    ).not.toBeInTheDocument();
  });
});
