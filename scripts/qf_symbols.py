#!/usr/bin/env python3
"""Lightweight JS symbol lookup for QuestForge source files (stdlib only).

The sources are plain concatenated scripts (no modules/bundler), so a full JS
parser is unnecessary: we mask strings/comments/regex/templates, track scope
depth and report top-level function/class/const/let/var declarations with
their line ranges. Used by scripts/qf-sym.py and scripts/qf-slice.py.
"""
from __future__ import annotations

import bisect
import pathlib
import re
from dataclasses import dataclass

FUNC_RE = re.compile(r"^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(")
CLASS_RE = re.compile(r"^class\s+([A-Za-z_$][\w$]*)")
DECL_RE = re.compile(r"^(?:const|let|var)\s+([A-Za-z_$][\w$]*)")
KEYWORDS_BEFORE_REGEX = {
    "return", "typeof", "instanceof", "in", "of", "new", "delete", "void",
    "throw", "case", "do", "else", "yield", "await",
}
REGEX_PREV_CHARS = set("([{=,:;!&|?+-*%^~<>")


@dataclass(frozen=True)
class Symbol:
    path: pathlib.Path
    kind: str
    name: str
    start_line: int
    end_line: int

    def line_range(self) -> str:
        return f"{self.start_line}-{self.end_line}"


def _skip_quoted(text: str, i: int, quote: str) -> int:
    n = len(text)
    j = i + 1
    while j < n:
        if text[j] == "\\":
            j += 2
            continue
        if text[j] == quote:
            return j + 1
        j += 1
    return n


def _regex_allowed(last_sig: str, last_word: str) -> bool:
    if not last_sig:
        return True
    if last_sig in REGEX_PREV_CHARS:
        return True
    return last_word in KEYWORDS_BEFORE_REGEX


def _skip_regex(text: str, i: int) -> int:
    n = len(text)
    j = i + 1
    in_class = False
    while j < n:
        ch = text[j]
        if ch == "\\":
            j += 2
            continue
        if ch == "\n":
            return j
        if ch == "[":
            in_class = True
        elif ch == "]":
            in_class = False
        elif ch == "/" and not in_class:
            j += 1
            while j < n and (text[j].isalpha() or text[j].isdigit()):
                j += 1
            return j
        j += 1
    return n


