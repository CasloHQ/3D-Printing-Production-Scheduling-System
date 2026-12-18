#!/usr/bin/env bash
set -euo pipefail

# Run from the project directory, regardless of where this script is invoked.
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

node --input-type=commonjs -e '
const os = require("node:os");
console.log("Local network addresses (port 3005):");
for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
  for (const address of addresses || []) {
    if (address.family === "IPv4" && !address.internal) {
      console.log(`  ${name}: http://${address.address}:3005`);
    }
  }
}
console.log();
'

exec npm run dev -- --port 3005 "$@"
