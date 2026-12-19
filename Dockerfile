FROM php:8.6-fpm-alpine AS base

# opcache is compiled into PHP itself since 8.5, so it is not installed here.
# pcntl lets queue workers finish the current job on SIGTERM; su-exec drops root in the entrypoint.
# Redis is reached through predis (a Composer package): the phpredis extension does not build on 8.6 yet.
RUN apk add --no-cache libpq su-exec \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS libpq-dev linux-headers \
    && docker-php-ext-install pdo_pgsql pcntl \
    && apk del .build-deps

WORKDIR /var/www/html


FROM base AS vendor

RUN apk add --no-cache unzip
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
# storage/app is a named volume at runtime; Docker seeds a new volume with this ownership
RUN chown -R www-data:www-data storage bootstrap/cache

ENTRYPOINT ["entrypoint"]
CMD ["php-fpm"]


# nginx serves the built React app and forwards /api to php-fpm; it holds no PHP code
FROM nginx:1.30-alpine AS web

COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend /build/dist /var/www/frontend
