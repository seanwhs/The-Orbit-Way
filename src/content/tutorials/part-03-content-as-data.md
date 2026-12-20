# Part 3 · Content as data: types, registry, cards

Time to decide what a "page" even is. Get this wrong and every new chapter, video or comic
costs a component. Get it right and adding content is a commit that touches no logic.

## The shape

Everything textual in this site — the book, this tutorial — reduces to **sections of blocks**.
From `src/content/types.ts`:

```ts
export type Block =
  | { t: "h2"; x: string }
  | { t: "h3"; x: string }
  | { t: "p"; x: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "code"; lang: string; x: string }
  | { t: "table"; header: string[]; rows: string[][] }
  | { t: "callout"; kind: string; title?: string; body: string[] }
  | { t: "figure"; src: string; alt?: string; caption?: string }
  | { t: "quote"; x: string; who?: string };

export type Section = {
  id: string;
  title: string;
  kind?: "chapter" | "front" | "back";
  n?: number;
  part?: number;
  summary?: string;
  minutes?: number;
  blocks: Block[];
};

export type WrittenWork = WorkBase & {
  kind: "book" | "course";
  sections: Section[];
  parts?: Part[];
  files?: { label: string; href: string; note?: string }[];
  studyRoute?: (n: number) => string;
};
```

Nine block types. That is the whole publishing grammar: a chapter, a callout, a ledger sample,
a comparison table, a figure. Anything else is styling.

`kind`, not a folder convention, is what the UI branches on — so a *course* and a *book* share one
reader while a *video* or *comic* gets its own viewer without the registry caring.

## The registry is the only integration point

`src/content/registry.ts` imports each kind's file list and exposes one array plus helpers:

```ts
export const works: Work[] = [orbitWay, buildThisSite, ...videos, ...comics, ...documents];

export const KIND_LABEL: Record<WorkKind, string> = {
  book: "Book", course: "Series", video: "Video", comic: "Comic", document: "File",
};

export const getWork = (id?: string) => (id ? works.find((w) => w.id === id) : undefined);

/** Public paths stay relative so the site works under /any/repo/path/. */
export function asset(p?: string) {
  if (!p) return undefined;
  if (/^(https?:|data:|blob:|mailto:)/.test(p)) return p;
  return p.replace(/^\.?\//, "");
}
```

Every page reads from here: the library grid, the nav counts, the search index, the home rail,
prev/next inside the reader. Nothing else knows what content exists. That is what "extensible"
means in practice — one array, and `workStats` / `partsWithSections` derive everything else.

::note · Ids are URLs
`/read/:workId/:sectionId` is built from `w.id` and `s.id`. Rename an id and old bookmarks die.
Treat them as public API: pick them once, and if you must change one, keep a redirect entry
rather than silently republishing.
::

## A book module

`src/content/books/the-orbit-way.ts` is a thin adapter over the generated manuscript. It exists
so that the JSON stays dumb data and any last-minute editorial choices live in code:

```ts
const readable: Section[] = sections
  .filter((s) => s.id !== "title-page")            // the Word cover sheet
  .map((s) => ({ ...s, blocks: s.blocks.filter((b) => !isCoverBox(b)) }))
  .filter((s) => s.blocks.length > 0 || s.kind === "chapter")
  .map((s) => {
    if (s.kind !== "chapter") return s;
    const study = chapters.find((c) => c.n === s.n);   // /study metadata
    return study ? { ...s, title: study.title || s.title, summary: study.fq.what } : s;
  });
```

The study-guide data in `src/data/book.json` and the manuscript JSON are joined **by chapter
number**, in one place. If they ever drift — a chapter renamed in Word but not in the workbook —
the site still reads correctly and `npm run content` tells you about it.

## A tutorial module

Long-form docs written by hand should not require JSON syntax. So the tutorial series is six
`.md` files parsed at load:

