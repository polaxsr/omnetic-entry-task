#!/bin/sh
# Prepares the app before the server starts: dependencies, then database migrations.
# compose.yaml starts this container only after PostgreSQL reports healthy.
set -e

if [ "$1" = 'frankenphp' ]; then
    # Install when vendor/ is missing or older than the lock file (fresh clone, git pull).
    if [ ! -f vendor/autoload_runtime.php ] || [ composer.lock -nt vendor/autoload_runtime.php ]; then
        composer install --no-interaction --prefer-dist --no-progress
        touch vendor/autoload_runtime.php
    fi

    php bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration
fi

exec docker-php-entrypoint "$@"
