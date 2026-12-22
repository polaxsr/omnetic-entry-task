import {act, fireEvent, screen, waitFor, within} from '@testing-library/react';
import {answers, offline, problem, renderApp} from '../../test/cannedApi';
import {call, loggedIn, report, server, task} from '../../test/tasks';

const mockAnswer = jest.fn();
jest.mock('../../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

beforeEach(() => mockAnswer.mockReset());

describe('task list', () => {
  it('greets the user and splits tasks into To-do and Completed', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: [report, call]}}}));
    renderApp('/', loggedIn);

    expect(await screen.findByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
    const todo = await screen.findByRole('region', {name: 'To-do'});
    expect(within(todo).getByText('Write the report')).toBeInTheDocument();
    expect(within(todo).getByText('Due on Friday.')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', {name: 'Completed'})).getByText('Call the bank')
    ).toBeInTheDocument();
  });

  it('cheers when nothing is left to do', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: [call]}}}));
    renderApp('/', loggedIn);

    expect(await screen.findByText('You are amazing!')).toBeInTheDocument();
    expect(screen.queryByRole('region', {name: 'To-do'})).not.toBeInTheDocument();
  });

  it('shows placeholder rows while the tasks load, and says so to screen readers', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': new Promise(() => undefined)}));
    renderApp('/', loggedIn);

    expect(await screen.findByRole('status')).toHaveTextContent('Loading tasks…');
    expect(document.querySelectorAll('[data-skeleton-row]').length).toBeGreaterThan(0);
  });

  it('invites a new user to add a first task', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: []}}}));
    renderApp('/', loggedIn);

    expect(await screen.findByText('No tasks yet')).toBeInTheDocument();
    expect(screen.getByText('Add your first task to get started.')).toBeInTheDocument();
    expect(screen.queryByText('You are amazing!')).not.toBeInTheDocument();
  });

  it('offers a retry when the tasks cannot be loaded', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': offline}));
    renderApp('/', loggedIn);

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t load your tasks.');
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: [report]}}}));
    fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

    expect(await screen.findByText('Write the report')).toBeInTheDocument();
  });

  it('completes a task with its checkbox', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report]}},
        'PATCH /tasks/ZEN00001': {data: {...report, completed: true}},
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));

    await waitFor(() =>
      expect(mockAnswer).toHaveBeenCalledWith({
        url: '/tasks/ZEN00001',
        method: 'PATCH',
        body: {completed: true},
      })
    );
    expect(screen.getByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument(); // stayed on the list
  });

  it('completes and deletes from the quick actions without opening the task', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report]}},
        'PATCH /tasks/ZEN00001': {data: {...report, completed: true}},
        'DELETE /tasks/ZEN00001': {data: null},
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Complete'}));
    await waitFor(() =>
      expect(mockAnswer).toHaveBeenCalledWith({
        url: '/tasks/ZEN00001',
        method: 'PATCH',
        body: {completed: true},
      })
    );
    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    await waitFor(() =>
      expect(mockAnswer).toHaveBeenCalledWith({url: '/tasks/ZEN00001', method: 'DELETE'})
    );
    expect(mockAnswer).toHaveBeenCalledWith({
      url: '/tasks/ZEN00001',
      method: 'PATCH',
      body: {completed: true},
    });
    expect(screen.getByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
  });

  it('says when an action fails', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks': {data: {items: [report]}}, 'DELETE /tasks/ZEN00001': offline})
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');
  });

  it('opens a task from the link on its title, which covers the row', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks': {data: {items: [report]}}, 'GET /tasks/ZEN00001': {data: report}})
    );
    renderApp('/', loggedIn);

    const link = await screen.findByRole('link', {name: 'Write the report'});
    expect(link).toHaveAttribute('href', '/tasks/ZEN00001');
    fireEvent.click(link);

    expect(await screen.findByRole('heading', {name: 'Write the report'})).toBeInTheDocument();
  });

  it('does not open the task on Enter in its checkbox', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: [report]}}}));
    renderApp('/', loggedIn);

    fireEvent.keyDown(await screen.findByRole('checkbox', {name: 'Complete Write the report'}), {
      key: 'Enter',
    });

    expect(screen.getByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
  });

  it('marks a completed task as incomplete again', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [call]}},
        'PATCH /tasks/ZEN00002': {data: {...call, completed: false}},
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(
      await screen.findByRole('checkbox', {name: 'Mark Call the bank as incomplete'})
    );

    await waitFor(() =>
      expect(mockAnswer).toHaveBeenCalledWith({
        url: '/tasks/ZEN00002',
        method: 'PATCH',
        body: {completed: false},
      })
    );
  });

  it('opens the form for a new task', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: []}}}));
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Add task'}));

    expect(screen.getByRole('heading', {name: 'New task'})).toBeInTheDocument();
  });
});

