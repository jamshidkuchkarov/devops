#!/bin/sh
set -e

if [ "$1" = "php-fpm" ]; then
    php artisan migrate --force
    php artisan optimize
    # artisan ran as root, php-fpm workers run as www-data
    chown -R www-data:www-data storage bootstrap/cache
fi

exec "$@"
