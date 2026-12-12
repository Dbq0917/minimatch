#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
npm run prepare >/dev/null

node task-verify/acceptance.mjs
node task-verify/bench.mjs
node --max-old-space-size=512 task-verify/memory.mjs
