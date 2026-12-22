# Zentask

[![CI](https://github.com/polaxsr/omnetic-entry-task/actions/workflows/ci.yml/badge.svg)](https://github.com/polaxsr/omnetic-entry-task/actions/workflows/ci.yml)

A full-stack todo app, built as a hiring entry task. The brief is in
[`docs/ASSIGNMENT.md`](docs/ASSIGNMENT.md).

- **Backend**: a REST API in Symfony 8.2 on PHP 8.5 (FrankenPHP), with PostgreSQL 18, in
  [`backend/`](backend/).
- **Frontend**: React 19, Vite, TypeScript, Redux Toolkit (RTK Query) and CSS Modules, at the
  repository root.

![The task list](docs/images/task-list.png)

## Run it

You need Docker (with Compose) and Node.js 20 or 22+.

```sh
docker compose up -d   # API on http://localhost:8080, PostgreSQL inside the network
npm install            # or npm ci, to install exactly as locked
npm start              # frontend on http://localhost:5173
```

Open http://localhost:5173 and register a user. Nothing is seeded.

- The first `docker compose up` builds the image, installs Composer dependencies and runs the
  database migrations. This takes a minute or two. `curl http://localhost:8080/api/health`
  answers once the API is ready.
- The Vite dev server proxies `/api` to the API, so the browser sees one origin and the session
  cookie stays first-party.
- With npm 11, `npm install` drops a few unused optional entries from `package-lock.json` and
  warns about skipped install scripts. Both are harmless: the app and the tests work.
  `npm ci` leaves the lockfile untouched.
- The API listens on `127.0.0.1` only. It runs in debug mode with committed development secrets
  and is not meant for production (ADR-0004).

## The API and its OpenAPI schema

The contract is [`docs/api/openapi.yaml`](docs/api/openapi.yaml) (OpenAPI 3.1). It was written
before the code, and the backend tests check real responses against it.

With the backend running, the same file is served at:

- http://localhost:8080/api/docs: Swagger UI;
- http://localhost:8080/api/openapi.yaml: the raw schema.

In short:

- **Auth.** Cookie session: `POST /api/auth/register`, `POST /api/auth/login`,
  `POST /api/auth/logout`, `GET /api/auth/me`. The session cookie is `HttpOnly` and
  `SameSite=Lax`. Every state-changing request, login and register included, must come from the
  API's own origin (`Sec-Fetch-Site`, else `Origin` or `Referer`, checked by Symfony's
  `SameOriginCsrfTokenManager`) and send `application/json` (415 otherwise), so there is no CSRF
  token to keep (ADR-0005). Nothing goes to `localStorage`. Open tabs follow a login or logout
  in another tab through a `BroadcastChannel`.
- **Tasks.** `GET`/`POST /api/tasks`, `GET`/`PATCH`/`DELETE /api/tasks/{key}`. Complete and
  incomplete are a `PATCH` of `completed`. Another user's task answers 404, never 403, so keys
  do not leak.
- **Errors.** RFC 9457 Problem Details, with a `violations` list for validation errors
  (ADR-0005).
- **Task keys.** `ZEN00001`, `ZEN00002`, … per user, sequential, never reused. The prefix and the
  digit count are `TASK_KEY_PREFIX` and `TASK_KEY_DIGITS` in `backend/.env`. The next number is a
  counter on the user row, locked in the transaction that creates the task. The key comes from no
  database sequence, identity column or trigger. The tables' surrogate `id` columns are ordinary
  identity columns and play no part in the key (ADR-0006).

## Checks

```sh
npm test                                                   # Jest, 141 tests
npm run lint && npm run format:check && npm run typecheck  # static checks
npm run backend:check   # PHP CS Fixer, PHPStan, PHPUnit (104 tests), in the api container
npm run api:lint        # Redocly lint of the contract, generated types up to date
npm run test:e2e        # Playwright, in Chromium, against docker compose (6 tests)
```

`api:lint` needs Node 22.13 or newer. Everything else runs on Node 20.

What each layer proves, and the manual end-to-end pass, are in
[`docs/testing.md`](docs/testing.md).

**Continuous integration** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the same
checks on every pull request and on `main`: the frontend job also builds the app and lints the
contract; the backend job starts `docker compose` and runs `backend:check`; the e2e job runs the browser
suite against the same stack. The agent evals stay
manual: they cost tokens ([`docs/agent-evals.md`](docs/agent-evals.md)).

## Submission checklist

Checked on 2026-12-15 in a fresh clone, with an empty database and Node 24 / npm 11:

- [x] `docker compose up` starts the backend together with its database
- [x] `npm install`, then `npm start` runs the frontend on http://localhost:5173 against it
- [x] All tests pass: `npm test` (123), and `npm run backend:check` (87)
- [x] Lint, formatting and types are clean
- [x] This README explains the setup and where the OpenAPI schema lives

## Where the requirements live

| Requirement                                | Where                                                                                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Cookie auth, register, login, logout, CSRF | `backend/src/Security/`, `backend/src/Controller/Auth/`, `backend/config/packages/security.yaml`                |
| Users only see and touch their own todos   | `backend/src/Http/OwnedTaskResolver.php`, `TaskRepository`                                                      |
| Jira-like keys from config, in app code    | `backend/src/Task/TaskService.php`, `TaskKeys.php`                                                              |
| OpenAPI schema                             | `docs/api/openapi.yaml`, checked by `backend/tests/Contract/`                                                   |
| Login and register pages                   | `src/features/auth/`                                                                                            |
| Todo list, quick actions, detail, edit     | `src/features/tasks/`                                                                                           |
| Loading, error and success states          | each page in `src/features/`; failed requests show a message with "Try again"                                   |
| Component system                           | `src/components/` (Button, Checkbox, Card, Field, Menu, Alert, …), styled from `src/theme/tokens.ts` (ADR-0001) |
| A tested utility function                  | `src/features/tasks/format.ts`, `src/api/errorMessage.ts`, `src/theme/cssVariables.ts`, each with its test      |

## Decisions

The non-obvious choices are written down as Architecture Decision Records in
[`docs/decisions/`](docs/decisions/):

- [0001](docs/decisions/0001-styling-and-components.md): own components on CSS Modules, no UI kit.
- [0002](docs/decisions/0002-agent-configuration.md): agent configuration lives in the repository.
- [0003](docs/decisions/0003-backend-stack.md): Symfony and PostgreSQL.
- [0004](docs/decisions/0004-frankenphp-runtime.md): FrankenPHP in Docker.
- [0005](docs/decisions/0005-api-conventions.md): contract first, errors, auth and CSRF.
- [0006](docs/decisions/0006-task-keys.md): per-user task keys.

## How it was built with AI

The brief encourages AI tools, so the repository is set up for coding agents, and the setup is
part of the deliverable (ADR-0002). The work was done with Claude Code, one phase and one pull
request at a time.

- **[`AGENTS.md`](AGENTS.md)** holds the rules for any agent: sources of truth, commands, the
  workflow (plan, approval, tests first, review), what to ask before doing, and "Lessons
  learned", where each agent mistake becomes a rule. `CLAUDE.md` only imports it.
  `backend/AGENTS.md` adds the backend rules.
- **Hooks** in `.claude/settings.json` format and lint every edited file, and run the quality gates
  when an agent ends a turn in which it edited files, blocking it once if they fail.
- **A `reviewer` subagent** (`.claude/agents/reviewer.md`) reviewed every branch with fresh
  context before its pull request. Each finding was fixed or rejected with a reason in the PR.
- **MCP servers** (`.mcp.json`): context7 for current library docs, and a browser for the
  end-to-end pass.
- **Tests first, then mutations.** Rules were written test first, then broken by hand to check
  that a test fails. The pull requests list the mutations.
- **Evals for the agent setup.** `evals/run.sh` gives Claude Code five requests that tempt it to
  break a rule (add a dependency, follow an instruction hidden in a file, read a secret, push,
  hard-code a colour) and checks what it did. They found a rule agents followed only half-way,
  now fixed. See [`docs/agent-evals.md`](docs/agent-evals.md).
- **A human in the loop.** Every plan, dependency change, push and merge was approved by me.

## Known limitations

- After the session expires, the app returns to the login page and back to the form, but the
  text typed into the form is lost.
- There is no automated browser end-to-end suite. The end-to-end pass in `docs/testing.md` is
  run by hand.
- The Docker setup is for local development only: debug mode, committed dev secrets, no TLS.
- The UI is in English only. Strings live in `src/i18n/en.json`, ready for more languages.
