#!/bin/sh
# Applies pending database migrations, then starts the app.
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "[entrypoint] DATABASE_URL is not set" >&2
  exit 1
fi

echo "[entrypoint] applying database migrations"
(cd /migrate && node_modules/.bin/prisma migrate deploy)

echo "[entrypoint] starting app"
exec "$@"
