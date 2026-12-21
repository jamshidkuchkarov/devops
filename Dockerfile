# FrankenPHP is the application server Laravel Octane runs on. The Debian
# image is used on purpose: FrankenPHP is noticeably slower on Alpine (musl).
FROM dunglas/frankenphp:1-php8.6-trixie AS base

# opcache is compiled into PHP itself since 8.5, so it is not installed here.
# pcntl lets Octane and the queue workers shut down cleanly on SIGTERM.
# Redis is reached through predis (a Composer package): the phpredis extension does not build on 8.6 yet.
RUN install-php-extensions pdo_pgsql pcntl mbstring

WORKDIR /var/www/html


FROM base AS vendor

RUN apt-get update \
    && apt-get install -y --no-install-recommends unzip \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction
COPY . .
# the frontend sources are only needed by the "frontend" stage
RUN rm -rf frontend \
    && composer dump-autoload --no-dev --optimize --no-scripts


# The React app is built on its own: it shares nothing with the PHP code
FROM node:24-alpine AS frontend

WORKDIR /build
COPY frontend/package.json frontend/package-lock.json frontend/.npmrc ./
RUN npm ci
COPY frontend/ .
RUN npm run build


FROM base AS php

COPY docker/php/php.ini /usr/local/etc/php/conf.d/99-app.ini
COPY docker/php/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint

COPY --from=vendor /var/www/html /var/www/html
# Octane's entry script. It is generated per machine and not kept in git, and at
# runtime the app user cannot write to public/, so it has to be put here at build time.
# storage/app is a named volume at runtime; Docker seeds a new volume with this ownership.
# /config and /data are where the bundled Caddy server keeps its own state.
RUN cp vendor/laravel/octane/src/Commands/stubs/frankenphp-worker.php public/frankenphp-worker.php \
    && chown -R www-data:www-data storage bootstrap/cache /config /data

EXPOSE 8000
ENTRYPOINT ["entrypoint"]
# Octane keeps the application booted in memory between requests. Each worker is
# restarted after --max-requests requests, which bounds any slow memory leak.
# OCTANE_WORKERS=auto starts two workers per CPU core.
CMD ["sh", "-c", "exec php artisan octane:start --server=frankenphp --host=0.0.0.0 --port=8000 --workers=${OCTANE_WORKERS:-auto} --max-requests=1000"]


# nginx serves the built React app and forwards /api to Octane; it holds no PHP code
FROM nginx:1.30-alpine AS web

COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend /build/dist /var/www/frontend
