#!/usr/bin/env bash
# Run only on a disposable CI runner, without Cloudflare credentials.
set -euo pipefail
umask 077
export WRANGLER_SEND_METRICS=false
root="$(pwd)"
temp="$(mktemp -d)"
pid=""
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  rm -rf "$temp"
  rm -f "$root/tests/pilot-local.json" "$root/gateway/pilot/generated.mjs"
}
trap cleanup EXIT
node gateway/pilot/build.mjs
node --test gateway/pilot/pilot.test.mjs
npm install --prefix "$temp" --no-audit --no-fund --no-save wrangler@4.176.2
wrangler="$temp/node_modules/.bin/wrangler"
"$wrangler" deploy --dry-run --config gateway/pilot/wrangler.jsonc --outdir "$temp/dry"
node --input-type=module <<'JS'
import {readFileSync,writeFileSync} from "node:fs";
const config=JSON.parse(readFileSync("gateway/pilot/wrangler.jsonc","utf8"));
config.name="mbbs-local-device-fixture";config.main="pilot-fixture.mjs";config.workers_dev=false;
writeFileSync("tests/pilot-local.json",JSON.stringify(config));
JS
for engine in chromium webkit; do
  "$wrangler" dev --local --config tests/pilot-local.json --ip 127.0.0.1 --port 8822 --local-protocol https --persist-to "$temp/$engine" >"$temp/worker.log" 2>&1 &
  pid=$!
  ready=false
  for attempt in {1..60}; do
    if curl --silent --fail --insecure --max-time 2 https://127.0.0.1:8822/ -o /dev/null; then ready=true; break; fi
    if ! kill -0 "$pid" 2>/dev/null; then break; fi
    sleep 1
  done
  if [[ "$ready" != true ]]; then
    echo "::error::Local Workers runtime failed to start."
    grep -Ei "error|Could not resolve|requires|did not|expected|unsupported" "$temp/worker.log" | head -12 || true
    exit 1
  fi
  python tests/pilot-browser.py "$engine"
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  pid=""
done
