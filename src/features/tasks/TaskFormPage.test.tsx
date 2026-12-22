import {fireEvent, screen, waitFor} from '@testing-library/react';
import {answers, offline, problem, renderApp} from '../../test/cannedApi';
import {loggedIn, report} from '../../test/tasks';

const mockAnswer = jest.fn();
jest.mock('../../api/baseQuery', () => ({
  createBaseQuery: () => (args: unknown) => mockAnswer(args),
}));

beforeEach(() => mockAnswer.mockReset());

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

  it('keeps the saved title on screen until the server accepts the edit', async () => {
    mockAnswer.mockImplementation(
      answers({
        'GET /tasks/ZEN00001': {data: report},
        'PATCH /tasks/ZEN00001': new Promise(() => undefined),
      })
    );
    renderApp('/tasks/ZEN00001/edit', loggedIn);

    await screen.findByLabelText('Task name');
    type('Task name', 'Send the report');
    fireEvent.click(screen.getByRole('button', {name: 'Save changes'}));
    await waitFor(() =>
      expect(mockAnswer.mock.calls.some(([args]) => args.method === 'PATCH')).toBe(true)
    );

    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Write the report');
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
