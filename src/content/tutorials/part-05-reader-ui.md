# Part 5 · One renderer, two kinds of state

Content is data; rendering is the only place that knows what it looks like. This part covers the
block renderer, then the two stores — reading progress and the workbook — both client-only.

## Renderer: `src/ui/blocks.tsx`

One switch over the block vocabulary, one file to restyle the entire library:

```tsx
export function BlockView({ b, base, q }: { b: Block; base?: string; q?: string }) {
  switch (b.t) {
    case "h2":  return <h2 id={anchorId(b.x)} className="scroll-mt-24 …">{b.x}</h2>;
    case "p":   return <p className="font-serif text-[1.05rem] leading-[1.8] …"><Rich text={b.x} q={q} /></p>;
    case "ul":  return <List items={b.items} ordered={false} q={q} />;
    case "code": return <CodeSample lang={b.lang} code={b.x} />;
    case "table": return <DataTable header={b.header} rows={b.rows} q={q} />;
    case "callout": return <Callout kind={b.kind} title={b.title} body={b.body} sub={b.sub} q={q} />;
    case "figure": return <Figure src={b.src} alt={b.alt} caption={b.caption} base={base} />;
  }
}
```

Three decisions inside it are worth copying:

::note · Emphasis is parsed, never injected
`Rich` splits inline markup with `String.split(captureGroup)` and returns React elements — bold,
italic, `code`, and links. No `dangerouslySetInnerHTML`, so a manuscript containing a `<script>`
tag renders as text. The regex is one line:

```tsx
const parts = split(text, /(\*\*[^*]+\*\*|`[^`]+`|_[^_\n]+_|\[[^\]]+\]\([^)\s]+\))/g);
```
::

::tip · Relative asset paths, again
`Figure` builds `src` as `base + filename` with **no leading slash**. The bundle is built with
`base: "./"`, so it works at `https://user.github.io/The-Orbit-Way/` and at a domain root. A `/media/…`
path is the classic "images are 404 only on GitHub Pages" bug.
::

::rules · A closed set of callout kinds
`KeyConcept`, `KeyTakeaways`, `Pitfall`, `FromTheAcmeFile`, `InPractice`, `Note`, `Tip`, `Warning`,
`Check`, `Task`. Each has colour + icon in one lookup table. An unknown kind falls back to `Note`
rather than crashing, because content is generated from prose written by a human months earlier.
::

## Reader: `src/pages/Reader.tsx`

The reader is a layout, not a component per book:

```text
┌ contents rail ─┬──────── article (max-w-3xl) ─────────┐
│ parts ↓        │ toolbar: size A A A · Wide · Focus   │
│ • 1 …         │ section header (part, number, minutes)│
│ ▸ Part II     │ "In this section" (if >2 h2s)        │
│ progress       │ Blocks                                │
│ sticky         │ footer: buttons, prev/next, position  │
└────────────────┴───────────────────────────────────────┘
```

- **Rail** — `partsWithSections(work)` groups chapters by part; the current one is marked and the
  list scrolls into view. Under `lg` it becomes a drawer.
- **Toolbar** — text size and measure are preferences, not per-chapter state, so they persist once.
  `Focus` hides the rail and header chrome without changing the URL (it is a state, not a route).
- **Keyboard** — `←`/`→` move between sections, `[`/`]` resize text, `Esc` closes the drawer. The
  handler ignores keystrokes while a `TEXTAREA`/`INPUT` has focus, so "Next chapter" typing in the
  workbook never navigates.
- **Deep links** — `?q=ledger` highlights every match in the section; `#anchor` from the contents
  list is applied after render with a short timeout, so the browser has something to scroll to.

Progress is written from a passive scroll listener and coalesced with `requestAnimationFrame` — a
`localStorage` write per frame would stutter a phone, and the store also ignores movements under 2%:

```ts
const next = Math.max(prev, Math.min(1, fraction));
if (next - prev < 0.02 && next < 0.98) return;
```

::note · Reading marks are monotonic
Progress only ever goes up. A reader who scrolls back to check a table does not lose "finished".
Clearing a section is explicit: the "Marked as read" button toggles it.
::

## State in a static site

No server means the browser is the database, so two rules earn their keep:

1. **One versioned key per store.** `orbit-way-workbook-v1`, `orbit-library-v1`. When the shape
   changes, bump the suffix and write a ten-line migration — otherwise a returning reader's old
   object is parsed as the new shape and you get a blank page, which is exactly the bug class this
   whole series is about.
2. **Never let storage throw at module scope.** Every read is wrapped:

```ts
function load(): LibraryState {
  try {
    const p = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    return { ...EMPTY, ...p, prefs: { ...EMPTY.prefs, ...(p.prefs || {}) } };   // merge, don't trust
  } catch {
    return EMPTY;
  }
}
```

Writes are wrapped too — Safari in private mode throws `QuotaExceededError` on the *first* write,
and if that propagates from a store subscription React unmounts the tree mid-typing.

The workbook uses React context (`src/lib/workbook-store.tsx`) with `notes`, `checks`, `quiz`. The
library store uses `useSyncExternalStore` (`src/lib/library-store.ts`) because the header progress
bar and a dozen cards all read the same value; caching the snapshot object means subscribers get
referential equality and don't re-render in a loop.

## Search, 200 kB at a time

`src/lib/search.ts` flattens every section to text once, lazily:

```ts
export const buildIndex = () => index ??= works.flatMap((w) =>
  isWritten(w) ? w.sections.map((s) => ({ workId: w.id, sectionId: s.id,
    title: s.title, text: blocksToText(s.blocks) })) : [{ workId: w.id, title: w.title, text: w.blurb }]);

export function search(query: string, limit = 24) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  // exact phrase in a title: +40, term in title: +12, body hits: +2 (capped), all terms: +15
}
```

Scoring is intentionally crude: title match, plus term count with a cap, plus a bonus when all
terms are present. On ~220k characters the whole scan is a few milliseconds and needs no indices,
no worker, and no backend. Results link to `/read/<work>/<section>?q=<term>` so the reader lands on
the page *with the term highlighted* — which is the behaviour people actually want.

## Accessibility and motion

The list is short because it was done once:

- `:focus-visible` rings on every control (`index.css`), never removed
- a skip link as the first focusable element of the shell
- landmarks: `header`, `nav aria-label`, `main`, `footer`; one `h1` per page
- images get alt text from the manuscript's figure caption (`figures.json` keeps the mapping)
- motion: `animate-fade-up`, `animate-slide-in`, `animate-pop-in` for section swaps, and a global
  veto — with *no* `MotionConfig` needed, since animations live in CSS:

```css
@media (prefers-reduced-motion: reduce) {
  .animate-fade-up, .animate-slide-in, .animate-pop-in, .animate-fade-in { animation: none; }
  html { scroll-behavior: auto; }
}
```

## Print

Readers print chapters. `@media print` in `src/ui/reader.css` hides the chrome, drops the measure
limit, and keeps figures/tables/code from splitting across pages:

```css
@media print {
  header, footer, nav, .no-print { display: none !important; }
  .reader-prose { max-width: none; font-size: 11pt; }
  pre, table, figure, aside { break-inside: avoid; }
}
```

Next: Part 6 — put it on GitHub Pages, then add a book, a comic and a video of your own.
