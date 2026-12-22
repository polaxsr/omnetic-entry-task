import type {FetchBaseQueryError} from '@reduxjs/toolkit/query';
import type {Problem, ValidationProblem} from './types';

/** A failed request, in the form the UI shows it. */
export interface ApiError {
  /** The HTTP status, or `null` when no response arrived (offline, timeout, CORS). */
  status: number | null;
  /** The server's message for people (`detail`, else `title`), or `null` to show a generic one. */
  message: string | null;
  /** One message per invalid request field, keyed by `propertyPath` (422 responses). */
  fieldErrors: Record<string, string>;
}

function isProblem(data: unknown): data is Problem {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as Problem).status === 'number' &&
    typeof (data as Problem).title === 'string'
  );
}

/** What `unwrap()` rejects with, and a query's `error`, unless the request code threw. */
function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return typeof error === 'object' && error !== null && 'status' in error;
}

function hasViolations(problem: Problem): problem is ValidationProblem {
  return Array.isArray((problem as ValidationProblem).violations);
}

/**
 * Turns an RTK Query error into an ApiError. The API answers errors with RFC 9457 Problem
 * Details (ADR-0005); anything else (a proxy's HTML page, a network failure) gets no message, so
 * the UI falls back to a generic one.
 */
export function toApiError(error: unknown): ApiError | null {
  if (error === undefined) {
    return null;
  }
  if (!isFetchBaseQueryError(error)) {
    // A SerializedError: the request code threw before or after the HTTP exchange.
    return {status: null, message: null, fieldErrors: {}};
  }
  if (typeof error.status !== 'number') {
    // PARSING_ERROR still had a response; the others never got one.
    const status = error.status === 'PARSING_ERROR' ? error.originalStatus : null;
    return {status, message: null, fieldErrors: {}};
  }
  if (!isProblem(error.data)) {
    return {status: error.status, message: null, fieldErrors: {}};
  }

  const problem = error.data;
  const fieldErrors: Record<string, string> = {};
  let message = problem.detail ?? problem.title;
  if (hasViolations(problem)) {
    for (const violation of problem.violations) {
      if (violation.propertyPath === '') {
        // An error about the whole body, such as an update with no known field.
        message = violation.title;
      } else {
        // Keep the first message per field: fields show one at a time.
        fieldErrors[violation.propertyPath] ??= violation.title;
      }
    }
  }

  return {status: error.status, message, fieldErrors};
}
