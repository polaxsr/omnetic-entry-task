#!/bin/sh
# Prepares the app before the server starts: dependencies, database, migrations.
set -e

if [ "$1" = 'frankenphp' ]; then
    # Install when vendor/ is missing or older than the lock file (fresh clone, git pull).
    if [ ! -f vendor/autoload_runtime.php ] || [ composer.lock -nt vendor/autoload_runtime.php ]; then
        composer install --no-interaction --prefer-dist --no-progress
        touch vendor/autoload_runtime.php
    fi

    # compose.yaml waits for the db healthcheck, but on a fresh volume PostgreSQL restarts once
    # after initialisation. Wait until it accepts TCP connections before migrating.
    attempts=0
    until php bin/console dbal:run-sql --quiet 'SELECT 1' >/dev/null 2>&1; do
        attempts=$((attempts + 1))
        if [ "$attempts" -ge 30 ]; then
            echo 'The database is not reachable after 30 attempts.' >&2
            exit 1
        fi
        sleep 1
    done

    # Fail here, not on the first request, when TASK_KEY_PREFIX or TASK_KEY_DIGITS is invalid.
    php bin/console app:task-key:check

    php bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration
fi

exec docker-php-entrypoint "$@"
