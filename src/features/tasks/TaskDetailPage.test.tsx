import {fireEvent, screen, waitFor} from '@testing-library/react';
import {answers, offline, problem, renderApp} from '../../test/cannedApi';
import {call, loggedIn, report, server} from '../../test/tasks';

const mockAnswer = jest.fn();
jest.mock('../../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

beforeEach(() => mockAnswer.mockReset());

describe('task detail', () => {
  it('shows a placeholder while the task loads', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00001': new Promise(() => undefined)}));
    renderApp('/tasks/ZEN00001', loggedIn);

    expect(await screen.findByRole('status')).toHaveTextContent('Loading tasks…');
    expect(document.querySelectorAll('[data-skeleton-row]').length).toBeGreaterThan(0);
  });

  it('shows the task in full and its actions', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00001': {data: report}}));
    renderApp('/tasks/ZEN00001', loggedIn);

    expect(await screen.findByRole('heading', {name: 'Write the report'})).toBeInTheDocument();
    expect(screen.getByText('Due on Friday.')).toBeInTheDocument();
    expect(screen.getByText('ZEN00001')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', {name: 'Mark as completed'})).not.toBeChecked();
    expect(document.title).toBe('Write the report - Zentask');
  });

  it('says when a task has no description', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00002': {data: call}}));
    renderApp('/tasks/ZEN00002', loggedIn);

    expect(await screen.findByText('No description.')).toBeInTheDocument();
  });

  it('deletes the task and returns to the list', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks/ZEN00001': {data: report},
        'DELETE /tasks/ZEN00001': {data: null},
        'GET /tasks': {data: {items: []}},
      })
    );
    renderApp('/tasks/ZEN00001', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Delete'}));

    expect(await screen.findByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
  });

  it('treats another user’s key like a missing one', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks/ZEN00009': problem(404, 'Not Found', {detail: 'Task not found.'})})
    );
    renderApp('/tasks/ZEN00009', loggedIn);

    expect(await screen.findByRole('heading', {name: 'Task not found'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'Back to your tasks'})).toHaveAttribute('href', '/');
  });
});

describe('task detail, more', () => {
  it('offers a retry when the task cannot be loaded', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00001': offline}));
    renderApp('/tasks/ZEN00001', loggedIn);

    expect(
      await screen.findByRole('heading', {name: 'We couldn’t load this task.'})
    ).toBeInTheDocument();
    expect(document.title).toBe('We couldn’t load this task. - Zentask');
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00001': {data: report}}));
    fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

    expect(await screen.findByRole('heading', {name: 'Write the report'})).toBeInTheDocument();
  });

  it('toggles completed', async () => {
    mockAnswer.mockImplementation(server([report]));
    renderApp('/tasks/ZEN00001', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Mark as completed'}));

    expect(await screen.findByRole('checkbox', {name: 'Mark as incomplete'})).toBeChecked();
  });

  it('stays on the task and says so when deleting fails', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks/ZEN00001': {data: report}, 'DELETE /tasks/ZEN00001': offline})
    );
    renderApp('/tasks/ZEN00001', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Delete'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');
    expect(screen.getByRole('heading', {name: 'Write the report'})).toBeInTheDocument();
  });

  it('sends one delete however often it is clicked', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks/ZEN00001': {data: report},
        'DELETE /tasks/ZEN00001': new Promise(() => undefined),
      })
    );
    renderApp('/tasks/ZEN00001', loggedIn);
    const button = await screen.findByRole('button', {name: 'Delete'});

    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
    expect(mockAnswer.mock.calls.filter(([args]) => args.method === 'DELETE')).toHaveLength(1);
  });

  it('forgets a deleted task, so going back to it does not show it', async () => {
    mockAnswer.mockImplementation(server([report]));
    const store = renderApp('/tasks/ZEN00001', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Delete'}));
    await screen.findByRole('heading', {name: 'Hello Anette!'});

    await waitFor(() =>
      expect(
        Object.keys(store.getState().api.queries).filter((id) => id.startsWith('getTask'))
      ).toEqual([])
    );
    expect(mockAnswer.mock.calls.filter(([args]) => args === '/tasks/ZEN00001')).toHaveLength(1); // no 404 refetch
  });
});
