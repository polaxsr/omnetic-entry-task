import {fireEvent, render, screen} from '@testing-library/react';
import {Provider} from 'react-redux';
import {useGetSessionQuery} from '../api/api';
import '../i18n/i18n';
import {setupStore} from '../store/store';
import type {AuthState} from '../store/authSlice';
import {SessionGate} from './SessionGate';

jest.mock('../api/api', () => ({
  ...jest.requireActual('../api/api'),
  useGetSessionQuery: jest.fn(),
}));

const query = jest.mocked(useGetSessionQuery);
const refetch = jest.fn();

function renderGate(auth: AuthState, state: {isError: boolean; isFetching: boolean}) {
  query.mockReturnValue({...state, refetch} as unknown as ReturnType<typeof useGetSessionQuery>);
  render(
    <Provider store={setupStore({auth})}>
      <SessionGate>
        <p>routes</p>
      </SessionGate>
    </Provider>
  );
}

const unknown: AuthState = {status: 'unknown', user: null, csrfToken: null};

describe('SessionGate', () => {
  it('waits for the session check before showing any route', () => {
    renderGate(unknown, {isError: false, isFetching: true});
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.queryByText('routes')).not.toBeInTheDocument();
  });

  it('offers a retry when the API cannot be reached', () => {
    renderGate(unknown, {isError: true, isFetching: false});
    expect(screen.getByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');

    fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

    expect(refetch).toHaveBeenCalled();
  });

  it('shows the routes once the session is known', () => {
    renderGate(
      {status: 'anonymous', user: null, csrfToken: null},
      {isError: false, isFetching: false}
    );
    expect(screen.getByText('routes')).toBeInTheDocument();
  });
});
