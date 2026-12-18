#!/usr/bin/env bash
set -euo pipefail

# Run from the project directory, regardless of where this script is invoked.
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

exec npm run dev -- --port 3005 "$@"
