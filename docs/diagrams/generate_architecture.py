#!/usr/bin/env python3
"""Generate the Sealpoint architecture diagram as PNG and portable SVG.

The diagram is code: edit this file, run it, and commit the generated output.
Icons are generated locally as small PNG files, then inlined into the SVG so
the result renders on any machine without external paths.

Usage:
    python docs/diagrams/generate_architecture.py
"""
from __future__ import annotations

import os
import shutil
import struct
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def ensure_graphviz_on_path() -> None:
    """Add the common Windows Graphviz install dir to PATH for this process."""
    if shutil.which("dot"):
        return
    candidates = [
        r"C:\Program Files\Graphviz\bin",
        r"C:\Program Files (x86)\Graphviz\bin",
        "/opt/homebrew/bin",
        "/usr/local/bin",
        "/usr/bin",
    ]
    for path in candidates:
        binary = "dot.exe" if os.name == "nt" else "dot"
        if os.path.isdir(path) and os.path.isfile(os.path.join(path, binary)):
            os.environ["PATH"] = path + os.pathsep + os.environ.get("PATH", "")
            return
    print("warning: Graphviz dot binary not found", file=sys.stderr)


ensure_graphviz_on_path()

from diagrams import Cluster, Diagram, Edge  # noqa: E402
from diagrams.custom import Custom  # noqa: E402

from embed_icons_in_svg import embed_icons_in_svg  # noqa: E402

GRAPH_ATTR = {
    "dpi": "192",
    "bgcolor": "white",
    "pad": "0.5",
    "splines": "spline",
    "ranksep": "1.8",
    "nodesep": "0.5",
    "fontname": "Helvetica Neue,Helvetica,Arial,sans-serif",
    "fontsize": "15",
}
NODE_ATTR = {
    "fontsize": "11",
    "fontname": "Helvetica Neue,Helvetica,Arial,sans-serif",
}
EDGE_ATTR = {
    "fontsize": "10",
    "fontname": "Helvetica Neue,Helvetica,Arial,sans-serif",
    "penwidth": "1.4",
    "arrowsize": "0.8",
    "color": "#444444",
}

PRIMARY = "#333333"
DATA = "#2563EB"
SECURE = "#10B981"

OUTPUT_DIR = os.path.dirname(os.path.abspath(__file__))


def write_png(path: str, rgb: tuple[int, int, int], size: int = 128) -> None:
    """Write a flat colour PNG with a white border, using only stdlib."""
    border = 8
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            colour = (255, 255, 255) if x < border or y < border or x >= size - border or y >= size - border else rgb
            raw.extend(colour)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as handle:
        handle.write(png)


COLOURS = {
    "user": (100, 116, 139),
    "surface": (124, 58, 237),
    "backend": (30, 41, 59),
    "storage": (37, 99, 235),
    "graph": (8, 145, 178),
    "agent": (16, 185, 129),
    "data": (100, 116, 139),
}


def build() -> None:
    """Describe the deployed system. Keep node count near 15."""
    icon_dir = os.path.join(OUTPUT_DIR, ".icons")
    os.makedirs(icon_dir, exist_ok=True)
    icons = {}
    for name, rgb in COLOURS.items():
        path = os.path.join(icon_dir, f"{name}.png")
        write_png(path, rgb)
        icons[name] = path

    with Diagram(
        "Sealpoint | Decision integrity architecture",
        filename=os.path.join(OUTPUT_DIR, "architecture"),
        outformat=["png", "svg"],
        show=False,
        direction="LR",
        graph_attr=GRAPH_ATTR,
        node_attr=NODE_ATTR,
        edge_attr=EDGE_ATTR,
    ):
        engineer = Custom("Engineer or judge", icons["user"])

        with Cluster("Confluence site"):
            page = Custom("Decision page", icons["surface"])
            modal = Custom("Sealpoint byline\nUI Kit modal", icons["surface"])

        with Cluster("Forge app"):
            resolver = Custom("UI resolver\naction dispatch", icons["backend"])
            collector = Custom("Evidence collector\ncurated queries", icons["backend"])
            seal = Custom("Seal and KVS\nkeyed HMAC", icons["storage"])
            check = Custom("Tri-state check\nchanged / unknown / unchanged", icons["backend"])
            actions = Custom("Three GET actions\nvisibility gate", icons["backend"])
            demo = Custom("Simulate change\nreal REST mutations", icons["backend"])

        with Cluster("Atlassian platform"):
            graph = Custom("Teamwork Graph\nowners, pages, work, goals", icons["graph"])
            rest = Custom("Confluence v2 and Jira v3\nreads and writes", icons["data"])
            agent = Custom("Rovo agent and skill\noutput contract", icons["agent"])
            mcp = Custom("MCP tools\nminimal DTO", icons["agent"])
            content = Custom("Work items, goals,\npull requests", icons["data"])

        engineer >> Edge(color=PRIMARY, label="opens") >> page
        page >> Edge(color=PRIMARY) >> modal
        modal >> Edge(color=PRIMARY, label="invoke") >> resolver

        resolver >> Edge(color=PRIMARY, label="seal") >> collector
        collector >> Edge(color=DATA, label="curated queries") >> graph
        graph >> Edge(color=DATA) >> content
        collector >> Edge(color=SECURE, label="fingerprints") >> rest

        resolver >> Edge(color=PRIMARY, label="store") >> seal
        seal >> Edge(color=SECURE, label="sealed state") >> check
        resolver >> Edge(color=PRIMARY, label="check") >> check
        check >> Edge(color=DATA, label="re-query") >> graph
        check >> Edge(color=DATA, label="re-read") >> rest

        resolver >> Edge(color=PRIMARY) >> demo
        demo >> Edge(color=DATA, label="mutate sample") >> rest

        actions >> Edge(color=SECURE) >> seal
        actions >> Edge(color=SECURE) >> check
        resolver >> Edge(color=PRIMARY) >> actions
        actions >> Edge(color=PRIMARY) >> agent
        agent >> Edge(color=PRIMARY) >> mcp


def main() -> int:
    build()
    svg = os.path.join(OUTPUT_DIR, "architecture.svg")
    if os.path.isfile(svg):
        embed_icons_in_svg(svg)
        print(f"Portable SVG: {svg}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
