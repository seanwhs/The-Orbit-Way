#!/usr/bin/env python3
r"""Turn a Word manuscript (.docx) into the site's structured book JSON.

Books on this site are plain JSON files in src/content/books/. This tool
regenerates one from the .docx so a new edition — or a new book — can be
published without hand-editing content.

    python3 tools/extract_manuscript.py                 # the shipped book
    python3 tools/extract_manuscript.py --id my-book --docx public/documents/my.docx \
        --title "My Book" --author "Me" --kind book

Requires python-docx:   pip install python-docx

Writes
    src/content/books/<id>.json
    public/media/books/<id>/<slug>.png            + figures.json (alt text)

Blocks emitted (rendered by src/ui/manuscript.tsx):
    h2 | p | ul | ol | table | callout | code | figure
Inline markup kept inside text strings:  **bold**   _italic_   `code`
"""
import argparse
import json
import os
import re
import shutil
import sys
import zipfile

try:
    import docx
    from docx.oxml.ns import qn
except ImportError:
    sys.exit("python-docx is required:   pip install python-docx")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
R_EMBED = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
MONO = ("Consolas", "Courier New", "Menlo", "monospace")
LANGS = ("REGO", "TYPESCRIPT", "JSON", "SQL", "BASH", "SHELL", "YAML", "PYTHON", "TOML", "TEXT")
BACK_MATTER = ("glossary", "index", "bibliography", "further reading", "references", "acknowledgements")

PART_RE = re.compile(r"^\s*\**\s*PART\s+[IVXLC0-9]+\.?\s*\**\s*$", re.I)
CHAP_RE = re.compile(r"^(\d{1,3})[\.\)]\s+(.*)$")
CALL_RE = re.compile(r"^\*\*\s*([A-Z][A-Za-z0-9 ·\-–/&,'’()]{1,42}?)\s*·\s*(.+?)\*\*\s*(.*)$", re.S)
CODE_RE = re.compile(r"^\*\*\s*(" + "|".join(LANGS) + r")\s*\*\*\s*(.*)$", re.S | re.I)
CAP_RE = re.compile(r"^(Figure|Table|Diagram|Screenshot|Chart)\b", re.I)
EMOJI = re.compile(r"[←-⇿⌀-➿\U0001F000-\U0001FAFF️⃣]")


def ws(s):
    return re.sub(r"\s+", " ", s or "").strip()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "x"


def unemph(s):
    """Heading text: collapse whitespace, drop whole-string emphasis."""
    s = ws(s)
    m = re.fullmatch(r"[*_]+(.+?)[*_]+", s)
    if m and "*" not in m.group(1) and "_" not in m.group(1):
        s = ws(m.group(1))
    return re.sub(r"(?<![\w`])[*_]{1,2}(?![\w`])", "", s)


# --------------------------------------------------------------------- read


def rel_map(docx_path):
    xml = zipfile.ZipFile(docx_path).read("word/_rels/document.xml.rels").decode("utf8")
    return {m.group(1): m.group(2).split("/")[-1]
            for m in re.finditer(r'Id="([^"]+)"[^>]*Target="([^"]+)"', xml)}


def para_text(p, keep_indent=False):
    """Runs -> inline markup; monospace runs become `code` spans."""
    text, mono_run = [], False
    for run in p.runs:
        t = run.text or ""
        mono = (run.font.name or "") in MONO
        if not t and run._r.findall(qn("w:br")):
            t = "\n" * len(run._r.findall(qn("w:br")))
        if not t:
            continue
        if mono != mono_run and text:
            text.append(" " if (mono and not text[-1].endswith("\n")) else "")
            mono_run = mono
        if mono and not mono_run:
            mono_run = True
        if not mono and mono_run:
            text.append("` ")
            mono_run = False
        if run.bold and not mono:
            t = "**" + t + "**"
        if run.italic and not mono:
            t = "_" + t + "_"
        text.append(t)
        if mono:
            mono_run = True
    if mono_run:
        text.append("`")
    s = "".join(text).replace("`", "")
    if keep_indent:                       # code: strip trailing space and blank edges only
        return re.sub(r"[ \t]+$", "", s, flags=re.M).strip("\n")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r" ?\n+ ?", "\n", s)
    return s.strip()


