# 0004. Runtime: FrankenPHP in Docker

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

`docker compose up` must start the backend and its database on a reviewer's machine within
minutes, with nothing installed but Docker. The app needs a PHP runtime and an HTTP server.

## Decision

- Run the API on **FrankenPHP** (`dunglas/frankenphp:1.14.1-php8.5-alpine`): PHP embedded in the
  Caddy web server, one container, the runtime used by the official `symfony-docker` template.
- Development setup: the source is bind-mounted; the entrypoint runs `composer install` when
  `vendor/` is missing or older than `composer.lock`, then the Doctrine migrations.
- `compose.yaml` starts the API only after PostgreSQL's healthcheck passes (over TCP), and the
  entrypoint also waits until the database accepts connections before migrating.
- The container runs as the host user, not root, so files it writes into the bind mount stay
  editable on Linux. FrankenPHP therefore listens on the unprivileged port 8080.
- **Development only.** The app runs with `APP_ENV=dev`, debug on and the committed dev
  `APP_SECRET`. The port is published on `127.0.0.1` only; this setup must not be exposed.
- PHP tooling (Composer, PHP CS Fixer, PHPStan, PHPUnit) runs inside the container, so a
  reviewer needs no local PHP.

## Alternatives considered

- **nginx + php-fpm**: the classic pair, but two containers and a FastCGI config to maintain
  for no gain here.
- **`php -S` built-in server**: single-threaded and not meant for anything beyond a quick check.
- **Production image with code and vendor baked in**: right for deployment, not needed for the
  task. A multi-stage `prod` target can be added without changing the app.

## Consequences

- One `docker compose up` gives a working API at http://localhost:8080.
- The first start downloads Composer dependencies; later starts skip it.
- FrankenPHP's worker mode is available later for performance, but not enabled: the classic
  mode keeps PHP's request isolation and is easier to reason about.
