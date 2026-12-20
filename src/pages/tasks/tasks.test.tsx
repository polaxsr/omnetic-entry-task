import {fireEvent, screen, waitFor, within} from '@testing-library/react';
import {authenticatedAuth} from '../../test/authStates';
import {sessionExpired} from '../../store/authActions';
import {answers, offline, problem, renderApp} from '../../test/cannedApi';

const mockAnswer = jest.fn();
jest.mock('../../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

const task = (key: string, title: string, completed = false, description = '') => ({
  key,
  title,
  description,
  completed,
  createdAt: '2026-12-15T09:30:00+00:00',
  updatedAt: '2026-12-15T09:30:00+00:00',
});
const report = task('ZEN00001', 'Write the report', false, 'Due on Friday.');
const call = task('ZEN00002', 'Call the bank', true);
const loggedIn = {auth: authenticatedAuth};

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

describe('task detail', () => {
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

describe('task form', () => {
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), {target: {value}});

  it('needs a name before sending anything', () => {
    renderApp('/tasks/new', loggedIn);

    fireEvent.click(screen.getByRole('button', {name: 'Create task'}));

    expect(screen.getByLabelText('Task name')).toHaveAccessibleDescription(
      'The field is mandatory'
    );
    expect(screen.getByLabelText('Task name')).toHaveFocus();
    expect(mockAnswer).not.toHaveBeenCalled();
  });

  it('moves focus to the name again when it is still missing', () => {
    renderApp('/tasks/new', loggedIn);
    const create = screen.getByRole('button', {name: 'Create task'});
    fireEvent.click(create);
    create.focus();

    fireEvent.click(create);

    expect(screen.getByLabelText('Task name')).toHaveFocus();
  });

  it('creates a task and returns to the list', async () => {
    mockAnswer.mockImplementation(
      answers({'POST /tasks': {data: report}, 'GET /tasks': {data: {items: [report]}}})
    );
    renderApp('/tasks/new', loggedIn);

    type('Task name', 'Write the report');
    type('Description (Optional)', 'Due on Friday.');
    fireEvent.click(screen.getByRole('button', {name: 'Create task'}));

    expect(await screen.findByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
    expect(mockAnswer).toHaveBeenCalledWith({
      url: '/tasks',
      method: 'POST',
      body: {title: 'Write the report', description: 'Due on Friday.'},
    });
  });

  it('edits a task, starting from its current values', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks/ZEN00001': {data: report},
        'PATCH /tasks/ZEN00001': {data: {...report, title: 'Send the report'}},
        'GET /tasks': {data: {items: []}},
      })
    );
    renderApp('/tasks/ZEN00001/edit', loggedIn);

    expect(await screen.findByLabelText('Task name')).toHaveValue('Write the report');
    type('Task name', 'Send the report');
    fireEvent.click(screen.getByRole('button', {name: 'Save changes'}));

    await waitFor(() =>
      expect(mockAnswer).toHaveBeenCalledWith({
        url: '/tasks/ZEN00001',
        method: 'PATCH',
        body: {title: 'Send the report', description: 'Due on Friday.'},
      })
    );
  });

  it('shows the server’s rules at the fields', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /tasks': problem(422, 'Unprocessable Content', {
          violations: [{propertyPath: 'description', title: 'Remove control characters.'}],
        }),
      })
    );
    renderApp('/tasks/new', loggedIn);

    type('Task name', 'Report');
    type('Description (Optional)', 'bell');
    fireEvent.click(screen.getByRole('button', {name: 'Create task'}));

    await waitFor(() =>
      expect(screen.getByLabelText('Description (Optional)')).toHaveAccessibleDescription(
        'Remove control characters.'
      )
    );
    expect(screen.getByLabelText('Description (Optional)')).toHaveFocus();
  });

  it('leaves without saving', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks': {data: {items: []}}}));
    renderApp('/tasks/new', loggedIn);

    type('Task name', 'Never mind');
    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}));

    expect(await screen.findByRole('heading', {name: 'Hello Anette!'})).toBeInTheDocument();
    expect(mockAnswer).not.toHaveBeenCalledWith(expect.objectContaining({method: 'POST'}));
  });
});

/** A tiny in-memory API, so the list refetches into its new state after an action. */
function server(initial: ReturnType<typeof task>[]) {
  let items = [...initial];
  return (args: {url: string; method?: string; body?: {completed?: boolean}} | string) => {
    const {url, method = 'GET', body} = typeof args === 'string' ? {url: args} : args;
    const key = url.split('/')[2];
    if (method === 'GET' && url === '/tasks') {
      return {data: {items}};
    }
    if (method === 'PATCH') {
      items = items.map((each) => (each.key === key ? {...each, ...body} : each));
      return {data: items.find((each) => each.key === key)};
    }
    if (method === 'DELETE') {
      items = items.filter((each) => each.key !== key);
      return {data: null};
    }
    const found = items.find((each) => each.key === key);
    return found ? {data: found} : problem(404, 'Not Found');
  };
}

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

describe('task form, more', () => {
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), {target: {value}});

  it('shows a rule about the name at the name', async () => {
    mockAnswer.mockImplementation(
      answers({
        'POST /tasks': problem(422, 'Unprocessable Content', {
          violations: [{propertyPath: 'title', title: 'Use at most 255 characters.'}],
        }),
      })
    );
    renderApp('/tasks/new', loggedIn);

    type('Task name', 'Long');
    fireEvent.click(screen.getByRole('button', {name: 'Create task'}));

    await waitFor(() =>
      expect(screen.getByLabelText('Task name')).toHaveAccessibleDescription(
        'Use at most 255 characters.'
      )
    );
    expect(screen.getByLabelText('Task name')).toHaveFocus();
  });

  it('shows other failures above the form', async () => {
    mockAnswer.mockImplementation(answers({'POST /tasks': offline}));
    renderApp('/tasks/new', loggedIn);

    type('Task name', 'Report');
    fireEvent.click(screen.getByRole('button', {name: 'Create task'}));

    expect(await screen.findByRole('alert')).toHaveTextContent('We can’t reach Zentask right now.');
  });

  it('says when the task to edit does not exist', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00009': problem(404, 'Not Found')}));
    renderApp('/tasks/ZEN00009/edit', loggedIn);

    expect(await screen.findByRole('heading', {name: 'Task not found'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'Back to your tasks'})).toBeInTheDocument();
  });

  it('offers a retry when the task to edit cannot be loaded', async () => {
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00001': offline}));
    renderApp('/tasks/ZEN00001/edit', loggedIn);

    expect(
      await screen.findByRole('heading', {name: 'We couldn’t load this task.'})
    ).toBeInTheDocument();
    mockAnswer.mockImplementation(answers({'GET /tasks/ZEN00001': {data: report}}));
    fireEvent.click(screen.getByRole('button', {name: 'Try again'}));

    expect(await screen.findByLabelText('Task name')).toHaveValue('Write the report');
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
  const checkbox = await screen.findByRole('checkbox', {name: 'Complete Write the report'});

  fireEvent.click(checkbox);
  fireEvent.click(checkbox);

  await waitFor(() =>
    expect(mockAnswer.mock.calls.filter(([args]) => args.method === 'PATCH')).toHaveLength(1)
  );
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(mockAnswer.mock.calls.filter(([args]) => args.method === 'PATCH')).toHaveLength(1);
});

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