```ts
const SOURCES = import.meta.glob("./*.md", { query: "?raw", eager: true });

function toSection(entry, n) {
  const src = SOURCES["./" + entry.file];
  if (!src) {
    console.error("[content] missing tutorial part: " + entry.file);
    return { id: entry.id, kind: "chapter", n, title: "Part " + n + " (content missing)", blocks: [...] };
  }
  const doc = parseMarkdown(src);
  return { id: entry.id, kind: "chapter", n, title: doc.title, summary: doc.intro, minutes: entry.minutes, blocks: doc.blocks };
}
```

Two details that matter:

- `import.meta.glob(..., { query: "?raw" })` gives Vite-imported text with no plugin. Markdown
  stays *source*, and the parser turns it into the same blocks the book uses. One renderer,
  both authoring styles.
- A missing file **degrades, it does not throw**. `parseMarkdown` used to throw here, and because
  this module runs before React mounts, one typo in a filename blanked *every* route with no
  error on screen. Loud-on-the-console-quiet-in-the-UI is the right trade for content; strict
  checking belongs in `tools/check-content.mjs`, which CI runs. (Part 6 has the war story.)

## Media modules

`src/content/videos.ts` and `src/content/comics.ts` are plain arrays of typed objects. Nothing
about them is special except that they keep the file *location* declarative:

```ts
{
  id: "how-the-5-tuple-stops-rogue-ai",
  kind: "video",
  title: "How the 5-Tuple Stops a Rogue AI",
  file: "media/videos/how-the-5-tuple-stops-rogue-ai.mp4",   // in public/, relative
  poster: "media/covers/how-the-5-tuple-stops-rogue-ai.webp",
  duration: 80,
  related: [{ label: "Read chapter 7", to: "/read/the-orbit-way/chapter-7" }],
}
```

Swap `file` for an absolute URL — a Release asset, R2, S3, a colleague's server — and the player
is unchanged. Cross-origin video just needs the host to send `Accept-Ranges`; without byte-range
support the timeline cannot be scrubbed, which is why hosting matters more than the `<video>` tag.

Comics keep the lettering *out* of the image:

```ts
pages: [{
  image: "media/comics/the-orbit-incident/page-01.webp",
  caption: "9:41 a.m. — an approved change is queued at the gateway…",
  lines: [
    { text: "It's fine. Marco already approved it.", type: "speech", x: 58, y: 20 },
    { text: "The gateway does not read conversation. It reads the 5-tuple.", type: "caption", x: 6, y: 86 },
  ],
}]
```

So a typo is a one-character diff, screen readers get the text, and the page art can be
re-rendered at any size without re-lettering. Positional `%` coordinates keep the balloons glued
to the art at every viewport.

## Cards: one component per kind

`src/ui/work-card.tsx` renders any `Work` — cover fallback if there is no art, kind chip from
`KIND_LABEL`, progress if the work has sections, duration if it has frames. Adding a fifth kind
means one entry in `KIND_LABEL`, one glyph in `src/ui/glyphs.tsx`, and one branch in the detail
page. Nothing else.

```tsx
const Glyph = KIND_GLYPH[w.kind];
const written = isWritten(w) ? w : null;
const progress = written ? workProgress(written, lib) : 0;
```

::why · Why not MDX or a headless CMS?
MDX is pleasant until you need a contents list, a reading-time figure, a search index, or
"next chapter" — all structural questions over a component tree. Blocks give structure for free.
A CMS costs you an availability dependency and a preview environment, and you still need the same
schema. The git history is already a CMS with versioning, review and rollback.
::

## Checkpoint

```bash
node tools/check-content.mjs
```

That script (Part 6 puts it in CI) prints one line per work:

```text
OK  book     the-orbit-way        · 29 sections · 221,919 chars · 25 figures · 8 callout kinds
OK  course   build-this-site      ·  6 sections ·  27,319 chars ·  0 figures · 5 callout kinds
OK  video    the-orbit-way-film   · media/videos/the-orbit-way.mp4 (41.1 MB)
WARN comic   the-orbit-incident   · page 3 file missing: public/media/comics/.../page-03.webp
```

It also asserts that every registry id is unique, every internal link resolves, every manuscript
`figure.src` exists on disk, and every content section's blocks parse.

Next: Part 4 — the script that turns a .docx into those blocks, and the traps in Word structure.
