# AGENTS.md (backend)

Rules for the Symfony API in `backend/`. The root `AGENTS.md` applies too; this file adds what
is specific to the backend. The sections from "Installing packages" on come from the Symfony 8.2
skeleton and are kept, with "Running the app" adapted to Docker.

## Project rules

### Layout

- `src/Controller/`: thin HTTP layer. One invokable class per endpoint, `#[Route]` on the class.
  Map input with `#[MapRequestPayload(acceptFormat: 'json')]` / `#[MapQueryString]`, call a
  service, return JSON.
- `src/Dto/`: readonly request and response objects with Validator constraints.
- `src/Entity/`, `src/Repository/`: Doctrine mapping with attributes. Entities change through
  intention-revealing methods (`Task::rename()`, `complete()`), not setters.
- `src/Task/`: the task use cases (`TaskService`, the only place that writes tasks) and task keys
  (`TaskKeys`). `src/Service/`: user registration. Both may take a DTO from `src/Dto/` as input,
  but no `Request`, `Response` or other HttpFoundation types. Controllers never call the entity
  manager.
- `src/Security/`: auth handlers. `ApiRequestGuard` runs before the firewall and enforces JSON
  bodies (415), the same-origin CSRF check (403) and logout by POST (ADR-0005); do not move these
  checks into controllers. There are no voters: ownership is enforced by queries, and
  `src/Http/OwnedTaskResolver.php` turns a `{key}` into the current user's `Task` or a 404.
- `src/Http/`: HTTP helpers shared by controllers and subscribers, such as `Problem`, the only
  way to build an error response.
- `src/EventSubscriber/`: cross-cutting HTTP behaviour (for example the JSON error format).
- `src/Migrations/`: generated with `make:migration`, reviewed, never edited after merge.

### Conventions

- `declare(strict_types=1)`, `final` classes, `readonly` where possible, constructor injection.
- Every query for user data is scoped to the current user inside the repository method. A
  missing or foreign resource is a 404, never a 403, so ids of other users are not revealed.
- Doctrine is a Data Mapper: entities do not save themselves. Change entities, then let the
  service flush inside a transaction when it needs one.
- The API contract is `docs/api/openapi.yaml` (conventions in ADR-0005): a change to a request
  or response shape updates the schema in the same commit, and `npm run api:lint` stays green.
- HTTP tests extend `tests/ApiTestCase.php` and call `assertMatchesContract()` for every
  documented status they produce, so code and contract cannot drift apart. Each test runs in a
  transaction that is rolled back (DAMA), and the rate limiter state is reset.
- `tests/Concurrency/` sends parallel requests to the running server (dev database, one session
  per request: PHP serialises requests that share a session). Keep it for anything whose
  correctness depends on locking.
- A test that guards a security rule must be able to fail: break the rule on purpose once and
  watch the test go red before trusting it.

### Quality gates

Run inside the `api` container (`docker compose up -d` first):

```sh
docker compose exec -T api composer check   # cs + stan + test; same as `npm run backend:check`
docker compose exec -T api composer cs:fix   # apply code style
```

- `cs`: PHP CS Fixer, dry run. `stan`: PHPStan at level max with the Symfony and Doctrine
  extensions. `test`: creates and migrates the `zentask_test` database, then runs PHPUnit.
- Fix PHPStan errors by narrowing types in code. Do not add a baseline or `@phpstan-ignore`
  without asking.

This is a Symfony application. `composer.json` gives the versions of Symfony and
PHP. `symfony.lock` lists the recipes that ran. Check both before you assume
that a package is installed.

## Installing packages

Before writing infrastructure code or adding a third-party library, check
whether a Symfony component does the job: Lock, Cache, HttpClient, Mailer,
Messenger, Scheduler, RateLimiter, Workflow... Usually there is one, and
`composer require` installs it.

## Configuration

- Since Symfony 8.2, each component is configured at its own root key:
  `messenger:`, `cache:`, `mailer:`, `validation:`... not under `framework:` as
  in older versions.
- `config/reference.php` describes every option of the installed bundles, and
  `config/schema.json` is their JSON schema, which editors use and `lint:yaml`
  checks when `opis/json-schema` is installed. Both are regenerated when the
  container is rebuilt in debug mode. Read them instead of guessing an option.
- Prefer attributes to configuration files: `#[Route]`, `#[IsGranted]`,
  `#[AsCommand]`, `#[AsEventListener]`, `#[AsMessageHandler]`, `#[Autowire]`,
  `#[Target]`... Services are autowired and autoconfigured, so a service
  definition in YAML is the last resort.
