import {toApiError} from './apiError';

describe('toApiError', () => {
  it('returns null when there is no error', () => {
    expect(toApiError(undefined)).toBeNull();
  });

  it('takes the message from a Problem Details body, detail before title', () => {
    const data = {type: 'about:blank', title: 'Not Found', status: 404, detail: 'Task not found.'};

    expect(toApiError({status: 404, data})).toEqual({
      status: 404,
      message: 'Task not found.',
      fieldErrors: {},
    });
    expect(toApiError({status: 404, data: {...data, detail: undefined}})?.message).toBe(
      'Not Found'
    );
  });

  it('maps violations to fields, keeping the first message per field', () => {
    const data = {
      type: 'about:blank',
      title: 'Unprocessable Content',
      status: 422,
      detail: 'The request is invalid.',
      violations: [
        {propertyPath: 'title', title: 'This value should not be blank.'},
        {propertyPath: 'title', title: 'This value is too long.'},
        {propertyPath: 'description', title: 'Remove control characters.'},
      ],
    };

    expect(toApiError({status: 422, data})).toEqual({
      status: 422,
      message: 'The request is invalid.',
      fieldErrors: {
        title: 'This value should not be blank.',
        description: 'Remove control characters.',
      },
    });
  });

  it('shows a violation about the whole body as the message', () => {
    const data = {
      type: 'about:blank',
      title: 'Unprocessable Content',
      status: 422,
      violations: [
        {propertyPath: '', title: 'Send at least one of title, description, completed.'},
      ],
    };

    expect(toApiError({status: 422, data})).toEqual({
      status: 422,
      message: 'Send at least one of title, description, completed.',
      fieldErrors: {},
    });
  });

  it('gives no message for a body that is not Problem Details', () => {
    expect(toApiError({status: 502, data: '<html>Bad Gateway</html>'})).toEqual({
      status: 502,
      message: null,
      fieldErrors: {},
    });
    expect(
      toApiError({
        status: 'PARSING_ERROR',
        originalStatus: 502,
        data: '<html>',
        error: 'SyntaxError',
      })
    ).toEqual({status: 502, message: null, fieldErrors: {}});
  });

  it('has no status when no response arrived', () => {
    expect(
      toApiError({status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch'})?.status
    ).toBeNull();
    expect(toApiError({status: 'TIMEOUT_ERROR', error: 'AbortError'})?.status).toBeNull();
    expect(toApiError({name: 'TypeError', message: 'boom'})).toEqual({
      status: null,
      message: null,
      fieldErrors: {},
    });
  });
});
