#!/usr/bin/env python3
"""Subset JetBrainsMono Nerd Font for QuestForge (dev-only).

Source font (official): https://github.com/ryanoasis/nerd-fonts
                         https://www.nerdfonts.com/ (JetBrainsMono Nerd Font)
Upstream base: JetBrains Mono (https://github.com/JetBrains/JetBrainsMono)
License: OFL-1.1 (see reference/fonts/OFL.txt, keep it alongside derived fonts).

What this does:
  - reads the original reference/fonts/JetBrainsMonoNerdFont-Regular.woff2
  - writes two derived woff2 fonts into reference/fonts/:
      JetBrainsMonoNF-base.woff2  — all non-PUA glyphs (text/Latin/Cyrillic/symbols)
      JetBrainsMonoNF-icons.woff2 — BMP Private Use Area glyphs (Nerd Font icons)
  - SMP PUA (U+F0001-U+F1AF0, Material Design Icons) is intentionally excluded:
    no such glyphs are used in source/data and it is the largest PUA block.

This keeps full BMP Nerd Font icon compatibility (Codicons, FA, Devicons, Octicons,
Powerline, Seti-UI, Weather, etc.) while dropping unused SMP MDI.
Re-run after updating the source font or when icon coverage must change.

Requires (dev-only): fonttools + brotli
  python3 -m venv /tmp/qf-fonttools
  /tmp/qf-fonttools/bin/pip install fonttools brotli
  /tmp/qf-fonttools/bin/python scripts/subset-font.py
"""
from __future__ import annotations

import io
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "reference" / "fonts"
SRC = FONTS / "JetBrainsMonoNerdFont-Regular.woff2"
BASE_OUT = FONTS / "JetBrainsMonoNF-base.woff2"
ICONS_OUT = FONTS / "JetBrainsMonoNF-icons.woff2"

# Keep in sync with @font-face unicode-range in reference/src/*/10-styles.css
BMP_PUA_START = 0xE000
BMP_PUA_END = 0xF8FF


def is_bmp_pua(cp: int) -> bool:
    return BMP_PUA_START <= cp <= BMP_PUA_END


def subset_font(src_path: pathlib.Path, codepoints: list[int]) -> bytes:
    from fontTools.subset import Options, Subsetter
    from fontTools.ttLib import TTFont

    font = TTFont(src_path)
    opts = Options()
    opts.flavor = "woff2"
    opts.desubroutinize = True
    opts.layout_features = "*"
    opts.glyph_names = False
    opts.symbol_cmap = True
    opts.name_legacy = False
    opts.name_IDs = ["*"]
    opts.name_languages = ["*"]
    opts.notdef_glyph = True
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.recalc_timestamp = False
    opts.canonical_order = True
    opts.drop_tables += ["PfEd"]  # FontForge debug table, not needed at runtime
    subsetter = Subsetter(options=opts)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    out = io.BytesIO()
    font.save(out)
    return out.getvalue()


def main() -> int:
    try:
        from fontTools.ttLib import TTFont  # noqa: F401
    except Exception as e:
        print("fonttools is required (dev-only):", e, file=sys.stderr)
        print("  python3 -m venv /tmp/qf-fonttools && /tmp/qf-fonttools/bin/pip install fonttools brotli", file=sys.stderr)
        return 2

    if not SRC.exists():
        print(f"source font not found: {SRC}", file=sys.stderr)
        return 2

    font = TTFont(SRC)
    cmap = font.getBestCmap() or {}
    codes = sorted(cmap.keys())
    base_codes = [c for c in codes if not is_bmp_pua(c) and not (0xF0000 <= c <= 0xFFFFD)]
    icon_codes = [c for c in codes if is_bmp_pua(c)]
    smp_pua = [c for c in codes if 0xF0000 <= c <= 0xFFFFD]

    base = subset_font(SRC, base_codes)
    icons = subset_font(SRC, icon_codes)

    BASE_OUT.write_bytes(base)
    ICONS_OUT.write_bytes(icons)

    print(f"source: {SRC.name} {SRC.stat().st_size} bytes, {len(codes)} glyphs")
    print(f"base:   {BASE_OUT.name} {len(base)} bytes, {len(base_codes)} glyphs (non-PUA)")
    print(f"icons:  {ICONS_OUT.name} {len(icons)} bytes, {len(icon_codes)} glyphs (BMP PUA U+E000-F8FF)")
    print(f"dropped SMP PUA (MDI): {len(smp_pua)} glyphs")
    print(f"total:  {len(base)+len(icons)} bytes ({(len(base)+len(icons))*100/SRC.stat().st_size:.1f}% of original)")
    print("OFL.txt must remain in reference/fonts/ (license for derived fonts).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
