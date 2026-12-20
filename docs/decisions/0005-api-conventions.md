# 0005. API conventions: contract first, errors, auth and CSRF

- **Status**: Accepted
- **Date**: 2026-12-15, CSRF by origin since 2026-12-20

## Context

The brief requires an OpenAPI schema as a deliverable, cookie-based auth with no tokens in
`localStorage`, and lists CSRF protection as a bonus. Backend and frontend are built in separate
phases, so they need one agreed description of every request, response and error before either
side is written. The frontend must show failed requests to the user, so errors need a shape it
can rely on.

## Decision

**Contract first.** `docs/api/openapi.yaml` (OpenAPI 3.1) is written by hand before the code
and is the source of truth for both sides. `npm run api:lint` (Redocly, `recommended-strict`:
every warning fails) keeps it valid. Backend tests will check real responses against it, and the
frontend's API types can be generated from it.

**Resources.**

- Auth: `POST /api/auth/register` (201, logs the user in), `POST /api/auth/login` (200),
  `POST /api/auth/logout` (204), `GET /api/auth/me` (200 with the session, or 401).
- Tasks are addressed by their key, not a database id: `GET/POST /api/tasks`,
  `GET/PATCH/DELETE /api/tasks/{key}`. Completing a task is `PATCH {"completed": true}`, not a
  separate endpoint. The list is wrapped as `{"items": [...]}` so pagination can be added
  without breaking clients.
- JSON only: a body in any other media type gets `415`. Unknown request fields are ignored.

**Errors** are RFC 9457 Problem Details (`application/problem+json`): `type`, `title`, `status`,
optional `detail`. Validation errors add `violations[]` with `propertyPath` and `title`, so the
frontend can show each message under its field. Clients branch on `status`, never on the text.

| Status        | When                                                                         |
| ------------- | ---------------------------------------------------------------------------- |
| 200, 201, 204 | Read or update, create (with `Location`), delete or logout                   |
| 400           | The body is not valid JSON; for login also a missing `username`/`password`   |
| 401           | No valid session, or wrong credentials on login                              |
| 403           | A state-changing request from another origin (CSRF)                          |
| 404           | No such task **for this user**: another user's task is reported the same way |
| 409           | Username already taken                                                       |
| 415           | The body is not `application/json`                                           |
| 422           | Valid JSON, invalid fields                                                   |
| 429           | Too many login or registration attempts (`Retry-After`)                      |

For operations that need a session, the first check that fails decides: `415`, then `403` for
another origin, then `401`, then `404` for a task the user does not have, then `400`/`422` for
the body (amended in phase 4: there is no point validating a change to a task that does not
exist). The app's own requests always pass the origin check, so an expired session still leads
the frontend to the login page.

**Session.** Symfony's session cookie `zentask_session`: `HttpOnly` (scripts cannot read it),
`SameSite=Lax` (not sent on cross-site POST, PATCH or DELETE), `Secure` once served over HTTPS.
The session id is regenerated when a login replaces an existing session of another user (or of
no user), against session fixation; logging in again as the same user keeps the session.
Usernames are kept as typed for display and are unique case-insensitively: a
`username_canonical` column (lowercased) has a plain unique index, and a violation of it maps to
`409`, so two simultaneous registrations of `Anette` and `anette` give one `201` and one `409`,
never a `500`.

**CSRF: the request must come from our origin.** On every `POST`, `PATCH` and `DELETE`,
`login`, `register` and `logout` included, Symfony's `SameOriginCsrfTokenManager` (the stateless
`api` token id) accepts the request only if `Sec-Fetch-Site` is `same-origin`, or, without that
header, `Origin` or `Referer` is the API's own origin. A request with none of them is refused.
There is no token for the client to keep or send.

The defences are layered, so no single one has to be perfect:

1. `SameSite=Lax` keeps the session cookie off cross-site state-changing requests.
2. JSON only: an HTML form on another site cannot send `application/json`, and `fetch` with that
   type needs a CORS preflight, which the API never grants (it sends no CORS headers). A form
   with `enctype="text/plain"` can send a body that parses as JSON; only the `Content-Type`
   check stops it.