def para_is_code(p):
    """True when a paragraph is monospace *content*, not a `mono` label run
    inside a caption. The Orbit Way sets code in Arial with letter-spacing, so
    font names alone do not tell; we check the shape of the text as well."""
    runs = [r for r in p.runs if (r.text or "")]
    if not runs:
        return False
    chars = sum(len(r.text) for r in runs)
    mono = sum(len(r.text) for r in runs if (r.font.name or "") in MONO)
    if not chars or mono / chars < 0.85:
        return False
    raw = "".join(r.text for r in runs)
    if len(raw) > 115 and "\n" not in raw:
        return False        # one long wrapped line: styled prose, not code
    if re.match(r"^\s*(Figure|Table|Diagram|Chart)\b", raw, re.I):
        return False        # an italic caption that happens to sit in a code box
    return True


def images_of(p, relmap):
    return [relmap[b.get(R_EMBED)] for b in p._p.iter(A + "blip") if b.get(R_EMBED) in relmap]


def list_marker(p, text):
    style = (p.style.name or "").strip()
    ppr = p._p.find(W + "pPr")
    numbered = bool(ppr is not None and ppr.find(W + "numPr") is not None)
    m = re.match(r"^\s*(\d{1,2}[.)]|[•▪◦·○●⁃-])\s+", text)
    if style == "List Paragraph" or numbered:
        return ("ol" if (numbered and re.match(r"^\s*\d", text)) else "ul"), text[m.end():] if m else text
    if m:
        return ("ol" if m.group(1)[0].isdigit() else "ul"), text[m.end():]
    return None, text


def cell_lines(cell):
    """Cell -> the paragraph texts, one entry per cell paragraph. Paragraphs
    that look like code keep their spaces so samples stay readable."""
    out = []
    for p in cell.paragraphs:
        text = para_text(p, keep_indent=para_is_code(p))
        if text:
            out.append(text)
    return out


def walk(docx_path):
    relmap = rel_map(docx_path)
    d = docx.Document(docx_path)
    z = zipfile.ZipFile(docx_path)
    stored = {os.path.basename(n): n for n in z.namelist() if n.startswith("word/media/")}
    blocks = []
    for child in d.element.body.iterchildren():
        if child.tag == W + "p":
            p = docx.text.paragraph.Paragraph(child, d)
            style = (p.style.name or "").strip()
            text = para_text(p)
            imgs = images_of(p, relmap)
            if not text and not imgs:
                continue
            if style.startswith("Heading") or style == "Title":
                lvl = style[-1] if style[-1].isdigit() else ("1" if style == "Title" else "2")
                blocks.append({"t": "h" + lvl, "x": unemph(text)})
            else:
                marker, text = list_marker(p, text)
                if text:
                    blocks.append({"t": marker or "p", "x": text})
            for im in imgs:
                if im in stored:
                    blocks.append({"t": "img", "x": im})
        elif child.tag == W + "tbl":
            tbl = docx.table.Table(child, d)
            rows = []
            for r in tbl.rows:
                cells, seen = [], set()      # dedupe horizontally merged cells only
                for c in r.cells:
                    if id(c._tc) in seen:
                        continue
                    seen.add(id(c._tc))
                    cells.append(cell_lines(c))
                if any(cells):
                    rows.append(cells)
            if rows:
                blocks.append({"t": "tbl", "rows": rows})
    return blocks, d


# ----------------------------------------------------------------- convert


def boxed(lines):
    """A 1x1 table is a design element: code sample, labelled callout, or note."""
    joined = "\n".join(lines)
    m = CODE_RE.match(joined)
    if m:
        body = "\n".join(ws(x) if not any(ch in x for ch in "{}[]();=") else x.strip()
                         for x in m.group(2).split("\n"))
        body = re.sub(r"\n{2,}", "\n", m.group(2)).strip("\n")
        return {"t": "code", "lang": m.group(1).lower(), "x": body}
    first = lines[0]
    m = CALL_RE.match(first)
    if m:
        kind = ws(m.group(1)).title()
        title = ws(m.group(2).strip("*_ "))
        rest = ([ws(m.group(3))] if ws(m.group(3)) else []) + lines[1:]
        return {"t": "callout", "kind": kind, "title": title, "body": bulletize(rest)}
    m = re.match(r"^\s*\*\*(.+?)\*\*\s*(.*)$", first)
    if m:
        rest = ([ws(m.group(2))] if ws(m.group(2)) else []) + lines[1:]
        return {"t": "callout", "kind": "Note", "title": ws(m.group(1)), "body": bulletize(rest)}
    if len(lines) == 1:
        return {"t": "p", "x": lines[0]}
    return {"t": "callout", "kind": "Note", "title": "", "body": bulletize(lines)}


