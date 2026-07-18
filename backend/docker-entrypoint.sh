#!/bin/sh
set -e

echo "Running migrations..."
node src/migrate.js

echo "Seeding (safe to re-run -- uses ON CONFLICT DO NOTHING)..."
node src/seed.js

echo "Starting server..."
exec node src/server.js