describe('focus after list actions', () => {
  it('follows a completed task into its new section', async () => {
    mockAnswer.mockImplementation(server([report, call]));
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));

    await waitFor(() =>
      expect(
        screen.getByRole('checkbox', {name: 'Mark Write the report as incomplete'})
      ).toHaveFocus()
    );
    expect(
      within(screen.getByRole('region', {name: 'Completed'})).getByText('Write the report')
    ).toBeInTheDocument();
  });

  it('moves to the next task after a delete, or to Add task when none is left', async () => {
    mockAnswer.mockImplementation(server([report, call]));
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await waitFor(() => expect(screen.getByRole('link', {name: 'Call the bank'})).toHaveFocus());

    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00002'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await waitFor(() => expect(screen.getByRole('button', {name: 'Add task'})).toHaveFocus());
  });

  it('moves focus with the task before the server answers', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report, call]}},
        'PATCH /tasks/ZEN00001': new Promise(() => undefined),
        'DELETE /tasks/ZEN00002': new Promise(() => undefined),
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));
    await waitFor(() =>
      expect(
        screen.getByRole('checkbox', {name: 'Mark Write the report as incomplete'})
      ).toHaveFocus()
    );

    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00002'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await waitFor(() => expect(screen.getByRole('link', {name: 'Write the report'})).toHaveFocus());
  });

  it('keeps focus on a task that moves back after a failure', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report, call]}},
        'PATCH /tasks/ZEN00001': problem(500, 'Internal Server Error'),
        'DELETE /tasks/ZEN00002': problem(500, 'Internal Server Error'),
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));
    await screen.findByRole('alert');
    await waitFor(() =>
      expect(screen.getByRole('checkbox', {name: 'Complete Write the report'})).toHaveFocus()
    );

    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00002'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await waitFor(() =>
      expect(screen.getByRole('checkbox', {name: 'Mark Call the bank as incomplete'})).toHaveFocus()
    );
  });
});

it('sends one update when a checkbox is clicked twice while the first is running', async () => {
  mockAnswer.mockImplementation(
    answers({
      'GET /tasks': {data: {items: [report]}},
      'PATCH /tasks/ZEN00001': new Promise(() => undefined),
    })
  );
  renderApp('/', loggedIn);
  fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));
  // The row has moved to Completed at once, so the second click finds it there.
  const moved = await screen.findByRole('checkbox', {name: 'Mark Write the report as incomplete'});
  fireEvent.click(moved);
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

  expect(mockAnswer.mock.calls.filter(([args]) => args.method === 'PATCH')).toHaveLength(1);
  expect(screen.getByRole('checkbox', {name: 'Mark Write the report as incomplete'})).toHaveFocus();
});