def bulletize(lines):
    """Cell lines may hold inline bullets: keep them as separate body lines."""
    out = []
    for l in lines:
        l = re.sub(r"^\s*\*\*(.+?)\*\*\s*", r"\1 — ", l)
        l = ws(l).replace("*", "")
        parts = re.split(r"(?<=[.;])\s+(?=[•▪◦·])", l)
        for pt in parts:
            pt = re.sub(r"^[•▪◦·]\s*", "", ws(pt)).rstrip(" ;")
            if pt:
                out.append(pt)
    return out


def table_block(rows):
    cells = [[ws(" ".join(c)) for c in r] for r in rows]
    header = cells[0]
    hdr = len(cells) > 1 and all(re.fullmatch(r"[*_A-Za-z0-9 /(),.?#–'&-]{0,44}", h or "x") for h in header)
    hdr = hdr and (all(h.strip("*_ ") for h in header) or all(re.match(r"^\*\*", h) for h in header))
    if hdr:
        header = [unemph(h) for h in header]
        rows_out = cells[1:]
    else:
        header, rows_out = [], cells
    return {"t": "table", "header": header, "rows": [[unemph(c) for c in r] for r in rows_out]}


def merge_lists(seq):
    out, i = [], 0
    while i < len(seq):
        b = seq[i]
        if b["t"] in ("ul", "ol"):
            kind, items = b["t"], []
            while i < len(seq) and seq[i]["t"] == kind:
                items.append(seq[i]["x"])
                i += 1
            out.append({"t": kind, "items": items})
        else:
            out.append(b)
            i += 1
    return out


def structure(raw, fig_names):
    parts, sections, cur, buf, pending = [], [], None, [], None

    def flush():
        nonlocal buf
        out = merge_lists(buf)
        buf = []
        return out

    def close():
        nonlocal cur
        if cur is not None:
            cur["blocks"] += flush()
            cur = None

    i = 0
    while i < len(raw):
        b = raw[i]
        t = b["t"]

        if t == "p" and PART_RE.match(b["x"]):
            close()
            pending = {"label": re.sub(r"\s+", " ", b["x"].replace("*", "")).strip().upper()}
        elif t == "h1":
            x = unemph(b["x"])
            m = CHAP_RE.match(x)
            if m:
                close()
                cur = {"id": "chapter-" + m.group(1), "kind": "chapter", "n": int(m.group(1)),
                       "number": m.group(1), "title": ws(m.group(2)),
                       "part": len(parts) - 1, "blocks": []}
                sections.append(cur)
            elif pending is not None:
                close()
                pending.update({"idx": len(parts), "id": slug(x), "title": x, "summary": ""})
                parts.append(pending)
                pending = None
                cur = None
            else:
                close()
                kind = "back" if x.lower() in BACK_MATTER else "front"
                cur = {"id": slug(x), "kind": kind, "title": x, "blocks": []}
                sections.append(cur)
        elif t == "h2":
            if cur is None:
                cur = {"id": slug(b["x"]) or "section", "kind": "front", "title": unemph(b["x"]), "blocks": []}
                sections.append(cur)
            else:
                cur["blocks"] += flush()
                buf.append({"t": "h2", "x": unemph(b["x"])})
        elif t == "h3":
            buf.append({"t": "h3", "x": unemph(b["x"])})
        elif t in ("p", "ul", "ol"):
            if cur is None:
                cur = {"id": slug(b["x"])[:40] or "section", "kind": "front",
                       "title": ws(b["x"])[:80] or "Front matter", "blocks": []}
                sections.append(cur)
            buf.append(b)
        elif t == "img":
            if cur is None:
                cur = {"id": "front-matter", "kind": "front", "title": "Front matter", "blocks": []}
                sections.append(cur)
            cur["blocks"] += flush()
            cap = ""
            if i + 1 < len(raw) and raw[i + 1]["t"] == "p" and CAP_RE.match(ws(raw[i + 1]["x"]).strip("_* ")):
                cap = ws(unemph(raw[i + 1]["x"].strip("_* ")))
                i += 1
            fname = fig_names.get(b["x"])
            if fname:
                buf.append({"t": "figure", "src": fname,
                            "alt": cap[:160] or os.path.splitext(b["x"])[0], "caption": cap})
            else:
                buf.append({"t": "p", "x": "[figure missing: %s]" % b["x"]})
        elif t == "tbl":
            if cur is None:
                cur = {"id": "front-matter", "kind": "front", "title": "Front matter", "blocks": []}
                sections.append(cur)
            cur["blocks"] += flush()
            rows = b["rows"]
            if len(rows) == 1 and len(rows[0]) == 1:
                if rows[0][0]:
                    buf.append(boxed(rows[0][0]))
            else:
                buf.append(table_block(rows))
        i += 1
    close()
    return parts, sections


