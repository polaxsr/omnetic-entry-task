# Development image: the source is bind-mounted by compose.yaml, dependencies are installed
# by the entrypoint on first start. Not meant for production (see ADR-0004).
FROM dunglas/frankenphp:1.14.1-php8.5-alpine

RUN install-php-extensions pdo_pgsql intl zip

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

# compose.yaml runs the container as the host user (any uid), so files written into the bind
# mount stay editable on Linux hosts. That user needs writable Caddy and Composer directories,
# and an unprivileged port: plain HTTP on 8080, HTTPS is out of scope for local development.
RUN mkdir -p /data/caddy /config/caddy /tmp/composer \
    && chmod -R a+rwX /data /config /tmp/composer
ENV SERVER_NAME=:8080 \
    COMPOSER_HOME=/tmp/composer
EXPOSE 8080

WORKDIR /app

COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/app-entrypoint

ENTRYPOINT ["app-entrypoint"]
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile", "--adapter", "caddyfile"]
