"""Validate a single uncompressed, editable Draw.io structure diagram."""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def validate(xml):
    if "<!DOCTYPE" in xml:
        raise ValueError("DOCTYPE")
    doc = ET.fromstring(xml)
    if doc.tag != "mxfile" or len(doc.findall("diagram")) != 1:
        raise ValueError("SINGLE_PAGE_REQUIRED")
    cells = doc.findall("./diagram/mxGraphModel/root/mxCell")
    ids = {c.get("id") for c in cells}
    if not cells or not all(ids) or len(cells) != len(ids):
        raise ValueError("INVALID_CELLS")
    vertices = set()
    for cell in cells:
        if cell.get("parent") and cell.get("parent") not in ids:
            raise ValueError("UNKNOWN_PARENT")
        if cell.get("vertex") != "1":
            continue
        style = cell.get("style", "").lower()
        if "image=" in style or "shape=image" in style or "<img" in cell.get("value", "").lower():
            continue
        geom = cell.find("mxGeometry")
        if geom is not None and all(float(geom.get(k, "0")) > 0 for k in ("width", "height")):
            vertices.add(cell.get("id"))
    grouped = {c.get("id") for c in cells if c.get("parent") in vertices}
    connected = set()
    connections = 0
    for cell in cells:
        if cell.get("edge") != "1":
            continue
        a, b = cell.get("source"), cell.get("target")
        if any(v is not None and v not in ids for v in (a, b)):
            raise ValueError("BROKEN_EDGE")
        # Exclude guides, callouts and free-standing lines from structural evidence.
        if a != b and a in vertices and b in vertices and cell.find("mxGeometry") is not None:
            connected.update((a, b))
            connections += 1
    if not connections:
        raise ValueError("NO_EDITABLE_CONNECTION")
    return {"vertices": len(vertices), "connections": connections,
            "groupedEndpoints": len(connected & grouped)}


if __name__ == "__main__":
    try:
        print(json.dumps(validate(Path(sys.argv[1]).read_text(encoding="utf-8"))))
    except (IndexError, OSError, ValueError, ET.ParseError) as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
