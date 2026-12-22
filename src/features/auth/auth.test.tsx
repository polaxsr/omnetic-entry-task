import {fireEvent, screen, waitFor} from '@testing-library/react';
import {anonymousAuth, session} from '../../test/authStates';
import {answers, offline, problem, renderApp} from '../../test/cannedApi';
import {missingFields} from './CredentialsForm';

const mockAnswer = jest.fn();
jest.mock('../../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), {target: {value}});
const submit = (name: string) => fireEvent.click(screen.getByRole('button', {name}));

beforeEach(() => mockAnswer.mockReset());

describe('missingFields', () => {
  it('needs a username that is not blank and any password', () => {
    expect(missingFields({username: '  ', password: ''})).toEqual(['username', 'password']);
    expect(missingFields({username: 'Anette', password: ' '})).toEqual([]);
  });
});

describe('login page', () => {
  it('asks for both fields before sending anything', () => {
    renderApp('/login', {auth: anonymousAuth});

    submit('Log in');

    expect(screen.getByLabelText('Username')).toHaveAccessibleDescription('The field is mandatory');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('The field is mandatory');
    expect(mockAnswer).not.toHaveBeenCalled();
  });

  it('moves focus to the first empty field, so its message is read out', () => {
    renderApp('/login', {auth: anonymousAuth});
    type('Username', 'Anette');

    submit('Log in');

    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('moves focus to the field again when the same error comes back', () => {
    renderApp('/login', {auth: anonymousAuth});
    type('Username', 'Anette');
    submit('Log in');
    screen.getByRole('button', {name: 'Log in'}).focus();

    submit('Log in');

    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('logs in and opens the page asked for', async () => {
    mockAnswer.mockImplementation(
      answers({'POST /auth/login': {data: session}, 'GET /tasks': {data: {items: []}}})
    );
    renderApp('/login', {auth: anonymousAuth});

    type('Username', '  Anette ');
    type('Password', 'correct horse battery');
    submit('Log in');

    expect(await screen.findByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
    expect(mockAnswer).toHaveBeenCalledWith({
      url: '/auth/login',
      method: 'POST',
      body: {username: 'Anette', password: 'correct horse battery'},
    });
  });

  it('shows the server’s message for wrong credentials and keeps the input', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /auth/login': problem(401, 'Unauthorized', {detail: 'Invalid username or password.'}),
      })
    );
    renderApp('/login', {auth: anonymousAuth});

    type('Username', 'Anette');
    type('Password', 'wrong');
    submit('Log in');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password.');
    expect(screen.getByLabelText('Username')).toHaveValue('Anette');
  });

  it('shows the wait after too many attempts', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /auth/login': problem(429, 'Too Many Requests', {
          detail: 'Too many attempts. Try again in 5 minutes.',
        }),
      })
    );
    renderApp('/login', {auth: anonymousAuth});

    type('Username', 'Anette');
    type('Password', 'wrong');
    submit('Log in');

    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 5 minutes.');
  });

  it('says when the server cannot be reached', async () => {
    mockAnswer.mockImplementation(answers({'POST /auth/login': offline}));
    renderApp('/login', {auth: anonymousAuth});

    type('Username', 'Anette');
    type('Password', 'secret');
    submit('Log in');

    expect(await screen.findByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');
  });

  it('sends one request however often the user submits, and keeps focus on the button', async () => {
    mockAnswer.mockImplementation(answers({'POST /auth/login': new Promise(() => undefined)}));
    renderApp('/login', {auth: anonymousAuth});
    type('Username', 'Anette');
    type('Password', 'secret');
    const button = screen.getByRole('button', {name: 'Log in'});
    button.focus();

    submit('Log in');
    await waitFor(() => expect(button).toHaveAttribute('aria-disabled', 'true'));
    submit('Log in');
    fireEvent.submit(button.closest('form') as HTMLFormElement); // Enter in a field

    expect(mockAnswer).toHaveBeenCalledTimes(1);
    expect(button).toHaveFocus();
  });

  it('links to the register page', () => {
    renderApp('/login', {auth: anonymousAuth});

    fireEvent.click(screen.getByRole('link', {name: 'Register'}));

    expect(screen.getByRole('heading', {name: 'Create your account!'})).toBeInTheDocument();
  });
});

describe('register page', () => {
  it('registers and logs the user in', async () => {
    mockAnswer.mockImplementation(
      answers({'POST /auth/register': {data: session}, 'GET /tasks': {data: {items: []}}})
    );
    renderApp('/register', {auth: anonymousAuth});

    type('Username', 'Anette');
    type('Password', 'correct horse battery');
    submit('Register');

    expect(await screen.findByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
  });

  it('shows the server’s rules at the fields', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /auth/register': problem(422, 'Unprocessable Content', {
          violations: [
            {propertyPath: 'username', title: 'Use letters, digits, “_”, “.” and “-” only.'},
            {
              propertyPath: 'password',
              title: 'This value is too short. It should have 8 characters or more.',
            },
          ],
        }),
      })
    );
    renderApp('/register', {auth: anonymousAuth});

    type('Username', 'Ane tte');
    type('Password', 'short');
    submit('Register');

    await waitFor(() =>
      expect(screen.getByLabelText('Username')).toHaveAccessibleDescription(
        'Use letters, digits, “_”, “.” and “-” only.'
      )
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'This value is too short. It should have 8 characters or more.'
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says at the username when it is taken', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /auth/register': problem(409, 'Conflict', {
          detail: 'This username is already taken.',
        }),
      })
    );
    renderApp('/register', {auth: anonymousAuth});

    type('Username', 'Anette');
    type('Password', 'correct horse battery');
    submit('Register');

    await waitFor(() =>
      expect(screen.getByLabelText('Username')).toHaveAccessibleDescription(
        'This username is already taken.'
      )
    );
    expect(screen.getByLabelText('Username')).toHaveFocus();
  });
});