3. The origin: a request from a sibling subdomain is the same site for `SameSite`, but not the
   same origin. The check also covers login and register (login CSRF: a foreign site logging the
   victim into the attacker's account).

Behind a reverse proxy the backend must know the public origin (trusted proxies and
`X-Forwarded-*`), or the `Origin` comparison fails. The production image (plan PR 7) sets this.

**Tabs share the session.** The cookie belongs to the browser profile, not the tab. When one tab
logs in or out, it says so on a `BroadcastChannel`, and the others ask `/api/auth/me` whose
session it is now (`src/store/sessionSync.ts`, `src/store/sessionSync.test.ts`). A tab that now
belongs to another user drops its cache and remounts its page, so it neither shows nor changes
the previous user's tasks. The check stops working in three cases, which are accepted for a todo app: a
change sent in the milliseconds before the message arrives; a session check that fails without a
`401` (offline, `5xx`), which leaves the tab on the previous user until the next login or logout;
and a login from a page that does not broadcast, such as Swagger UI at `/api/docs`, which shares
the cookie. In all three a change runs as the session's current user. The synchronizer token used
until 2026-12-20 prevented this, at the cost of the code listed under alternatives.

**Where the rules are enforced.** A rule without a place in the code is not a defence, and
several Symfony defaults would quietly bypass these:

- **One `kernel.request` listener for `/api`, ordered before the security firewall**
  (`src/Security/ApiRequestGuard.php`, `tests/Security/ApiRequestGuardTest.php`). It rejects
  any request with a body whose `Content-Type` is not `application/json` (`415`), and asks the
  token manager about the origin on `POST`, `PATCH` and `DELETE` (`403`). Running before the
  firewall matters: `json_login` would otherwise authenticate a `text/plain` body, and logout is
  handled by the firewall before any controller. `#[IsCsrfTokenValid]` would run only after the
  task is resolved (a `404` before the `403`) and never for logout.
- **Request DTOs** use `#[MapRequestPayload(acceptFormat: 'json')]`, which refuses form and XML
  bodies as a second line.
- **`json_login`** has no success handler: the request goes on to `LoginController`, after
  Symfony has rotated the session. It gets its own failure handler: too many attempts
  (`TooManyLoginAttemptsAuthenticationException`) become `429` with `Retry-After`, any other
  failure a `401` Problem. Its default answer is `{"error": …}` with `401` for both.
- **Logout**: a `LogoutEvent` subscriber answers `204` instead of the default redirect.
- **Errors**: one exception subscriber turns HTTP exceptions and validation failures into
  Problem Details, so every error has the shape above.
- Each rule gets a test, including a `text/plain` JSON body on `/api/auth/login` answered with
  `415`.

**Same origin.** In development the Vite dev server proxies `/api` to the backend, so the
browser sees one origin: no CORS configuration, and cookies behave as they will in production
behind one host.

## Alternatives considered

- **Tokens (JWT) in `localStorage` or headers**: ruled out by the brief, and readable by any
  script that runs on the page (XSS).
- **A synchronizer token in the session** (`X-CSRF-Token`, used until 2026-12-20): works, but
  needs code on both ends: handing the token out, keeping it in memory, and renewing it after a
  `403` when another tab rotated the session. The origin check needs none of it, and Symfony
  provides it.
- **Double-submit cookie** (token in a readable cookie, echoed in a header): works without
  server state, which we do not need, and can be defeated by a sibling subdomain that writes
  cookies.
- **Separate `POST /tasks/{key}/complete` and `/incomplete`**: more endpoints for what is one
  field; `PATCH` covers it and editing in one request.
- **`PUT` for updates**: forces the client to send every field, including the ones it did not
  change.
- **403 for another user's task**: tells an attacker that the key exists.
- **Symfony's default error JSON** (`SerializerErrorRenderer` and `ProblemNormalizer`): its
  shape differs between validation and other errors, it renders HTML unless the client asks for
  JSON, and in debug it adds the trace. Matching the contract would take a format listener and a
  normalizer decorator, more code than the one exception subscriber.

## Consequences

- Backend and frontend can be built against the contract independently, and a reviewer can read
  the whole API in one file.
- The frontend sends no token: same-origin `fetch` passes by itself. A client outside a browser
  must send `Origin` with the API's own origin.
- Unknown fields are ignored, so a typo next to a valid field (`{"title": "x", "complete": true}`)
  is silently dropped. A `PATCH` body with no known field at all, such as `{"complete": true}`,
  is a `422`. Rejecting unknown fields outright would be stricter, but would break clients that
  send extra fields.
- `409` on register reveals that a username exists, which makes the vague login error (`401`
  for an unknown user and for a wrong password alike) a courtesy rather than a protection. This is
  accepted for a username-based signup; the `429` limit on register keeps bulk probing slow.
  For the same reason login is not made constant-time: an unknown username skips password
  hashing and answers measurably faster than a wrong password.
- Rate limiting needs `symfony/rate-limiter`, a new dependency for phase 3.
- No pagination yet: fine for a personal todo list, and the `items` wrapper keeps adding it
  non-breaking.
