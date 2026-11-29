#!/usr/bin/env python3
"""
check_ratio.py — report the dimensions and aspect ratio of a generated diagram.

A diagram that comes out portrait (ratio < 1.0) shrinks its text when embedded
in a README. This reads the image header (no Pillow needed) and tells you whether
the result reads well wide or needs the landscape treatment.

For PNG it parses the IHDR chunk. For SVG it reads the width/height (or viewBox)
from the root element.

USAGE
-----
    python check_ratio.py docs/architecture.png
    python check_ratio.py docs/architecture.svg
    python check_ratio.py docs/*.png

Exit code is non-zero if any image is portrait, so it doubles as a CI gate.

GUIDANCE
--------
  ratio < 1.0  -> portrait. Use direction="LR", drop clusters, raise ranksep
                  (e.g. 2.5), lower nodesep (e.g. 0.3).
  1.0 - 1.3    -> square-ish. Usually fine; widen if text looks cramped.
  > 1.3        -> good landscape; reads well in a README.
"""
from __future__ import annotations

import glob
import re
import struct
import sys


def png_size(path: str) -> tuple[int, int]:
    with open(path, "rb") as fh:
        header = fh.read(26)
    if header[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a PNG file")
    # IHDR width/height are big-endian uint32 at byte offsets 16 and 20.
    width, height = struct.unpack(">II", header[16:24])
    return width, height


def svg_size(path: str) -> tuple[float, float]:
    with open(path, "r", encoding="utf-8") as fh:
        head = fh.read(2048)
    svg_tag = re.search(r"<svg\b[^>]*>", head, re.DOTALL)
    if not svg_tag:
        raise ValueError("no <svg> root element found")
    tag = svg_tag.group(0)

    def _num(value: str) -> float:
        return float(re.sub(r"[a-zA-Z%]+$", "", value.strip()))

    w = re.search(r'\bwidth\s*=\s*"([^"]+)"', tag)
    h = re.search(r'\bheight\s*=\s*"([^"]+)"', tag)
    if w and h:
        return _num(w.group(1)), _num(h.group(1))

    viewbox = re.search(r'\bviewBox\s*=\s*"([^"]+)"', tag)
    if viewbox:
        parts = viewbox.group(1).replace(",", " ").split()
        if len(parts) == 4:
            return float(parts[2]), float(parts[3])
    raise ValueError("could not determine SVG dimensions")


def report(path: str) -> bool:
    """Print one line about the image. Return True if it reads well (ratio >= 1.0)."""
    try:
        if path.lower().endswith(".svg"):
            width, height = svg_size(path)
        else:
            width, height = png_size(path)
    except (OSError, ValueError) as err:
        print(f"{path}: error: {err}", file=sys.stderr)
        return False

    ratio = width / height if height else 0.0
    if ratio < 1.0:
        verdict = "PORTRAIT — widen it (raise ranksep, lower nodesep, drop clusters)"
    elif ratio < 1.3:
        verdict = "square-ish — usually fine"
    else:
        verdict = "good landscape"
    print(f"{path}: {width:g} x {height:g}  ratio {ratio:.2f}  -> {verdict}")
    return ratio >= 1.0


def main(argv: list[str] | None = None) -> int:
    args = argv if argv is not None else sys.argv[1:]
    if not args:
        print("usage: python check_ratio.py <image.png|image.svg> [...]", file=sys.stderr)
        return 2

    paths: list[str] = []
    for pattern in args:
        matches = glob.glob(pattern)
        paths.extend(matches if matches else [pattern])

    all_ok = True
    for path in paths:
        if not report(path):
            all_ok = False
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
