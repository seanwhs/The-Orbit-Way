# Part 6 · Publish it, then grow it

## The workflow

`.github/workflows/deploy.yml` — Pages, not a bucket, so the whole pipeline is two official
actions:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci                      # needs package-lock.json committed
      - run: npm run content             # content checks before a build can waste time
      - run: npm run build               # tsc -b && vite build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then once, in the repository: **Settings → Pages → Build and deployment → Source: GitHub
Actions**. If it is set to "Deploy from a branch" instead, Pages serves the *source* `index.html`,
whose `<script src="/src/main.tsx">` is served as `text/plain` and refused by the browser: a blank
page that looks identical to a routing bug.

Two workflow details pay for themselves: `npm ci` with a committed lockfile (reproducible installs,
and `overrides` in `package.json` are what pin React 19 through Radix), and `concurrency` with
`cancel-in-progress` so pushing three fixes quickly doesn't interleave three deployments.

## Check it works before trusting it

```bash
npm run build
python3 -m http.server 8080 --directory dist   # serve dist/, not the repo root
```

Then confirm four things at `http://localhost:8080/`:

- [ ] the home page renders
- [ ] clicking Library / Read / Study / Workbook / Reference changes the route and the content
- [ ] refreshing on a deep route (`#/read/the-orbit-way/chapter-8`) still renders
- [ ] browser Back goes where you expect

If any fail locally, they fail on Pages. `tools/smoke.mjs` does this with Playwright for you,
including the 11 routes a manual click-through misses.

## Trap list

The five ways a GitHub Pages deployment goes blank, most common first:

| # | Trap | Why it looks like a routing bug |
| --- | --- | --- |
| 1 | Pages source is a branch | It serves the *source* `index.html`, whose `/src/main.tsx` arrives as `text/plain` and is refused as a module. Fix: Source = GitHub Actions. |
| 2 | Absolute `base` | Vite emits `/assets/…` while the site lives under `/repo-name/`, so every asset 404s on the first click. Fix: `base: "./"`. |
| 3 | `BrowserRouter` without a rewrite | Deep links hit GitHub's own 404 page, though in-app clicks still work. Fix: `HashRouter`, or a `404.html` that redirects. |
| 4 | One bad content file | `import.meta.glob` runs registry modules eagerly, so a missing Markdown file that throws there kills every route at once. Fix: degrade plus `npm run content` in CI. |
| 5 | Media as an LFS pointer | Clone without git-lfs installed and `x.mp4` checks out as 133 bytes of text; the player shows nothing. Fix: `git lfs install` before cloning, or keep media out of git. |

Add `.nojekyll`. It is zero cost and skips Jekyll processing on Pages, which otherwise silently
drops files and directories starting with an underscore.

## Custom domain (optional)

Add `public/CNAME` with the hostname, point a `CNAME` record at `<user>.github.io`, tick **Enforce
HTTPS**. Nothing else changes: `base: "./"` and hash routes work at the apex of a domain too.

## How big is it, honestly

| Payload | Size | Notes |
| --- | --- | --- |
| `index.html` | 0.5 kB | |
| CSS | 60 kB | Tailwind v4, utilities in use only |
| JS | 597 kB · 190 kB gzip | the whole bundle, content included |
| Book + tutorial JSON (inlined in JS) | 197 kB | 221,919 + 27,319 characters |
| Figures (25) | 1.9 MB | PNG from .docx; convert to WebP/AVIF to go ~4× smaller |
| Covers / posters (4) | 927 kB | WebP |
| Videos (2) | 50 MB | the reason to read the next section |

No route needs all of it, and none of it is blocking: the first paint waits on 190 kB gzip of
JavaScript. Splitting per-work bundles with dynamic imports would be the next real gain; a long-term
cache of `dist/` costs nothing because the JS filenames are content-hashed.

## Hosting video without regret

The two films here are 9.5 MB and 43 MB, committed under `public/media/videos/`. They work in the
dev server, on Pages, and offline. But video in git is a trade, not a best practice:

- **Repository size** — those 52 MB live in history forever. `git clone` pays for it even when nobody
  watches a video. One revision per upload, and history grows monotonically.
- **100 MB per file** — GitHub's hard block is above that; a rough 50 MB is the point where CI and
  clones start to feel it.
- **Git LFS** — tracked via `.gitattributes` (`*.mp4 filter=lfs diff=lfs merge=lfs -text`). History
  stays small (objects move to a media store). Cost: LFS must be installed on the cloning machine,
  and free storage/bandwidth is limited (check current quotas before you rely on it). Without LFS on
  the checkout, the working tree contains *pointer files* and your player shows nothing.
- **External, and best for video** — GitHub Release assets, Cloudflare R2, S3, or a peer's host.
  Then use the absolute URL in the registry — `video.file = "https://…"`, and the `VideoPlayer` needs
  no changes. Caveat: the origin must serve byte-range requests (`Accept-Ranges: bytes`) or the
  timeline cannot scrub.

Either way the player already handles the honest failure: a missing file gets an on-screen
explanation instead of a black box.

## Adding content, three recipes

**A book.**

```bash
python3 tools/extract_manuscript.py --id second-book --docx public/documents/second-book.docx
```

Write `src/content/books/second-book.ts` (see Part 4), add it to `works` in
`src/content/registry.ts`, push. `/library` lists it; `/read/second-book/<section>` works; search
indexes it. No page component changes.

**A comic.** Create `public/media/comics/<id>/page-01.webp` … and add an entry in
`src/content/comics.ts` — `pages: [{ image, caption, lines: [{ text, type, x, y }] }]`. Captions and
balloons are data, so lettering is editable and searchable. `/library/<id>` renders the viewer:
arrow keys, dots, fit-width toggle.

**A video.** Put the file in `public/media/videos/` (or host it), add an entry in
`src/content/videos.ts` with `file`, `poster`, `duration` and optional `chapters`. Chapters are just
`{ at: 30, title: "The gateway decides" }` — clickable timestamps that seek the player.

**A tutorial part.** Drop `src/content/tutorials/part-07-<topic>.md`, add one line to `FILES` in
`src/content/tutorials/index.ts`. That's it — `?raw` imports and the Markdown parser do the rest.

## Editorial loop

```bash
git switch -c docs/part-7
# write md, or edit the .docx and re-run the extractor
npm run content          # registry, ids, links, figures
npm run build
node tools/smoke.mjs     # routes + content asserts against dist/
git push -u origin HEAD  # Actions deploys; PR preview URL from the workflow if you add one
```

## What this architecture is for

The site has no accounts, no database, no server: no secrets to leak, nothing to patch tonight, and
it will still work when the hosting bill goes unpaid. Reader data — answers, progress, place — is
yours in localStorage, exportable, deletable, and never seen by anyone.

A manuscript in Word, an exported video, a comic, and a git push are the entire publishing
pipeline. That is the argument of the book, applied to a website: propose, approve, record. The
ledger here is a commit history, the human in the loop is you, and the guardrail is
`tools/check-content.mjs` standing between a typo and your readers.

::check · Ship checklist
- [ ] `package-lock.json` committed, `npm ci` green
- [ ] `npm run content` green (unique ids, resolvable links, figures exist)
- [ ] Pages source is **GitHub Actions**, workflow shows a green `deploy` job
- [ ] Live URL: home, every nav item, one deep link refreshed, Back/Forward, and search results
- [ ] Console clean on `#/read/the-orbit-way/chapter-8`; figures show up, no 404s in Network
- [ ] `404.html` and `.nojekyll` present in `dist/`
- [ ] Videos play on a phone, or `public/media/videos/README.md` says where they live
::