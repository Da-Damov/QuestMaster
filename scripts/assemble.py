#!/usr/bin/env python3
"""Deterministic assembler for QuestForge HTML.

Concatenates source parts from reference/src/<target>/ into a single monolith
HTML file. Source of truth is the split files; the assembled HTML is an output.

Layout (flat, deterministic):
  reference/src/<target>/*   — all files sorted lexicographically by name.
Concatenation is byte-exact UTF-8 text join with no added/removed content and no
line-ending normalization.

Usage:
  python3 scripts/assemble.py --target desktop --out dist/index.html
  python3 scripts/assemble.py --target mobile  --out /tmp/qf-mobile.html
  python3 scripts/assemble.py --src reference/src/desktop --out /tmp/out.html
"""
from __future__ import annotations

import argparse
import pathlib
import sys


def collect_parts(src_dir: pathlib.Path) -> list[pathlib.Path]:
    if not src_dir.is_dir():
        raise SystemExit(f"assemble: source directory not found: {src_dir}")
    parts = sorted(p for p in src_dir.iterdir() if p.is_file())
    if not parts:
        raise SystemExit(f"assemble: no source parts in {src_dir}")
    return parts


def assemble(parts: list[pathlib.Path]) -> str:
    # Read as UTF-8 text; preserve content exactly as stored.
    return "".join(p.read_text(encoding="utf-8") for p in parts)


def verify(html: str, target: str) -> None:
    required_markers = [
        "/*QF-REGISTRY-BEGIN*/",
        "/*QF-REGISTRY-END*/",
        "/*QF-DATA-BEGIN*/",
        "/*QF-DATA-END*/",
        "/*QF-BUNDLED-PLUGINS-BEGIN*/",
        "/*QF-BUNDLED-PLUGINS-END*/",
    ]
    for m in required_markers:
        if m not in html:
            raise SystemExit(f"assemble({target}): missing marker {m}")
    if "</script>" not in html:
        raise SystemExit(f"assemble({target}): missing </script>")
    if 'id="app"' not in html:
        raise SystemExit(f"assemble({target}): missing id=\"app\"")
    # </body> must be the last meaningful tag.
    tail = html.rstrip()
    if not tail.endswith("</html>"):
        raise SystemExit(f"assemble({target}): output does not end with </html>")
    # Allow optional trailing whitespace/newline after </html> was already stripped by rstrip check;
    # require </body> to appear immediately before </html> (ignoring whitespace between them).
    idx_body = html.rfind("</body>")
    idx_html = html.rfind("</html>")
    if idx_body < 0 or idx_html < 0 or idx_body > idx_html:
        raise SystemExit(f"assemble({target}): </body> must appear before final </html>")
    between = html[idx_body + len("</body>"):idx_html]
    if between.strip():
        raise SystemExit(f"assemble({target}): unexpected content between </body> and </html>: {between!r}")
    after_html = html[idx_html + len("</html>"):]
    if after_html.strip():
        raise SystemExit(f"assemble({target}): unexpected content after </html>: {after_html!r}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Assemble QuestForge monolith HTML from source parts.")
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--target", choices=["desktop", "mobile"], help="Target name under reference/src/")
    g.add_argument("--src", help="Source directory containing parts")
    ap.add_argument("--out", required=True, help="Output HTML file path")
    ap.add_argument("--no-verify", action="store_true", help="Skip sanity checks (not recommended)")
    args = ap.parse_args()

    src_dir = pathlib.Path(args.src) if args.src else pathlib.Path("reference/src") / args.target
    target = args.target or src_dir.name
    parts = collect_parts(src_dir)
    html = assemble(parts)
    if not args.no_verify:
        verify(html, target)
    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    names = ", ".join(p.name for p in parts)
    print(f"assemble({target}): {len(parts)} parts [{names}] -> {out}")


if __name__ == "__main__":
    main()
