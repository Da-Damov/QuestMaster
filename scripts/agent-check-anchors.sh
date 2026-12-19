#!/usr/bin/env bash
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
python3 - "$ROOT" <<'PY'
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1])
limits = {
    "docs/agent/INDEX.md": 100,
    "docs/agent/DOMAIN.md": 200,
    "AGENTS.md": 250,
}
failed = False

def fail(message):
    global failed
    failed = True
    print("FAIL: " + message)

def check_limit(rel, max_lines):
    path = root / rel
    if not path.is_file():
        fail(rel + " not found")
        return
    count = len(path.read_text(encoding="utf-8").splitlines())
    if count > max_lines:
        fail(rel + " has " + str(count) + " lines, limit is " + str(max_lines))

for rel, max_lines in limits.items():
    check_limit(rel, max_lines)

for path in sorted((root / "docs/agent/cards").glob("*.md")):
    count = len(path.read_text(encoding="utf-8").splitlines())
    if count > 150:
        fail(path.name + " has " + str(count) + " lines, limit is 150")
    lines = path.read_text(encoding="utf-8").splitlines()
    in_anchor = False
    found = False
    for line in lines:
        if line == "## Входной якорь":
            in_anchor = True
            continue
        if in_anchor and line.startswith("## "):
            break
        if not in_anchor:
            continue
        match = re.match(r"^- `([^`]+)` — `([^`]+)`$", line)
        if match:
            found = True
            target = root / match.group(1)
            anchor = match.group(2)
            if not target.is_file():
                fail(path.name + ": missing file " + match.group(1))
                continue
            text = target.read_text(encoding="utf-8")
            occurrences = text.count(anchor)
            if occurrences != 1:
                fail(path.name + ": anchor " + anchor + " occurs " + str(occurrences) + " times in " + match.group(1))
    if not found:
        fail(path.name + " has no Входной якорь anchor")

if failed:
    sys.exit(1)
print("OK: line limits and card anchors")
PY