def _skip_interpolation(text: str, i: int) -> int:
    """Skip JS inside ${...}; i points just after '${'."""
    n = len(text)
    depth = 1
    last_sig = ""
    last_word = ""
    while i < n and depth > 0:
        c = text[i]
        if c.isspace():
            i += 1
            continue
        if c == "/" and i + 1 < n and text[i + 1] == "/":
            j = text.find("\n", i)
            i = n if j < 0 else j
            continue
        if c == "/" and i + 1 < n and text[i + 1] == "*":
            j = text.find("*/", i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in ("'", '"'):
            i = _skip_quoted(text, i, c)
            last_sig, last_word = "v", ""
            continue
        if c == "`":
            i = _skip_template(text, i + 1)
            last_sig, last_word = "v", ""
            continue
        if c == "/" and _regex_allowed(last_sig, last_word):
            i = _skip_regex(text, i)
            last_sig, last_word = "v", ""
            continue
        if c.isalpha() or c in "_$":
            j = i + 1
            while j < n and (text[j].isalnum() or text[j] in "_$"):
                j += 1
            last_word = text[i:j]
            last_sig = last_word[-1]
            i = j
            continue
        if c.isdigit():
            j = i + 1
            while j < n and (text[j].isalnum() or text[j] in "._"):
                j += 1
            last_sig, last_word = "0", ""
            i = j
            continue
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        last_sig = c
        if c not in ")]":
            last_word = ""
        i += 1
    return i


def _skip_template(text: str, i: int) -> int:
    """Skip template literal body; i points after opening backtick."""
    n = len(text)
    j = i
    while j < n:
        c = text[j]
        if c == "\\":
            j += 2
            continue
        if c == "`":
            return j + 1
        if c == "$" and j + 1 < n and text[j + 1] == "{":
            j = _skip_interpolation(text, j + 2)
            continue
        j += 1
    return n


def mask_js(text: str) -> str:
    """Replace strings/comments/templates/regex bodies with spaces.

    Newlines are preserved so offsets and line numbers stay valid. Braces
    outside the masked parts are real JS structure.
    """
    n = len(text)
    out = list(text)
    line_starts = [0]
    for idx, ch in enumerate(text):
        if ch == "\n":
            line_starts.append(idx + 1)

    def blank(a: int, b: int) -> None:
        for k in range(a, min(b, n)):
            if out[k] != "\n":
                out[k] = " "

    i = 0
    last_sig = ""
    last_word = ""
    while i < n:
        c = text[i]
        if c.isspace():
            i += 1
            continue
        if c == "/" and i + 1 < n and text[i + 1] == "/":
            j = text.find("\n", i)
            j = n if j < 0 else j
            blank(i, j)
            i = j
            continue
        if c == "/" and i + 1 < n and text[i + 1] == "*":
            j = text.find("*/", i + 2)
            j = n if j < 0 else j + 2
            blank(i, j)
            i = j
            continue
        if c in ('"', "'"):
            j = _skip_quoted(text, i, c)
            blank(i, j)
            i = j
            last_sig, last_word = "v", ""
            continue
        if c == "`":
            j = _skip_template(text, i + 1)
            blank(i, j)
            i = j
            last_sig, last_word = "v", ""
            continue
        if c == "/" and _regex_allowed(last_sig, last_word):
            j = _skip_regex(text, i)
            blank(i, j)
            i = j
            last_sig, last_word = "v", ""
            continue
        if c.isalpha() or c in "_$":
            j = i + 1
            while j < n and (text[j].isalnum() or text[j] in "_$"):
                j += 1
            last_word = text[i:j]
            last_sig = last_word[-1]
            i = j
            continue
        if c.isdigit():
            j = i + 1
            while j < n and (text[j].isalnum() or text[j] in "._"):
                j += 1
            last_sig, last_word = "0", ""
            i = j
            continue
        last_sig = c
        if c not in ")]":
            last_word = ""
        i += 1
    return "".join(out)


def parse_symbols(path: pathlib.Path, text: str | None = None) -> list[Symbol]:
    if text is None:
        text = path.read_text(encoding="utf-8")
    masked = mask_js(text)
    line_starts = [0]
    for idx, ch in enumerate(text):
        if ch == "\n":
            line_starts.append(idx + 1)

    # Scope depth (braces/parens/brackets) and brace depth prefix sums.
    scope = [0] * (len(masked) + 1)
    brace = [0] * (len(masked) + 1)
    depth = 0
    bdepth = 0
    for idx, ch in enumerate(masked):
        if ch in "{[(":
            depth += 1
            if ch == "{":
                bdepth += 1
        elif ch in "}])":
            depth -= 1
            if ch == "}":
                bdepth -= 1
        scope[idx + 1] = depth
        brace[idx + 1] = bdepth

    symbols: list[Symbol] = []
    decl_by_line: dict[int, tuple[str, str]] = {}
    for line_no, start in enumerate(line_starts, 1):
        if scope[start] != 0:
            continue
        end = line_starts[line_no] - 1 if line_no < len(line_starts) else len(text)
        line = text[start:end]
        kind = name = None
        m = FUNC_RE.match(line)
        if m:
            kind, name = "function", m.group(1)
        else:
            m = CLASS_RE.match(line)
            if m:
                kind, name = "class", m.group(1)
            else:
                m = DECL_RE.match(line)
                if m:
                    kind, name = "const", m.group(1)
        if kind and name:
            decl_by_line[line_no] = (kind, name)

    def offset_to_line(offset: int) -> int:
        return bisect.bisect_right(line_starts, max(0, offset - 1))

    decl_starts = sorted(decl_by_line)
    for line_no in decl_starts:
        kind, name = decl_by_line[line_no]
        start = line_starts[line_no - 1]
        end_offset = start
        if kind in ("function", "class"):
            # Find the body's opening brace outside parameter defaults like `opts={}`.
            open_brace = -1
            parens = 0
            j = start
            while j < len(masked):
                ch = masked[j]
                if ch == "(":
                    parens += 1
                elif ch == ")":
                    parens -= 1
                elif ch == "{" and parens == 0:
                    open_brace = j
                    break
                j += 1
            if open_brace >= 0:
                base = brace[open_brace]
                j = open_brace + 1
                # Find matching close brace by scanning masked text.
                close = -1
                while j < len(masked):
                    ch = masked[j]
                    if ch == "}" and brace[j] == base + 1:
                        close = j
                        break
                    j += 1
                if close >= 0:
                    end_offset = close + 1
        else:
            # const declaration: first top-level ';'
            semi = -1
            j = start
            while j < len(masked):
                if masked[j] == ";" and scope[j] == 0:
                    semi = j
                    break
                j += 1
            if semi >= 0:
                end_offset = semi + 1
            else:
                end_offset = len(text)
        end_line = offset_to_line(end_offset)
        # trim trailing blank/comment-only lines from the range
        while end_line > line_no:
            line_text = text[line_starts[end_line - 1]:(
                line_starts[end_line] - 1 if end_line < len(line_starts) else len(text)
            )].strip()
            if line_text:
                break
            end_line -= 1
        symbols.append(Symbol(path, kind, name, line_no, end_line))
    return symbols


def iter_js_files(paths: list[pathlib.Path]) -> list[pathlib.Path]:
    out: list[pathlib.Path] = []
    for p in paths:
        if p.is_dir():
            out.extend(sorted(x for x in p.rglob("*.js") if x.is_file()))
        elif p.is_file():
            out.append(p)
    return out


def format_path(path: pathlib.Path) -> str:
    try:
        return path.resolve().relative_to(pathlib.Path.cwd().resolve()).as_posix()
    except ValueError:
        return path.as_posix()
