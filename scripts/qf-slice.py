#!/usr/bin/env python3
"""Print only one top-level JS symbol from a source file.

Usage:
  python3 scripts/qf-slice.py <file> <symbol>
  python3 scripts/qf-slice.py reference/src/desktop/60-ui.js renderTree

Look up symbols first with scripts/qf-sym.py.
"""
from __future__ import annotations

import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from qf_symbols import format_path, parse_symbols  # noqa: E402


def main(argv: list[str]) -> int:
    if "-h" in argv or "--help" in argv:
        print(__doc__.strip())
        return 0
    if len(argv) != 2:
        print("Usage: qf-slice.py <file> <symbol>", file=sys.stderr)
        return 2
    path = pathlib.Path(argv[0])
    name = argv[1]
    if not path.is_file():
        print(f"qf-slice: file not found: {path}", file=sys.stderr)
        return 1
    text = path.read_text(encoding="utf-8")
    symbols = parse_symbols(path, text)
    matches = [s for s in symbols if s.name == name]
    if not matches:
        near = [s.name for s in symbols if name.lower() in s.name.lower()][:12]
        hint = ("; похожие: " + ", ".join(near)) if near else ""
        print(f"qf-slice: symbol {name!r} not found in {format_path(path)}{hint}", file=sys.stderr)
        return 2
    lines = text.splitlines()
    for sym in matches:
        print(f"# {format_path(path)}:{sym.start_line}-{sym.end_line} {sym.kind} {sym.name}")
        for line_no in range(sym.start_line, sym.end_line + 1):
            print(lines[line_no - 1])
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
