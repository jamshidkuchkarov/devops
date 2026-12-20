#!/bin/sh
set -e

# Everything below the setup steps runs as www-data, never as root.
as_app() {
    setpriv --reuid=www-data --regid=www-data --init-groups "$@"
}

# storage/app is a named volume. Make sure the app user owns it even if the
# volume was created by another container or by an image whose www-data had a
# different numeric id. The full (slow) pass runs only when the owner is wrong.
mkdir -p storage/app/public storage/app/private
if [ "$(stat -c %u storage/app)" != "$(id -u www-data)" ]; then
    chown -R www-data:www-data storage/app
fi

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    # --isolated takes a cache lock, so replicas starting together do not migrate twice
    as_app php artisan migrate --force --isolated
fi

# every container has its own filesystem, so each one builds its own caches
as_app php artisan optimize

# setpriv replaces this shell, so the application receives stop signals directly
exec setpriv --reuid=www-data --regid=www-data --init-groups "$@"