- Map request data with `#[MapRequestPayload]` and `#[MapQueryString]` on the
  arguments of an action. These attributes deserialize and validate the data,
  unlike `json_decode()`.
- `.env` is committed and contains default values only. Secrets go in
  `.env.local`, which is ignored by git, or in the vault
  (`bin/console secrets:set`).

## Running the app

- The app runs in Docker, not with the Symfony CLI. `docker compose up -d` from the repository
  root starts it at http://localhost:8080. Run commands in the container:
  `docker compose exec -T api php bin/console ...`, `docker compose exec -T api composer ...`.
- There's no need to clear the cache in dev: the kernel rebuilds what changed.
- `Dockerfile` and `docker/entrypoint.sh` are baked into the image: after changing either, run
  `docker compose up -d --build`, or the old version keeps running.
- When something fails, read `docker compose logs api` before changing code (Monolog is not
  installed, so logs go to stderr).
- Makers (`bin/console make:*`) ask for missing arguments, and a
  non-interactive shell then waits forever. Pass all the arguments, with
  `--no-interaction`.

## Tests

PHPUnit and BrowserKit are installed: run `composer test` in the container. Some helpers
below need packages that are not installed yet (Messenger, HttpClient recording). Extend
`WebTestCase` to test HTTP requests and `KernelTestCase` to test services. These
helpers replace a lot of setup code:

- `$client->loginUser($user)` instead of submitting a login form;
- `MessengerAssertionsTrait`: a message sent to an async transport isn't handled
  during a test. Call `consumeQueuedMessages()` and check what the handler did,
  such as the email it sent, or the handler stays untested;
- `#[UseRecord]` to record HTTP exchanges once and replay them, instead of
  calling real APIs;
- `ClockSensitiveTrait::mockTime()` to control the time.

## Writing

These rules apply to comments, commit messages, docs and anything written for
the team:

- Write plain, factual English, because many readers aren't native speakers.
  Write one idea per sentence and use verbs in their everyday sense. Repeat the
  noun instead of using a pronoun that makes the reader look back.
- State facts, not how good they are. Avoid words like "robust", "seamless",
  "powerful" or "simply", exclamation marks and emoji.
- Start with what changes for the reader, then explain why. Don't repeat what
  the code or the diff already shows.
- Use commas, colons and parentheses, not em-dashes.
- A commit message says what changed in one line, plus a sentence or two when
  the reason isn't obvious.

## Code

- Write a comment only for what the code can't say, such as a reason, a
  reference to a spec or a non-obvious constraint. Don't narrate the code.
- Don't set an option to its default value. `config/reference.php` shows the
  defaults. Exception: a security setting an ADR relies on (session cookie flags, login
  throttling) is written out with a comment, so a changed default cannot weaken it silently.
- Fix a bug by writing a test that reproduces it first.
- Keep the diff to what the task needs: no unrelated renames, reformatting or
  refactoring.

## When a package gets in the way

These rules apply to bugs, missing features, slow code paths and APIs that make
the app write boilerplate, in Symfony or in any other package:

- Before you write a workaround, check that the problem is real. Reproduce it in
  a few lines, compare the installed version with the latest release, and
  search the issues and pull requests of the project.
- For a performance issue, measure it first, with the profiler or a benchmark,
  and keep the numbers.
- Keep the workaround small. Link the workaround to the upstream issue or pull
  request in a comment, so that it can be removed after the fix is released.
- Offer to report it upstream. Draft the issue with the reproduction or the
  numbers, or a pull request with a test when the fix is clear. Ask before
  posting anything, since it is published under the name of the person you
  work for.
- Report security issues privately, as the security policy of the project says,
  never in a public issue. For Symfony, see
  https://symfony.com/doc/current/contributing/code/security.html.

## Look it up

Symfony's APIs change between versions, and what you remember may be outdated.
The application can tell what exists:

- `bin/console debug:autowiring <keyword>`: the services you can type-hint;
- `bin/console debug:autoconfiguration <keyword>`: the attributes and interfaces
  that make a class a command, a listener, a voter, a message handler...;
- `bin/console debug:config <root key>`: the configuration as resolved;
- `bin/console debug:router`, `debug:container --env-vars`, `debug:messenger`,
  `debug:event-dispatcher`...;
- `bin/console lint:container`, `lint:yaml config/`, `lint:twig templates/`: to
  catch errors before running;
- `vendor/symfony/<package>/CHANGELOG.md`: what each version added, deprecated
  or removed. Read the sections of the recent versions before you use a
  component;
- the source and the docblocks in `vendor/`;
- https://symfony.com/doc/current/, switched to the version of `composer.json`
  when it differs.
