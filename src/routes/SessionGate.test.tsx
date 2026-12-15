import {fireEvent, render, screen} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router';
import App from '../App';
import '../i18n/i18n';
import {setupStore} from '../store/store';
import {session} from '../test/authStates';

// jsdom has no fetch: the real RTK Query hooks run against canned base query answers.
const mockAnswer = jest.fn();
jest.mock('../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

const unauthorized = {
  error: {status: 401, data: {type: 'about:blank', title: 'Unauthorized', status: 401}},
};
const offline = {error: {status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch'}};

function renderApp(path: string) {
  render(
    <Provider store={setupStore()}>
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </HelmetProvider>
    </Provider>
  );
}

const heading = async () => (await screen.findByRole('heading', {level: 1})).textContent;

describe('opening the app', () => {
  it('waits for the session check before showing any route', () => {
    mockAnswer.mockReturnValue(new Promise(() => undefined));
    renderApp('/tasks/new');

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('shows the login page when there is no session', async () => {
    mockAnswer.mockResolvedValue(unauthorized);
    renderApp('/tasks/new');

    expect(await heading()).toBe('It’s good to have you back!');
    expect(mockAnswer).toHaveBeenCalledWith('/auth/me');
  });

  it('opens the page asked for when the session exists', async () => {
    mockAnswer.mockResolvedValue({data: session});
    renderApp('/tasks/new');

    expect(await heading()).toBe('New task');
  });

  it('offers a retry when the API cannot be reached', async () => {
    mockAnswer.mockResolvedValue(offline);
    renderApp('/tasks/new');

    expect(await screen.findByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');

    mockAnswer.mockResolvedValue({data: session});
    fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

    expect(await heading()).toBe('New task');
  });
});