# -------------------------------------------------------------------- main


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", default="the-orbit-way")
    ap.add_argument("--docx", default="public/documents/The_Orbit_Way.docx")
    ap.add_argument("--title", default="The Orbit Way")
    ap.add_argument("--subtitle", default="Building an agentic AI enterprise where assistants propose, humans approve, and a ledger can't be quietly rewritten")
    ap.add_argument("--author", default="Sean Wong")
    ap.add_argument("--edition", default="Draft Edition")
    ap.add_argument("--kind", default="book", choices=["book", "comic", "guide", "course"])
    args = ap.parse_args()

    src = args.docx if os.path.isabs(args.docx) else os.path.join(ROOT, args.docx)
    if not os.path.exists(src):
        sys.exit("not found: " + src)

    raw, d = walk(src)
    cp = d.core_properties
    figures_out = os.path.join(ROOT, "public", "media", "books", args.id)
    os.makedirs(figures_out, exist_ok=True)
    z = zipfile.ZipFile(src)
    fig_names, alt = {}, {}
    n = 0
    for b in raw:
        if b["t"] != "img":
            continue
        member = "word/media/" + b["x"]
        if member not in z.namelist():
            continue
        ext = os.path.splitext(b["x"])[1] or ".png"
        n += 1
        fname = "fig-%02d%s" % (n, ext)
        with open(os.path.join(figures_out, fname), "wb") as fh:
            fh.write(z.read(member))
        fig_names[b["x"]] = fname
    parts, sections = structure(raw, fig_names)

    WORD_ARTIFACTS = re.compile(
        r"^(\*\*)?contents(\*\*)?$|generated via field codes|update field", re.I)
    has_text = lambda x: ws(x.get("x", "")) if "x" in x else (x.get("items") or x.get("rows") or x.get("body") or x.get("src"))
    for s in sections:
        for x in s["blocks"]:
            if x["t"] == "figure":
                alt[x["src"]] = x.get("caption") or x.get("alt") or ""
        s["blocks"] = [x for x in s["blocks"] if has_text(x)]
        s["blocks"] = [x for x in s["blocks"] if not WORD_ARTIFACTS.search(ws(x.get("x", "")))]
    sections = [s for s in sections if s["blocks"] or s["kind"] == "chapter"]
    for s in sections:
        if s["id"] == "front-matter":
            s["id"], s["title"], s["kind"] = "title-page", "Title page", "front"

    book = {
        "id": args.id,
        "kind": args.kind,
        "title": args.title or cp.title or "",
        "subtitle": args.subtitle,
        "author": args.author or cp.author or "",
        "edition": args.edition,
        "description": (cp.comments or "").replace("Draft Edition — ", ""),
        "generatedFrom": os.path.relpath(src, ROOT).replace(os.sep, "/"),
        "parts": parts,
        "sections": sections,
    }
    out_json = os.path.join(ROOT, "src", "content", "books", args.id + ".json")
    os.makedirs(os.path.dirname(out_json), exist_ok=True)
    with open(out_json, "w", encoding="utf8") as fh:
        fh.write(json.dumps(book, ensure_ascii=False, separators=(",", ":")))
    with open(os.path.join(figures_out, "figures.json"), "w", encoding="utf8") as fh:
        fh.write(json.dumps(alt, ensure_ascii=False, indent=1))

    chars = sum(len(json.dumps(s["blocks"], ensure_ascii=False)) for s in sections)
    print("sections: %d (chapters %d) | parts: %d | figures: %d | json: %.1f kB" % (
        len(sections), sum(1 for s in sections if s["kind"] == "chapter"), len(parts), len(fig_names),
        os.path.getsize(out_json) / 1024))
    kinds = {}
    for s in sections:
        for x in s["blocks"]:
            kinds[x["t"]] = kinds.get(x["t"], 0) + 1
    print("blocks:", kinds)
    print("wrote", os.path.relpath(out_json, ROOT), "+", os.path.relpath(figures_out, ROOT))


if __name__ == "__main__":
    main()
