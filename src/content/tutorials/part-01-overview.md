# Part 1 · What we are building, and why it costs nothing to run

You are going to build the site you are reading this on: a static, fully client-side
companion site for a book (or a course, or a comic shelf, or a video library). It runs
without a server, stores reader progress in the browser, ships every page you publish as
plain JSON or Markdown, and deploys to GitHub Pages for free.

Nothing in this tutorial needs a cloud account, a database, a CDN, or a build server
beyond GitHub Actions.

## The requirements the design answers

The site had six hard-ish constraints. They explain every choice below, and they are
worth writing down before you open an editor:

1. **Read the whole book on the site** — not a summary. 25 chapters, tables, code, figures.
2. **Let readers do the workbook** — text areas, quizzes, progress, and an export they can
   keep. All of it private to their browser.
3. **Host more than text** — videos and comics, not just prose.
4. **Let someone else add a volume later** without touching page components.
5. **Free hosting, one command to publish**, works on a phone for emergencies.
6. **No build-time secrets, no server code, no database.** A static bundle only.

## The architecture

```text
src/
  content/        what the site says  (JSON + Markdown, no JSX here)
    books/        one JSON per written work (the manuscript)
    tutorials/    one Markdown file per tutorial part
    comics/       one JSON per comic
    registry.ts   the single list of everything published
  ui/             how it looks  (the manuscript renderer, player, viewer)
  pages/          routes  (thin: they compose ui + content)
  lib/            behaviour  (storage, search, utils)
public/           files served verbatim  (documents, media, covers)
```

The rule that keeps this maintainable: **content never imports UI, and pages never
contain prose.** Content files are data. Page components are wiring. The renderer is the
only place that knows what a `callout` block looks like.

::note · Why JSON instead of MDX or a CMS
MDX is pleasant to write and miserable to query: you cannot build a table of contents,
a search index, or a "next chapter" link out of an opaque component tree without a build
step and a plugin. The block schema in `src/content/types.ts` is boring and inspectable —
you can `jq` it, diff it, generate it from a Word file, or hand-edit it. A CMS costs an
operational surface; the git history is already a CMS with versioning, review, rollback.
::

## The stack, and what each piece is for

| Piece | Version used here | What it buys you |
| --- | --- | --- |
| Vite | 7 | dev server, production bundle, `base` path control |
| React | 19 | the only runtime |
| TypeScript | 5.8 | content validated at build time, not in production |
| Tailwind CSS | 4 | utility styling, single `src/index.css` design layer |
| shadcn/ui + Radix | 418e491c | accessible dialogs, tabs, accordions you own as source |
| React Router | 7 | `HashRouter` for path-free routing |
| lucide-react | 0.525 | icons, tree-shaken |

React 19 and Radix are pinned deliberately: `overrides` in `package.json` forces one React
version through the whole tree, because two copies of React is the classic "white page on
GitHub Pages but fine locally" bug.

## Routing: hash or path?

GitHub Pages serves whatever files exist in your branch and will not rewrite a deep URL
back to `index.html`. So a path-based route like `/learn/part-2` is a 404 on refresh,
because no `learn/part-2/index.html` was ever produced.

There are two honest fixes:

1. **Use `HashRouter`** — the route lives after `#`, the server only ever sees one URL.
   Refresh, back-button and bookmarking all work. Ugly URL, zero infrastructure.
2. Use `BrowserRouter` and commit a copy of `dist/index.html` to `404.html`. GitHub Pages
   serves that file for unknown paths and the router recovers. Nicer URLs, one fragile
   step (the copy must be regenerated on every build, and it must use absolute asset
   paths — see Part 5's trap list).

This site uses `HashRouter`:

```tsx
// src/main.tsx
import { HashRouter } from "react-router-dom";

root.render(
  <StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <Providers>
          <App />
        </Providers>
      </HashRouter>
    </ErrorBoundary>
  </StrictMode>
);
```

## The `base` decision that breaks most first deployments

Vite emits absolute asset URLs (`/assets/index-abc.js`) by default. On a GitHub *project*
page the site lives under `/<repo>/`, so the browser asks for
`https://<user>.github.io/assets/index-abc.js` — the wrong place — gets GitHub's 404 page
body with a 200-ish response, and React never mounts. A blank page, every link dead.

Fix it with a relative base, which works identically at a domain root and under a
sub-directory:

```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  // "./" makes asset URLs relative to index.html, so /any/repo/path/ works
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
```

Do not hard-code `base: "/my-repo/"` unless you also rename the repository, change the
Pages source, or add a custom domain — three ways to get the blank page back.

### Do it now

- [ ] Create the repository and clone it empty: `git init -b main`
- [ ] Add `vite.config.ts` with `base: "./"` and the `@` alias
- [ ] Decide hash or path routing now — it changes your deploy step later

Next: Part 2 scaffolds the project, wires Tailwind v4 and shadcn/ui, and gets a real
render on screen with one command.
