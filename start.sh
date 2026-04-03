#!/bin/bash
cd "$(dirname "$0")"

# Build frontend if dist doesn't exist or source is newer
if [ ! -d frontend/dist ] || [ frontend/src -nt frontend/dist ]; then
  echo "Building frontend..."
  cd frontend && bun run build && cd ..
fi

echo "Starting LokiDroid on http://0.0.0.0:3789"
bun run src/server.ts
