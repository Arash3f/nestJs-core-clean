#!/bin/sh
# Waits for Postgres, applies pending migrations, then replaces itself with the API process
# (`exec`, so the container's stop signal reaches Node directly).
set -eu

echo "[entrypoint] Waiting for database..."
i=0
# `-e` defaults to CommonJS even when package.json has "type":"module".
until node -e "
const { Client } = require('pg');
const c = new Client({
  connectionString: process.env.DATABASE_CONNECTION_URL,
  connectionTimeoutMillis: Number(process.env.DATABASE_CONNECT_TIMEOUT_MS ?? 5000),
});
c.connect()
  .then(() => c.end())
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
"; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then
    echo "[entrypoint] Database not reachable after retries — check DATABASE_CONNECTION_URL"
    exit 1
  fi
  echo "[entrypoint] DB not ready yet (attempt $i/30), retrying..."
  sleep 2
done

echo "[entrypoint] Applying Prisma migrations (migrate deploy)..."
./node_modules/.bin/prisma migrate deploy

echo "[entrypoint] Starting API..."
exec node dist/main.js
