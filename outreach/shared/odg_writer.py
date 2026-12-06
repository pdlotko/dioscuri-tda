"""Write editable OpenDocument Draw files from a small, millimetre scene graph.

Only the Python standard library is needed.  ``write_odg(path, pages, ...)``
accepts a sequence of pages; each page is a sequence of dictionaries with one
of these ``type`` values:

* ``rect`` / ``ellipse``: x, y, w, h; optional fill, stroke, width (stroke mm).
* ``line``: x1, y1, x2, y2; optional stroke, width (stroke mm).
* ``polyline``: points = [(x, y), ...]; optional stroke, width, fill, closed.
* ``text``: x, y, w, h, text; optional font_size (pt), color, bold, align, font.

Positions start at the top left of the page, in mm.  Shapes are native Draw
objects, including each text box.  Text has zero padding, top alignment,
fixed font size, and fixed leading of 1.2 * font_size points.  Newlines create
paragraphs; long lines wrap within the supplied width.  No font shrinking or
automatic frame resizing is applied.  The caller must provide enough height
for the text: Draw can show overflowing text beyond a small frame.

Fonts are named, not embedded.  Install the named font on the editing/export
machine to preserve layout (the default is DejaVu Sans).  The writer does not
measure glyphs or choose a layout.  Output contains no bitmap or preview.
"""

from __future__ import annotations

import math
import os
from pathlib import Path
import re
import tempfile
from collections.abc import Mapping
import xml.etree.ElementTree as ET
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

__all__ = ["write_odg"]

_NS = {
    "office": "urn:oasis:names:tc:opendocument:xmlns:office:1.0",
    "style": "urn:oasis:names:tc:opendocument:xmlns:style:1.0",
    "draw": "urn:oasis:names:tc:opendocument:xmlns:drawing:1.0",
    "text": "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
    "svg": "urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0",
    "fo": "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0",
    "dc": "http://purl.org/dc/elements/1.1/",
    "meta": "urn:oasis:names:tc:opendocument:xmlns:meta:1.0",
    "manifest": "urn:oasis:names:tc:opendocument:xmlns:manifest:1.0",
}
for _prefix, _uri in _NS.items():
    ET.register_namespace(_prefix, _uri)

_MIME = "application/vnd.oasis.opendocument.graphics"
_VERSION = "1.2"


def _q(name):
    prefix, local = name.split(":", 1)
    return "{" + _NS[prefix] + "}" + local


def _element(parent, tag, attributes=None):
    attrs = {_q(k): str(v) for k, v in (attributes or {}).items()}
    return ET.SubElement(parent, _q(tag), attrs)


def _root(tag):
    return ET.Element(_q(tag), {_q("office:version"): _VERSION})


def _number(value, name, minimum=None, positive=False):
    if isinstance(value, bool):
        raise ValueError(f"{name} must be a finite number, not a boolean")
    try:
        value = float(value)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError(f"{name} must be a finite number") from exc
    if not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")
    if positive and value <= 0 or minimum is not None and value < minimum:
        raise ValueError(f"{name} is outside its allowed range")
    return value


def _fmt(number):
    return f"{number:.6f}".rstrip("0").rstrip(".") or "0"


def _mm(number):
    return _fmt(number) + "mm"


def _pt(number):
    return _fmt(number) + "pt"


def _color(value, name, optional=True):
    if value is None and optional:
        return None
    if not isinstance(value, str) or not re.fullmatch(r"#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?", value):
        raise ValueError(f"{name} must be #RGB, #RRGGBB" + (" or None" if optional else ""))
    value = value.lower()
    if len(value) == 4:
        value = "#" + "".join(char * 2 for char in value[1:])
    return value


def _string(value, name):
    if not isinstance(value, str):
        raise ValueError(f"{name} must be a string")
    # XML 1.0 permits tab, CR and LF, but not other controls or surrogates.
    if any(not (ord(c) in (9, 10, 13) or 32 <= ord(c) <= 0xD7FF or
                0xE000 <= ord(c) <= 0xFFFD or 0x10000 <= ord(c) <= 0x10FFFF) for c in value):
        raise ValueError(f"{name} contains a character forbidden in XML 1.0")
    return value


