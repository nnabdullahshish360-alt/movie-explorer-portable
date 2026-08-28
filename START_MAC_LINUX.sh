#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Node.js 18+ is required."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm is required."; exit 1; }
[ -f .env ] || node scripts/setup-env.js
[ -d node_modules/express ] || npm install --omit=dev
npm start
