# The Orbit Way — companion site

The book, the workbook, two films, a comic, and the build guide for this site — one static
React app, no server, free hosting on GitHub Pages.

**Live:** https://seanwhs.github.io/The-Orbit-Way/

| Route | What it holds |
| --- | --- |
| `/` | Home: what the book argues, your progress, the library rail |
| `/library` | Everything published — books, series, videos, comics, files — with full-text search |
| `/read/the-orbit-way/…` | **The whole manuscript**: 25 chapters in 6 parts, with figures, callouts, ledger samples and code |
| `/read/build-this-site/…` | The eight-part tutorial: how this site was built, extended and deployed |
| `/book`, `/chapter/:n`, `/workbook` | The interactive study guide: notes, reflections, quizzes, export |
| `/reference` | Risk tiers, zones, gates, principles, roadmap, glossary |
| `/simulator?chapter=N` | React-powered Orbit Relay perspective 3D learning lab, linked to a book chapter |
| `/library/the-orbit-way-film` | Video player (files served from this site) |
| `/library/the-orbit-incident` | Comic viewer with editable lettering |

Everything a reader types or reads stays in `localStorage`. There is no backend, no account and
no analytics.

## Requirements

- Node 20+ (CI uses 22)
- Python 3 + `python-docx` **only** when regenerating the manuscript from Word
- Optional: `playwright` for the browser pass of `npm run smoke`

## Quickstart

```bash
npm ci
npm run dev        # http://localhost:5173
npm run content    # validate the registry, ids, links, figures, markdown
npm run build && npm run smoke
```

## Layout

```text
src/
  content/              every word on the site, as data
    types.ts            Block / Section / Work — the content vocabulary
    registry.ts         the one list of published works + helpers
    books/              manuscript JSON (generated) + a thin .ts per book
    tutorials/          part-NN-*.md   this tutorial, written in Markdown
    videos.ts  comics.ts  documents.ts
  ui/                   blocks.tsx (renderer), media.tsx (player, viewer), work-card.tsx, glyphs.tsx
  pages/                Home, Library, Work, Reader, Book, ChapterPage, WorkbookPage, Reference, Simulator
  lib/                  md.ts, search.ts, library-store.ts (reader memory), export-markdown.ts
  components/ui/        shadcn primitives
public/
  documents/            The Orbit Way.docx, Companion Workbook.docx
  media/books/<id>/     figures extracted from the manuscript
  media/covers/         WebP artwork for the library
  media/comics/<id>/    page artwork
  media/videos/         MP4s served directly (see "Large media")
tools/                  extract_manuscript.py, check-content.mjs, smoke.mjs
.github/workflows/      deploy.yml
```

Rule: **`src/content/` never imports UI, and no page holds prose.** Adding volume two means adding
data, not writing components.

## Adding content

1. Put the material where its kind lives (`public/documents/`, `public/media/…`, or a file in
   `src/content/`).
2. Add one entry to that kind's module — `videos.ts`, `comics.ts`, `documents.ts` — or write
   `src/content/books/<id>.ts` and import it in `src/content/registry.ts`.
3. `npm run content` — it fails loudly on a broken id, missing figure, unbalanced code fence, or a
   link to a route that does not exist.

Shapes are in `src/content/types.ts`; Part 6 of the tutorial has worked examples for each.

### The manuscript

`src/content/books/the-orbit-way.json` is generated, not hand-written:

```bash
pip install python-docx
python3 tools/extract_manuscript.py            # reads public/documents/The_Orbit_Way.docx
```

It walks the Word body in document order and maps it onto blocks — headings, paragraphs, lists,
tables, monospace runs as `code`, 1×1 tables as `callout` (kind + title from the `**KEY CONCEPT ·
…**` label), images to `public/media/books/<id>/fig-NN.png` with captions in `figures.json`.
Inline bold/italic/`code` survives as Markdown-ish spans, which `src/ui/blocks.tsx` renders.
Re-run it whenever the .docx changes, then `npm run content && npm run build`.

### Large media

