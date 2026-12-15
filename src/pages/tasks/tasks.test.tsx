import {fireEvent, screen, waitFor, within} from '@testing-library/react';
import {authenticatedAuth} from '../../test/authStates';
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

  it('opens a task by clicking its row or pressing Enter on it', async () => {
    mockAnswer.mockImplementation(
      answers({'GET /tasks': {data: {items: [report]}}, 'GET /tasks/ZEN00001': {data: report}})
    );
    renderApp('/', loggedIn);

    const row = await screen.findByRole('listitem', {name: 'Write the report, ZEN00001'});
    fireEvent.keyDown(row, {key: 'Enter'});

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
