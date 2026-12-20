# Part 4 · From a Word manuscript to readable blocks

The book already exists as `The_Orbit_Way.docx` — 331 paragraphs, headings at two levels, 99
tables, 25 embedded figures. Retyping it into JSON is not a plan. So the repository carries a
generator: `tools/extract_manuscript.py`. It reads the XML body in document order and emits the
block vocabulary from Part 3.

This is the part that made "include the content of the file" true, and it is the part you will
re-run every time the manuscript changes.

```bash
pip install python-docx
python3 tools/extract_manuscript.py          # --id, --docx, --title, --author for new books
```

## Walk the body, not the paragraphs

`docx.paragraphs` gives you top-level paragraphs only — tables, and anything inside them, arrive
separately and out of order. Document order is what a chapter needs, so iterate the XML:

```python
for child in d.element.body.iterchildren():
    if child.tag == W + "p":
        ...   # heading | list item | paragraph | image anchor
    elif child.tag == W + "tbl":
        ...   # table
```

Images are not children of the body: they are draws inside a paragraph, resolved through the
relationship map (`word/_rels/document.xml.rels`) to a `word/media/*.png` part. Read the `rId`,
look up the target, drop the bytes next to the JSON.

## Inline markup, preserved rather than discarded

The manuscript uses bold for key terms, italic for figure captions, and monospace for identifiers
inside prose. A naive `p.text` throws all of that away. `para_text()` walks runs instead and
writes Markdown-ish spans:

```python
if run.bold:   t = "**" + t + "**"
if run.italic: t = "_" + t + "_"
if mono:       t = "`" + t + "`"
```

Those spans are exactly what the site's `Rich` component understands, so a term that is bold in
Word is bold in the browser. It also means the JSON stays human-diffable: a reviewer sees
`**SENTINEL**` in a diff, not a style object.

## Tables: 99 of them, four different jobs

Word has no "callout" element, so every boxed device in the manuscript — key terms, pitfalls, code
samples, Acme File scenes — is a one-row one-column table. Real data tables are multi-column. The
generator splits on shape and on the first cell's text:

| In Word                    | Detected as | In the site                        |
| -------------------------- | ----------- | ---------------------------------- |
| 1×1, first text `**LANG**` | code        | dark code panel with a language tag |
| 1×1, text `**KIND · Title**` | callout   | tinted panel, icon per kind        |
| 1×1, a single paragraph    | paragraph   | plain prose                        |
| N rows × M cols            | table       | sticky-header data table           |

The code branch has to beat the callout branch, and both have to beat "it's just a paragraph" —
that ordering is the whole trick, and it is why a re-run never mis-labels a REGO policy as prose.

::note · A real bug worth keeping
The first version of this tool joined table cells with `" ".join(cell_paragraphs)`, which collapsed
the code samples into one long line — the Rego policy and the TypeScript `appendLedger` function
both became unreadable mush. Cells are now kept as a **list of lines**, and a code box is joined
with `"\n"`. Anything that flattens structure to satisfy a renderer belongs in the renderer, not in
the extractor.
::

::why · The `·` separator is doing real work
`**KEY TAKEAWAYS · Chapter 1**` packs two facts into one styled run. Splitting on ` · ` gives the
component kind (`KeyTakeaways`) and its label ("Chapter 1"). The kind picks colour and icon from a
lookup table in `src/ui/blocks.tsx`; the label survives into search, so "Key takeaways chapter 12"
is findable. No custom Word styles were needed, and the author keeps writing the way they always
have.
::

## Headings, parts, chapters

34 `Heading 1`s in the file, but only 25 are chapters:

```python
m = re.match(r"^(\d+)\.\s+(.*)$", x)        # "7. SENTINEL and the 5-Tuple"
if m:      section = chapter(int(m.group(1)), m.group(2))
elif x in ("Glossary", ...):  section = back_matter(x)
elif pending_part:            parts.append(pending_part)   # a "PART III" marker paragraph
else:                         section = front_matter(x)    # About the Author, How to Read
```

Six parts come from a standalone `PART I` paragraph followed by the part's H1 — the pattern a
book uses and a documentation tool does not expect. Sections are joined to the workbook in
`src/content/books/the-orbit-way.ts` by chapter number, so `parts[]` in the old JSON and
`parts[]` here must agree; `npm run content` asserts it.

## Ids and anchors

Every block that can be linked gets a deterministic id from its heading text:

```tsx
export const anchorId = (s: string) =>
  s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
```

Ids derive from *content*, so they change when a heading changes — a trade you accept because
they read well in a URL and survive re-extraction byte-for-byte when titles don't move. Figures
and headings get ids; that powers the in-page contents list and deep links like
`#/read/the-orbit-way/chapter-8` plus a heading anchor.

## What comes out

Of the book: 170 kB of JSON — 29 sections, 105 sub-headings, 142 paragraphs, 82 callouts and code
boxes, 17 tables, 25 figures. The JSON is committed, not generated at build time, so a GitHub
Pages build is dumb and repeatable: no `pip install`, no Word file, no Python. The manuscript is
reproducible because:

- `generatedFrom` in the JSON records the source filename;
- `book.files` lists the source document next to the readable text;
- the tool is in `tools/`, and `python3 tools/extract_manuscript.py --help` documents its flags.

When the prose changes, re-run the tool in a branch and the diff shows only what changed in the
manuscript — no snapshot reformatting, because the JSON is written with
`separators=(",", ":")` and arrays in document order.

## Adding a second book

One file, five lines of code:

```bash
cp public/documents/new-book.docx public/documents/
python3 tools/extract_manuscript.py --id second-book \
  --docx public/documents/second-book.docx \
  --title "Second Book" --author "Sean Wong" --kind book
```

```ts
// src/content/books/second-book.ts
import raw from "./second-book.json";
export const secondBook: WrittenWork = {
  id: "second-book", kind: "book", title: raw.title, sections: raw.sections, parts: raw.parts,
  blurb: raw.description, cover: "media/covers/second-book.webp",
};
```

…plus `secondBook` in the `works` array. `/library`, search, the nav counts and the reader all pick
it up, because none of them special-case the first book.

::check · Extractor done when
- [ ] Figure count in the tool's log equals the count of files in `public/media/books/<id>/`
- [ ] Every `figure.src` in the JSON resolves to a file (the content checker verifies this)
- [ ] Code samples keep their line breaks
- [ ] Table `header` detection doesn't guess wrong on the 42-row glossary table
- [ ] Re-running the tool produces an empty `git diff` when the .docx hasn't changed
::

Next: Part 5 — reading. Progress, search, and the workbook that never leaves the browser.