def _bool(value, name):
    if not isinstance(value, bool):
        raise ValueError(f"{name} must be True or False")
    return value


def _normalise(primitive):
    if not isinstance(primitive, Mapping):
        raise ValueError("a primitive must be a dictionary")
    p = dict(primitive)
    kind = p.get("type")
    if kind not in {"rect", "ellipse", "line", "polyline", "text"}:
        raise ValueError(f"unsupported primitive type: {kind!r}")
    coords = ("x1", "y1", "x2", "y2") if kind == "line" else () if kind == "polyline" else ("x", "y", "w", "h")
    for key in coords:
        if key not in p:
            raise ValueError(f"{kind} requires {key}")
        p[key] = _number(p[key], key, positive=(key in {"w", "h"}))
    if kind == "text":
        p["text"] = _string(p.get("text", ""), "text").replace("\r\n", "\n").replace("\r", "\n")
        p["font"] = _string(p.get("font", "DejaVu Sans"), "font")
        if not p["font"].strip():
            raise ValueError("font cannot be empty")
        p["font_size"] = _number(p.get("font_size", 12), "font_size", positive=True)
        p["color"] = _color(p.get("color", "#000000"), "color", optional=False)
        p["bold"] = _bool(p.get("bold", False), "bold")
        p["align"] = p.get("align", "left")
        if p["align"] not in {"left", "center", "right"}:
            raise ValueError("align must be left, center or right")
    else:
        p["stroke"] = _color(p.get("stroke", "#000000"), "stroke")
        p["fill"] = _color(p.get("fill"), "fill") if kind != "line" else None
        p["width"] = _number(p.get("width", 0.25), "width", minimum=0)
    if kind == "polyline":
        p["closed"] = _bool(p.get("closed", False), "closed")
        try:
            p["points"] = [(_number(x, "point.x"), _number(y, "point.y")) for x, y in p["points"]]
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError("points must contain pairs of finite x, y coordinates") from exc
        if len(p["points"]) < (3 if p["closed"] else 2):
            raise ValueError("a polyline requires at least two points; a closed polygon requires three")
    return p


def _font_faces(parent, fonts):
    faces = _element(parent, "office:font-face-decls")
    for family, name in fonts.items():
        _element(faces, "style:font-face", {"style:name": name, "svg:font-family": family})


def _text_content(paragraph, text):
    """Preserve every space and tab, including leading and repeated spaces."""
    last = None
    for token in re.split(r"( +|\t)", text):
        if not token:
            continue
        if token.startswith(" "):
            last = _element(paragraph, "text:s", {"text:c": len(token)})
        elif token == "\t":
            last = _element(paragraph, "text:tab")
        elif last is None:
            paragraph.text = (paragraph.text or "") + token
        else:
            last.tail = (last.tail or "") + token


