// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// React Router uses TextEncoder, which jsdom does not provide.
import {TextDecoder, TextEncoder} from 'node:util';

Object.assign(globalThis, {TextEncoder, TextDecoder});

// Tests that call the API run in the `node` environment with src/test/fetchMock.ts. In jsdom,
// any request is a mistake in the test: fail it loudly instead of reaching the network.
if (typeof window !== 'undefined' && typeof globalThis.fetch === 'undefined') {
  globalThis.fetch = () =>
    Promise.reject(new Error('No network in jsdom tests: use the node environment and mockFetch.'));
}
