# Architecture Decision Records

Short records of decisions that are not obvious from the code: what was decided, why, and what
it costs. Written for reviewers, future contributors and AI agents (see `AGENTS.md`).

- Copy `0000-template.md` to `NNNN-short-title.md` with the next free number.
- Status is `Proposed`, `Accepted` or `Superseded by NNNN`. Never rewrite an accepted record;
  supersede it.

| ADR                                    | Title                                                            | Status   |
| -------------------------------------- | ---------------------------------------------------------------- | -------- |
| [0001](0001-styling-and-components.md) | Styling: own components, no UI kit                               | Accepted |
| [0002](0002-agent-configuration.md)    | Agent configuration lives in the repository                      | Accepted |
| [0003](0003-backend-stack.md)          | Backend: Symfony and PostgreSQL                                  | Accepted |
| [0004](0004-frankenphp-runtime.md)     | Runtime: FrankenPHP in Docker                                    | Accepted |
| [0005](0005-api-conventions.md)        | API conventions: contract first, errors, auth and CSRF           | Accepted |
| [0006](0006-task-keys.md)              | Task keys: a per-user counter locked in the creating transaction | Accepted |
