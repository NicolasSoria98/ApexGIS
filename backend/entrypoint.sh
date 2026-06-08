#!/bin/sh
# Entrypoint for the backend container.
# Runs migrations and seeds (both are idempotent) before starting the server.
set -e

echo "[entrypoint] Running database migrations..."
node src/database/migrate.js

echo "[entrypoint] Running seeds..."
node src/database/seed.js

echo "[entrypoint] Starting server..."
exec "$@"