describe('instant actions', () => {
  const never = new Promise(() => undefined);
  const listRequests = () => mockAnswer.mock.calls.filter(([args]) => args === '/tasks');
  const region = (name: string) => screen.queryByRole('region', {name});

  it('moves a completed task before the server answers', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks': {data: {items: [report]}}, 'PATCH /tasks/ZEN00001': never})
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));

    expect(
      await within(await screen.findByRole('region', {name: 'Completed'})).findByText(
        'Write the report'
      )
    ).toBeInTheDocument();
    expect(region('To-do')).not.toBeInTheDocument();
  });

  it('removes a deleted task before the server answers', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks': {data: {items: [report, call]}}, 'DELETE /tasks/ZEN00001': never})
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    await waitFor(() => expect(screen.queryByText('Write the report')).not.toBeInTheDocument());
  });

  it('puts a task back and says so when completing fails', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report]}},
        'PATCH /tasks/ZEN00001': problem(500, 'Internal Server Error'),
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal Server Error');
    expect(
      within(region('To-do') as HTMLElement).getByText('Write the report')
    ).toBeInTheDocument();
    expect(region('Completed')).not.toBeInTheDocument();
  });

  it('puts a task back and says so when deleting fails', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report]}},
        'DELETE /tasks/ZEN00001': problem(500, 'Internal Server Error'),
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal Server Error');
    expect(screen.getByText('Write the report')).toBeInTheDocument();
  });

  it('undoes only the failed action, not another one that succeeded meanwhile', async () => {
    const venue = task('ZEN00003', 'Book the venue');
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report, call, venue]}},
        'PATCH /tasks/ZEN00001': new Promise((resolve) => setTimeout(() => resolve(offline), 30)),
        'PATCH /tasks/ZEN00003': {data: {...venue, completed: true}},
        'DELETE /tasks/ZEN00002': {data: null},
      })
    );
    const store = renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));
    fireEvent.click(screen.getByRole('checkbox', {name: 'Complete Book the venue'}));
    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00002'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await screen.findByRole('alert');

    const listed = store.getState().api.queries['listTasks(undefined)']?.data as {
      key: string;
      completed: boolean;
    }[];
    expect(listed.map(({key, completed}) => [key, completed])).toEqual([
      ['ZEN00001', false],
      ['ZEN00003', true],
    ]);
    await waitFor(() =>
      expect(screen.getByRole('checkbox', {name: 'Complete Write the report'})).toHaveFocus()
    );
  });

  it('undoes the right task when a row before it was deleted meanwhile', async () => {
    const venue = task('ZEN00003', 'Book the venue');
    const refused = () => new Promise((resolve) => setTimeout(() => resolve(offline), 30));
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report, venue, call]}},
        'DELETE /tasks/ZEN00001': {data: null},
        'PATCH /tasks/ZEN00003': refused,
      })
    );
    const store = renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Book the venue'}));
    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await screen.findByRole('alert');

    const listed = store.getState().api.queries['listTasks(undefined)']?.data as {
      key: string;
      completed: boolean;
    }[];
    expect(listed.map(({key, completed}) => [key, completed])).toEqual([
      ['ZEN00003', false],
      ['ZEN00002', true],
    ]);
    await waitFor(() =>
      expect(screen.getByRole('checkbox', {name: 'Complete Book the venue'})).toHaveFocus()
    );
  });

  it('brings back only the task whose delete failed', async () => {
    const venue = task('ZEN00003', 'Book the venue');
    let deleted = false;
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': () => ({data: {items: deleted ? [venue, call] : [report, venue, call]}}),
        'DELETE /tasks/ZEN00001': () => {
          deleted = true;
          return {data: null};
        },
        'DELETE /tasks/ZEN00003': () =>
          new Promise((resolve) =>
            setTimeout(() => resolve(problem(500, 'Internal Server Error')), 30)
          ),
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00003'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await screen.findByRole('alert');

    await waitFor(() =>
      expect(
        [...document.querySelectorAll('[data-task-key]')].map((row) =>
          row.getAttribute('data-task-key')
        )
      ).toEqual(['ZEN00003', 'ZEN00002'])
    );
  });

  it('brings a task back in place when deleting it fails offline', async () => {
    const venue = task('ZEN00003', 'Book the venue');
    let loaded = false;
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': () => {
          const answer = loaded ? offline : {data: {items: [report, venue, call]}};
          loaded = true;
          return answer;
        },
        'DELETE /tasks/ZEN00001': offline,
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');
    await waitFor(() =>
      expect(screen.getByRole('checkbox', {name: 'Complete Write the report'})).toHaveFocus()
    );
    expect(
      [...document.querySelectorAll('[data-task-key]')].map((row) =>
        row.getAttribute('data-task-key')
      )
    ).toEqual(['ZEN00001', 'ZEN00003', 'ZEN00002']);
  });

  it('reloads the list when the server refuses a delete, so a task gone elsewhere goes', async () => {
    let refused = false;
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': () => ({data: {items: refused ? [report] : [report, call]}}),
        'DELETE /tasks/ZEN00002': () => {
          refused = true;
          return problem(404, 'Not Found', {detail: 'Task not found.'});
        },
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00002'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('Task not found.');
    await waitFor(() => expect(screen.queryByText('Call the bank')).not.toBeInTheDocument());
  });

  it('reloads the list when the server refuses to complete a task gone elsewhere', async () => {
    let refused = false;
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': () => ({data: {items: refused ? [call] : [report, call]}}),
        'PATCH /tasks/ZEN00001': () => {
          refused = true;
          return problem(404, 'Not Found', {detail: 'Task not found.'});
        },
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('Task not found.');
    await waitFor(() => expect(screen.queryByText('Write the report')).not.toBeInTheDocument());
  });

  it('keeps the order when two neighbours fail to delete, the first one first', async () => {
    const venue = task('ZEN00003', 'Book the venue');
    const later = (ms: number) => () =>
      new Promise((resolve) => setTimeout(() => resolve(offline), ms));
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report, venue, task('ZEN00004', 'Pay the rent')]}},
        'DELETE /tasks/ZEN00001': later(10),
        'DELETE /tasks/ZEN00003': later(40),
      })
    );
    renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00003'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    await waitFor(() =>
      expect(
        [...document.querySelectorAll('[data-task-key]')].map((row) =>
          row.getAttribute('data-task-key')
        )
      ).toEqual(['ZEN00001', 'ZEN00003', 'ZEN00004'])
    );
  });

  it('keeps the server’s answer without loading the list again', async () => {
    const saved = {...report, completed: true, updatedAt: '2026-12-16T10:00:00+00:00'};
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks': {data: {items: [report]}},
        'PATCH /tasks/ZEN00001': {data: saved},
        'DELETE /tasks/ZEN00001': {data: null},
      })
    );
    const store = renderApp('/', loggedIn);

    fireEvent.click(await screen.findByRole('checkbox', {name: 'Complete Write the report'}));
    await waitFor(() =>
      expect(store.getState().api.queries['listTasks(undefined)']?.data).toEqual([saved])
    );
    fireEvent.click(screen.getByRole('button', {name: 'Actions for ZEN00001'}));
    fireEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));
    await waitFor(() =>
      expect(mockAnswer).toHaveBeenCalledWith({url: '/tasks/ZEN00001', method: 'DELETE'})
    );
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(listRequests()).toHaveLength(1);
  });
});
