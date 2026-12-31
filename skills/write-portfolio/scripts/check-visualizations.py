"""Check the private plan, local editable sources and inline Typst SVGs."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "architecture-diagram/scripts"))
from validate_drawio import validate

STRUCTURE = {"system", "context", "container", "deployment", "comparison",
             "zoom", "pipeline", "complex-flow"}
BEHAVIOR = {"sequence", "state", "flow"}


def check_svg(svg, typ):
    if "<!DOCTYPE" in svg:
        raise ValueError("DOCTYPE")
    root = ET.fromstring(svg)
    if root.tag.split("}")[-1] != "svg" or not len(root):
        raise ValueError("INVALID_SVG")
    for node in root.iter():
        if node.tag.split("}")[-1].lower() in {"script", "foreignobject"}:
            raise ValueError("ACTIVE_SVG")
        for key, value in node.attrib.items():
            attr = key.split("}")[-1].lower()
            if attr.startswith("on") or (attr in {"href", "src"} and not value.startswith("#")):
                raise ValueError("EXTERNAL_SVG")
    if re.search(r"""@import|url\(\s*['"]?[^#'"\s]""", svg, re.I):
        raise ValueError("EXTERNAL_SVG")
    if not any(json.dumps(svg, ensure_ascii=ascii_only) in typ for ascii_only in (False, True)):
        raise ValueError("SVG_NOT_INLINE")


def check_roles(source, svg, roles, technologies):
    # Match declared roles to endpoint labels. Human review still decides meaning.
    cells = ET.fromstring(source).findall("./diagram/mxGraphModel/root/mxCell")
    labels = {c.get("id"): c.get("value", "") for c in cells if c.get("vertex") == "1"}
    endpoints = {c.get(k) for c in cells if c.get("edge") == "1"
                 for k in ("source", "target") if c.get(k) in labels}
    if not isinstance(roles, dict) or not endpoints.issubset(roles):
        raise ValueError("MISSING_ROLES")
    texts = ["".join(t.itertext()) for t in ET.fromstring(svg).iter()
             if t.tag.split("}")[-1] == "text"]
    if not isinstance(technologies, list) or not all(isinstance(t, str) and t.strip() for t in technologies):
        raise ValueError("INVALID_TECHNOLOGIES")
    names = {t.strip().casefold() for t in technologies}
    for id_, role in roles.items():
        if not isinstance(role, str) or not role.strip() or id_ not in labels:
            raise ValueError("INVALID_ROLE")
        if role.strip().casefold() in names:
            raise ValueError("TECHNOLOGY_WITHOUT_ROLE")
        label = labels[id_].strip()
        if not label.startswith(role) or not any(role in text for text in texts):
            raise ValueError("ROLE_NOT_VISIBLE")


def check(path):
    base = path.resolve().parent

    def read(name, extensions):
        file = base / name
        if (Path(name).is_absolute() or not file.resolve().is_relative_to(base)
                or file.suffix not in extensions or not file.is_file()):
            raise ValueError("INVALID_ARTIFACT")
        content = file.read_text(encoding="utf-8")
        if not content.strip():
            raise ValueError("EMPTY_ARTIFACT")
        return content

    plan = json.loads(path.read_text(encoding="utf-8"))
    typ = read(plan["typ"], {".typ"})
    if not isinstance(plan["figures"], list) or not plan["figures"]:
        raise ValueError("EMPTY_PLAN")
    seen = {}
    for figure in plan["figures"]:
        ident, kind = figure["id"], figure["kind"]
        if not isinstance(ident, str) or not ident.strip() or ident in seen:
            raise ValueError("INVALID_ID")
        if type(figure["page"]) is not int or figure["page"] < 1 or not (
                isinstance(figure["question"], str) and figure["question"].strip()):
            raise ValueError("INVALID_PLAN")
        if kind not in STRUCTURE | BEHAVIOR:
            raise ValueError("UNKNOWN_KIND")
        source = read(figure["source"], {".drawio"} if kind in STRUCTURE else {".drawio", ".mmd"})
        seen[ident] = validate(source) if figure["source"].endswith(".drawio") else {"engine": "mermaid"}
        if kind == "system" and not seen[ident]["groupedEndpoints"]:
            raise ValueError("NO_SYSTEM_BOUNDARY")
        svg = read(figure["svg"], {".svg"})
        check_svg(svg, typ)
        if kind in STRUCTURE:
            check_roles(source, svg, figure.get("roles"), figure.get("technologies", []))
    return seen


if __name__ == "__main__":
    try:
        print(json.dumps(check(Path(sys.argv[1]))))
    except (IndexError, KeyError, OSError, TypeError, ValueError, ET.ParseError) as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
