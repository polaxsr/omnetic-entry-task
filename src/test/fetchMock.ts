/**
 * Fetch for tests in the `node` Jest environment, which has fetch, Request and Response (jsdom
 * does not). The app calls the API with relative URLs (`/api/...`), which Node's Request
 * rejects, so they are resolved against http://localhost first.
 */
const NodeRequest = globalThis.Request;

globalThis.Request = class extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(typeof input === 'string' ? new URL(input, 'http://localhost') : input, init);
  }
};

export type Handler = (request: Request) => Response | Promise<Response>;

/** Replaces fetch with `handler` and returns the requests it received. */
export function mockFetch(handler: Handler): Request[] {
  const requests: Request[] = [];
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    requests.push(request);
    return handler(request);
  }) as typeof fetch;
  return requests;
}

export function json(status: number, body: unknown, contentType = 'application/json'): Response {
  return new Response(JSON.stringify(body), {status, headers: {'Content-Type': contentType}});
}

export function problem(status: number, title: string, extra: object = {}): Response {
  return json(status, {type: 'about:blank', title, status, ...extra}, 'application/problem+json');
}
