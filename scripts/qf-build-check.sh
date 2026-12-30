#!/usr/bin/env bash
# Fast agent check: assemble desktop+mobile, verify anchors, headless load sanity.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

TARGETS="both"
while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGETS="${2:?--target requires a value}"; shift 2 ;;
    --target=*) TARGETS="${1#--target=}"; shift ;;
    -h|--help)
      echo "Usage: bash scripts/qf-build-check.sh [--target both|desktop|mobile]"
      echo "  Builds target(s) via scripts/prepare-web.sh, checks card anchors and"
      echo "  git diff --check, then tries a headless Chromium load of dist/index.html."
      exit 0 ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

case "$TARGETS" in
  both) ORDER="mobile desktop" ;;
  desktop) ORDER="desktop" ;;
  mobile|android) ORDER="mobile" ;;
  *) echo "Unknown target: $TARGETS (expected both|desktop|mobile)" >&2; exit 2 ;;
esac

TMP="$(mktemp -d /tmp/qf-check.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT

for target in $ORDER; do
  log="$TMP/build-$target.log"
  if ! QF_TARGET="$target" bash scripts/prepare-web.sh >"$log" 2>&1; then
    cat "$log" >&2
    echo "[fail] build $target" >&2
    exit 1
  fi
  echo "[ok] build $target -> dist/index.html"
done

bash scripts/agent-check-anchors.sh
git diff --check
echo "[ok] anchors + git diff --check"

CHROME="$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)"
if [ -n "$CHROME" ] && command -v timeout >/dev/null 2>&1; then
  if timeout 30 "$CHROME" --headless --no-sandbox --disable-gpu \
      --user-data-dir="$TMP/chrome" --virtual-time-budget=2000 \
      --dump-dom "file://$ROOT/dist/index.html" >"$TMP/dom.html" 2>"$TMP/chrome.log"; then
    if grep -q 'id="app"' "$TMP/dom.html"; then
      echo "[ok] headless load (dist/index.html)"
    else
      echo "[fail] headless load: #app not found" >&2
      exit 1
    fi
  else
    echo "[fail] headless chromium failed:" >&2
    tail -20 "$TMP/chrome.log" >&2
    exit 1
  fi
else
  echo "[skip] headless load (chromium/timeout not found)"
fi
