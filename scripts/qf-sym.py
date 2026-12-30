#!/usr/bin/env python3
"""List top-level JS symbols with line ranges.

Usage:
  python3 scripts/qf-sym.py                         # all reference/src JS
  python3 scripts/qf-sym.py reference/src/desktop/60-ui.js
  python3 scripts/qf-sym.py reference/src | grep -i render

Output: <path>:<start>-<end>  <kind>  <name>
Use scripts/qf-slice.py <file> <name> to print only one symbol's lines.
"""
from __future__ import annotations

import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from qf_symbols import format_path, iter_js_files, parse_symbols  # noqa: E402

DEFAULT_PATHS = [
    pathlib.Path("reference/src/shared"),
    pathlib.Path("reference/src/desktop"),
    pathlib.Path("reference/src/mobile"),
]


def main(argv: list[str]) -> int:
    if "-h" in argv or "--help" in argv:
        print(__doc__.strip())
        return 0
    paths = [pathlib.Path(a) for a in argv] if argv else DEFAULT_PATHS
    files = iter_js_files(paths)
    if not files:
        print("qf-sym: no JS files found", file=sys.stderr)
        return 1
    for path in files:
        try:
            text = path.read_text(encoding="utf-8")
        except OSError as exc:
            print(f"qf-sym: {path}: {exc}", file=sys.stderr)
            continue
        for sym in parse_symbols(path, text):
            print(f"{format_path(sym.path)}:{sym.line_range()}\t{sym.kind}\t{sym.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