class _Content:
    def __init__(self, fonts, language):
        self.root = _root("office:document-content")
        _font_faces(self.root, fonts)
        self.styles = _element(self.root, "office:automatic-styles")
        page_style = _element(self.styles, "style:style", {"style:name": "page", "style:family": "drawing-page"})
        _element(page_style, "style:drawing-page-properties", {"draw:fill": "none"})
        self.drawing = _element(_element(self.root, "office:body"), "office:drawing")
        self.fonts = fonts
        self.language = language.split("-")[0].lower()
        self.cache = {}

    def style(self, family, properties):
        key = (family, tuple((group, tuple(sorted(attrs.items()))) for group, attrs in properties))
        if key not in self.cache:
            name = "s" + str(len(self.cache) + 1)
            node = _element(self.styles, "style:style", {"style:name": name, "style:family": family})
            for group, attrs in properties:
                _element(node, "style:" + group, attrs)
            self.cache[key] = name
        return self.cache[key]

    def add(self, page, p, index):
        kind = p["type"]
        if kind == "text":
            graphic = {
                "draw:stroke": "none", "draw:fill": "none",
                "draw:textarea-vertical-align": "top",
                "draw:textarea-horizontal-align": "justify",
                "draw:auto-grow-height": "false", "draw:auto-grow-width": "false",
                "draw:fit-to-size": "false", "fo:wrap-option": "wrap",
                "fo:padding-top": "0mm", "fo:padding-bottom": "0mm",
                "fo:padding-left": "0mm", "fo:padding-right": "0mm",
            }
        else:
            graphic = {"draw:stroke": "solid" if p["stroke"] else "none", "draw:fill": "solid" if p["fill"] else "none"}
            if p["stroke"]:
                graphic.update({"svg:stroke-color": p["stroke"], "svg:stroke-width": _mm(p["width"]), "draw:stroke-linejoin": "round", "svg:stroke-linecap": "butt"})
            if p["fill"]:
                graphic["draw:fill-color"] = p["fill"]
        attrs = {"draw:name": f"{kind}{index}", "draw:style-name": self.style("graphic", [("graphic-properties", graphic)]), "draw:layer": "layout"}
        if kind == "line":
            attrs.update({"svg:" + key: _mm(p[key]) for key in ("x1", "y1", "x2", "y2")})
            _element(page, "draw:line", attrs)
            return
        if kind == "polyline":
            x = min(point[0] for point in p["points"])
            y = min(point[1] for point in p["points"])
            # Draw rounds dimensions to 0.01 mm; a vanishing viewBox axis can
            # trigger incorrect import scaling.  Padding that axis to 1 mm
            # keeps every point at its exact coordinate (all are zero there).
            w = max(max(point[0] for point in p["points"]) - x, 1)
            h = max(max(point[1] for point in p["points"]) - y, 1)
            attrs.update({"svg:x": _mm(x), "svg:y": _mm(y), "svg:width": _mm(w), "svg:height": _mm(h),
                          "svg:viewBox": f"0 0 {_fmt(w * 1000)} {_fmt(h * 1000)}",
                          "draw:points": " ".join(f"{_fmt((px-x)*1000)},{_fmt((py-y)*1000)}" for px, py in p["points"])})
            _element(page, "draw:polygon" if p["closed"] else "draw:polyline", attrs)
            return
        attrs.update({"svg:" + xml: _mm(p[key]) for xml, key in (("x", "x"), ("y", "y"), ("width", "w"), ("height", "h"))})
        if kind != "text":
            _element(page, "draw:" + kind, attrs)
            return
        textprops = {"style:font-name": self.fonts[p["font"]], "fo:font-family": p["font"],
                     "fo:font-size": _pt(p["font_size"]), "fo:font-weight": "bold" if p["bold"] else "normal",
                     "fo:font-style": "normal", "fo:color": p["color"], "fo:language": self.language,
                     "style:font-size-asian": _pt(p["font_size"]), "style:font-size-complex": _pt(p["font_size"]),
                     "style:font-name-asian": self.fonts[p["font"]], "style:font-name-complex": self.fonts[p["font"]],
                     "style:font-weight-asian": "bold" if p["bold"] else "normal",
                     "style:font-weight-complex": "bold" if p["bold"] else "normal"}
        paragraph = {"fo:text-align": p["align"], "fo:margin-top": "0mm", "fo:margin-bottom": "0mm",
                     "fo:margin-left": "0mm", "fo:margin-right": "0mm", "fo:text-indent": "0mm",
                     "fo:line-height": _pt(p["font_size"] * 1.2), "style:writing-mode": "lr-tb"}
        para_style = self.style("paragraph", [("paragraph-properties", paragraph), ("text-properties", textprops)])
        attrs["draw:text-style-name"] = para_style
        box = _element(_element(page, "draw:frame", attrs), "draw:text-box")
        for line in p["text"].split("\n"):
            _text_content(_element(box, "text:p", {"text:style-name": para_style}), line)


