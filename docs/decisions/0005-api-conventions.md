# 0005. API conventions: contract first, errors, auth and CSRF

- **Status**: Accepted
- **Date**: 2026-12-15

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
| 403           | Missing or wrong CSRF token                                                  |
| 404           | No such task **for this user**: another user's task is reported the same way |
| 409           | Username already taken                                                       |
| 415           | The body is not `application/json`                                           |
| 422           | Valid JSON, invalid fields                                                   |
| 429           | Too many login or registration attempts (`Retry-After`)                      |

For operations that need a session, the first check that fails decides: `415`, then `401`,
then `403`, then `404` for a task the user does not have, then `400`/`422` for the body (amended
in phase 4: there is no point validating a change to a task that does not exist). A request
without a valid session is a `401` even if its CSRF token is also wrong, so an expired session
always leads the frontend to the login page.

**Session.** Symfony's session cookie `zentask_session`: `HttpOnly` (scripts cannot read it),
`SameSite=Lax` (not sent on cross-site POST, PATCH or DELETE), `Secure` once served over HTTPS.
The session id is regenerated when a login replaces an existing session of another user (or of
no user), against session fixation; logging in again as the same user keeps the session.
Usernames are kept as typed for display and are unique case-insensitively: a
`username_canonical` column (lowercased) has a plain unique index, and a violation of it maps to
`409`, so two simultaneous registrations of `Anette` and `anette` give one `201` and one `409`,
never a `500`.

**CSRF: a synchronizer token tied to the session.** `register`, `login` and `/api/auth/me`
return `csrfToken`. The frontend keeps it in memory and sends it as `X-CSRF-Token` on every
`POST`, `PATCH` and `DELETE`. The backend compares it with the token stored in the session: no
stored token (no session, or it expired) is a `401`, a missing or different header is a `403`.
After a page reload the frontend gets the token again from `/api/auth/me`.

The defences are layered, so no single one has to be perfect:

1. `SameSite=Lax` keeps the session cookie off cross-site state-changing requests.
2. JSON only: an HTML form on another site cannot send `application/json`, and `fetch` with that
   type needs a CORS preflight, which the API never grants (it sends no CORS headers).
3. The token: a request without the right header fails even if the first two are bypassed, for
   example from a sibling subdomain, which counts as the same site for `SameSite`.

`register` and `login` are exempt from the token by route, whatever session cookie they arrive
with, as they create the session. Layer 2 is then their only defence against login CSRF (a
foreign site logging the victim into the attacker's account), so it must be enforced before
authentication, see below. A form with `enctype="text/plain"` can send a body that parses as
JSON; only the `Content-Type` check stops it.

**Where the rules are enforced.** A rule without a place in the code is not a defence, and
several Symfony defaults would quietly bypass these:

- **One `kernel.request` listener for `/api`, ordered before the security firewall** (higher
  priority than the firewall's listener). It rejects any request with a body whose
  `Content-Type` is not `application/json` (`415`), login and register included, and checks the
  CSRF token on `POST`, `PATCH` and `DELETE` except login and register. Running before the
  firewall matters twice: `json_login` would otherwise authenticate a `text/plain` body when the
  request format is JSON, and Symfony's logout is handled by the firewall before any controller
  runs, and its own CSRF option reads a request parameter, not our header.
- **Request DTOs** use `#[MapRequestPayload(acceptFormat: 'json')]`, which refuses form and XML
  bodies as a second line.
- **`json_login`** gets its own failure handler: too many attempts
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
- **Symfony's stateless CSRF** (Origin/Referer check plus a double-submit cookie): designed for
  HTML forms and needs a JS-readable cookie. The session already exists, so a token stored in it
  is simpler and stronger.
- **Double-submit cookie** (token in a readable cookie, echoed in a header): works without
  server state, which we do not need, and can be defeated by a sibling subdomain that writes
  cookies.
- **Separate `POST /tasks/{key}/complete` and `/incomplete`**: more endpoints for what is one
  field; `PATCH` covers it and editing in one request.
- **`PUT` for updates**: forces the client to send every field, including the ones it did not
  change.
- **403 for another user's task**: tells an attacker that the key exists.
- **Symfony's default error JSON**: its shape differs between validation and other errors; one
  documented shape is easier for the frontend.

## Consequences

- Backend and frontend can be built against the contract independently, and a reviewer can read
  the whole API in one file.
- Every state-changing call in the frontend must attach the token: done once in the API client,
  not per call. A `403` there means the token is stale; refetching `/api/auth/me` recovers it.
  Both live in `src/api/baseQuery.ts`, which retries the change once with the new token
  (`src/api/baseQuery.test.ts`). The session may now belong to another user: then the change is
  not retried, since keys are per user (ADR-0006), except Log out (`src/store/store.test.ts`,
  `src/api/baseQuery.test.ts`). The store drops its whole API cache and the app layout remounts
  its page whenever the user changes (`src/store/store.ts`, `src/layouts/AppLayout.tsx`).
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
