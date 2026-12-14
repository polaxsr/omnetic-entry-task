# Development image: the source is bind-mounted by compose.yaml, dependencies are installed
# by the entrypoint on first start.
FROM dunglas/frankenphp:1.14.1-php8.5-alpine

RUN install-php-extensions pdo_pgsql intl zip

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

# Serve plain HTTP on port 80; HTTPS is out of scope for local development.
ENV SERVER_NAME=:80 \
    COMPOSER_ALLOW_SUPERUSER=1

WORKDIR /app

COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/app-entrypoint

ENTRYPOINT ["app-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]