def _styles(fonts, width, height):
    root = _root("office:document-styles")
    _font_faces(root, fonts)
    _element(root, "office:styles")
    auto = _element(root, "office:automatic-styles")
    layout = _element(auto, "style:page-layout", {"style:name": "page-layout"})
    _element(layout, "style:page-layout-properties", {
        "fo:page-width": _mm(width), "fo:page-height": _mm(height),
        "fo:margin-top": "0mm", "fo:margin-bottom": "0mm", "fo:margin-left": "0mm", "fo:margin-right": "0mm",
        "style:print-orientation": "portrait" if height >= width else "landscape",
    })
    masters = _element(root, "office:master-styles")
    layers = _element(masters, "draw:layer-set")
    _element(layers, "draw:layer", {"draw:name": "layout"})
    _element(masters, "style:master-page", {"style:name": "Default", "style:page-layout-name": "page-layout"})
    return root


def _meta(title, language):
    root = _root("office:document-meta")
    meta = _element(root, "office:meta")
    _element(meta, "meta:generator").text = "Dioscuri outreach native ODG writer"
    _element(meta, "dc:title").text = title
    _element(meta, "dc:language").text = language
    return root


def _manifest():
    root = ET.Element(_q("manifest:manifest"), {_q("manifest:version"): _VERSION})
    _element(root, "manifest:file-entry", {"manifest:full-path": "/", "manifest:version": _VERSION, "manifest:media-type": _MIME})
    for name in ("content.xml", "styles.xml", "meta.xml"):
        _element(root, "manifest:file-entry", {"manifest:full-path": name, "manifest:media-type": "text/xml"})
    return root


def write_odg(path, pages, width_mm=210, height_mm=297, title="", language="pl"):
    """Atomically write an editable ODG and return its ``pathlib.Path``.

    Existing output is replaced only after all inputs and ZIP creation succeed.
    Parent directories are created as needed.  Invalid primitives raise
    ``ValueError`` with one-based page/object context.  At least one page is
    required; an empty page is valid.  The same input produces the same bytes.
    """
    width = _number(width_mm, "width_mm", positive=True)
    height = _number(height_mm, "height_mm", positive=True)
    title = _string(title, "title")
    if not isinstance(language, str) or not re.fullmatch(r"[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*", language):
        raise ValueError("language must be a language code such as pl, en or en-GB")
    normalised = []
    fonts = {"DejaVu Sans": "Font1"}
    for page_index, page in enumerate(pages, 1):
        result = []
        for index, primitive in enumerate(page, 1):
            try:
                p = _normalise(primitive)
            except ValueError as exc:
                raise ValueError(f"page {page_index}, object {index}: {exc}") from exc
            result.append(p)
            if p["type"] == "text" and p["font"] not in fonts:
                fonts[p["font"]] = "Font" + str(len(fonts) + 1)
        normalised.append(result)
    if not normalised:
        raise ValueError("at least one page is required")
    content = _Content(fonts, language)
    for page_index, page in enumerate(normalised, 1):
        node = _element(content.drawing, "draw:page", {"draw:name": f"page{page_index}", "draw:style-name": "page", "draw:master-page-name": "Default"})
        for index, primitive in enumerate(page, 1):
            content.add(node, primitive, index)
    xml = {"content.xml": content.root, "styles.xml": _styles(fonts, width, height),
           "meta.xml": _meta(title, language), "META-INF/manifest.xml": _manifest()}
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(prefix="." + path.name + ".", suffix=".tmp", dir=path.parent, delete=False) as handle:
            temp_path = Path(handle.name)
        with ZipFile(temp_path, "w") as archive:
            # OpenDocument requires an uncompressed, first entry named mimetype.
            archive.writestr(ZipInfo("mimetype"), _MIME, compress_type=ZIP_STORED)
            for name, root in xml.items():
                archive.writestr(ZipInfo(name), ET.tostring(root, encoding="utf-8", xml_declaration=True), compress_type=ZIP_DEFLATED)
        os.replace(temp_path, path)
    finally:
        if temp_path is not None and temp_path.exists():
            temp_path.unlink()
    return path