Two MP4s (~50 MB total) live in `public/media/videos/` and are served by Pages today. Video in git
is a trade, not a best practice: blobs stay in history forever. Options, in rough order of sanity
as the library grows:

1. **Keep it small and local** — fine while there are two files; watch the clone size.
2. **Git LFS** — enable it on GitHub *before* first pushing the blobs, then `git lfs install &&
   git add`, and every clone needs git-lfs or it checks out 133-byte pointer files (the player
   shows a hint when that happens).
3. **External origin** — GitHub Release assets, Cloudflare R2, S3. Then set `file` to an absolute
   URL in `videos.ts`; the origin must answer `Accept-Ranges: bytes`, or the timeline can't scrub.

`git log --all --summarize --no-renames -- public/media/videos` shows what a push costs.

## Add your own content

The full, step-by-step recipes are in **Library → Build a Site Like This One → Part 7** (content publishing) and **Part 8** (contextual workbook links and the 3D learning lab).
That part includes complete metadata examples and verification steps for downloadable documents,
Word-to-reader books, multi-page comics, captioned videos, media storage choices, and GitHub Pages.

Quick reference:

| Type | Put files in | Add metadata in |
| --- | --- | --- |
| PDF / DOCX / EPUB download | `public/documents/` | `src/content/documents.ts` |
| Readable book | DOCX in `public/documents/`; extracted figures in `public/media/books/<id>/` | `src/content/books/<id>.ts` and import it in `src/content/registry.ts` |
| Comic | `public/media/comics/<id>/` | `src/content/comics.ts` |
| Video | `public/media/videos/` or a byte-range capable HTTPS host | `src/content/videos.ts` |

Documents, comics and videos are already connected to the central registry. New books need an
explicit import and entry in `src/content/registry.ts`. Local media paths are relative to `public/`,
not absolute paths and not prefixed with `public/`.

After every content change, run:

```bash
npm run content
npm run build
npm run smoke
```

Commit both original source material and generated assets. For GitHub Pages, set **Settings →
Pages → Build and deployment → Source** to **GitHub Actions**; the workflow publishes `dist/`.
Do not use branch deployment for this Vite app.

## Publish

From a fresh copy of this folder (53 MB of video included):

```bash
git init -b main
git add -A
git commit -m "The Orbit Way: manuscript, library, tutorial"
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

Or, to add these changes to the existing repository:

```bash
cp -r ./<everything> /path/to/existing/repo     # or extract the zip over it
git add -A && git commit -m "Add manuscript, library, tutorial" && git push
```

Then:

1. Push `main`.
2. **Settings → Pages → Build and deployment → Source: `GitHub Actions`.** If it is set to
   "Deploy from a branch", Pages serves the *source* `index.html`, its `/src/main.tsx` arrives as
   `text/plain`, and you get a blank page that looks like a routing bug.

`.github/workflows/deploy.yml` runs `npm ci → npm run content → npm run build → npm run smoke →`
`upload-pages-artifact (dist) → deploy-pages`.

Routing is `HashRouter` and Vite `base` is `"./"`, together meaning: any repo path, refresh works,
no server rewrites. `public/404.html` also redirects a stray path back into the hash router.

### If it goes blank

| Symptom | Check |
| --- | --- |
| White page, nothing in the DOM | Pages source is a branch (see above), or `base` is absolute — `dist/index.html` must reference `./assets/…` |
| Works at the domain root, breaks under `/<repo>/` | `base: "./"` intact? Are public paths relative (no leading `/`) in `src/content/*`? |
| Deep link 404s | `HashRouter` still in `src/main.tsx`? `public/404.html` in `dist/`? |
| Images/videos 404 only in CI | `public/.nojekyll` present? `public/media/**` committed (`.gitignore` may exclude it)? |
| Player black, file "tiny" | Git LFS pointer → `git lfs install && git lfs pull` |
| One page broken, all routes blank | A content file throws at *module scope*: `npm run content`; add a guard like the one in `src/content/tutorials/index.ts` |
| Console error after deploy | Hard-reload: Pages caches `index.html` for ~10 minutes; hashed assets are safe |
