#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8088}"

if command -v python3 >/dev/null 2>&1; then
  echo "Starting local server on http://localhost:${PORT} ..."
  if command -v xdg-open >/dev/null 2>&1; then
    (sleep 1 && xdg-open "http://localhost:${PORT}/index.html") >/dev/null 2>&1 &
  elif command -v open >/dev/null 2>&1; then
    (sleep 1 && open "http://localhost:${PORT}/index.html") >/dev/null 2>&1 &
  fi
  exec python3 -m http.server "${PORT}"
else
  echo "python3 not found; opening index.html directly."
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "./index.html"
  elif command -v open >/dev/null 2>&1; then
    open "./index.html"
  else
    echo "Open $(pwd)/index.html in a browser."
  fi
fi
