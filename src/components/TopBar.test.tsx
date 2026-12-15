import {fireEvent, screen} from '@testing-library/react';
import {answers, problem, renderApp} from '../test/cannedApi';
import {authenticatedAuth} from '../test/authStates';
import {initials} from './TopBar';

const mockAnswer = jest.fn();
jest.mock('../api/baseQuery', () => ({createBaseQuery: () => (args: unknown) => mockAnswer(args)}));

describe('initials', () => {
  it.each([
    ['Anette', 'AN'],
    ['anette.black', 'AB'],
    ['bob_smith-jr', 'BS'],
    ['x', 'X'],
  ])('%s → %s', (username, expected) => {
    expect(initials(username)).toBe(expected);
  });
});

describe('TopBar', () => {
  it('logs the user out from the account menu', async () => {
    mockAnswer.mockImplementation(
      answers({'POST /auth/logout': {data: null}, 'GET /tasks': {data: {items: []}}})
    );
    renderApp('/', {auth: authenticatedAuth});

    fireEvent.click(screen.getByRole('button', {name: 'Account menu for Anette'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Log out'}));

    expect(
      await screen.findByRole('heading', {name: 'It’s good to have you back!'})
    ).toBeInTheDocument();
  });

  it('says so when logging out fails', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /auth/logout': problem(500, 'Internal Server Error'),
        'GET /tasks': {data: {items: []}},
      })
    );
    renderApp('/', {auth: authenticatedAuth});

    fireEvent.click(screen.getByRole('button', {name: 'Account menu for Anette'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Log out'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('Logging out failed.');
  });
});
