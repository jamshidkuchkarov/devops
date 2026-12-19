#!/bin/sh
set -e

# storage/app is a named volume. Make sure the app user owns its top level even
# if the volume was first created by another container (not recursive: it may
# hold many uploaded files).
mkdir -p storage/app/public storage/app/private
chown www-data:www-data storage/app storage/app/public storage/app/private

if [ "$1" = "php-fpm" ]; then
    # --isolated takes a cache lock, so replicas starting together do not migrate twice
    su-exec www-data php artisan migrate --force --isolated
fi

# every container has its own filesystem, so each one builds its own caches
su-exec www-data php artisan optimize

if [ "$1" = "php-fpm" ]; then
    # the php-fpm master needs root; its workers already run as www-data
    exec "$@"
fi

# queue workers and the scheduler run as the same user as the web workers,
# so files they write stay readable and writable for both
exec su-exec www-data "$@"
