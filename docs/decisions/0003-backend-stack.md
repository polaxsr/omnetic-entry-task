# 0003. Backend: Symfony and PostgreSQL

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

The brief asks for a REST API built from scratch, with PHP "strongly advised (Symfony welcome)",
cookie-based auth, per-user todos and per-user sequential task keys generated in application
code (no auto-increment, sequences, triggers or stored procedures). Persistence is our choice,
"pick something you can defend", and `docker compose up` must start the backend and database.

The author has production experience with Laravel and Nette, not with Symfony.

## Decision

- **Symfony 8** (full framework) on PHP 8.5, in `backend/` (amended: 8.4 → 8.5, the current
  stable release, before any code depended on it).
- **PostgreSQL** through Doctrine ORM, with Doctrine Migrations applied on container start.
- **Session-based auth** with Symfony Security (`json_login`), session cookie `HttpOnly` and
  `SameSite=Lax`, plus CSRF protection for state-changing requests.
- **Task keys** come from a per-user counter row locked inside the transaction that creates the
  task (`SELECT … FOR UPDATE`). A unique index on `(user_id, number)` is the last line of
  defence. Details follow in the implementation ADR.

## Alternatives considered

- **Laravel**: the author knows it best, but the team works with Symfony components, and the
  brief welcomes Symfony. Learning it on a small, well-defined task is the point.
- **Node (Hono)**: allowed, but PHP is strongly advised.
- **MySQL/MariaDB**: would work equally well; PostgreSQL is the team's database and has
  predictable row-locking semantics for the key counter.
- **SQLite**: simplest to run, but its database-level write lock hides the concurrency problem
  the key generation has to solve, and it is not what production would use.
- **Counting existing tasks (`MAX(number) + 1`)**: races under concurrent requests and reuses a
  key after the newest task is deleted, which the brief forbids.

## Consequences

- A stack the team can review in its own terms; Doctrine and Symfony Security cover most of the
  required behaviour.
- Learning cost for the author: Doctrine's Data Mapper and Unit of Work instead of Eloquent's
  Active Record, Voters instead of Policies, kernel events instead of middleware.
- Two containers (app and database) instead of one.
