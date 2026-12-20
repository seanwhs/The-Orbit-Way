# Part 2 · The scaffold: Vite, Tailwind, and an app shell that fails loudly

This part produces a running site with navigation, a theme, and an error boundary. No
content yet — content gets its own layer in Part 3, which is the decision that makes the
rest cheap.

## Create the project

```bash
npm create vite@latest orbit-site -- --template react-ts
cd orbit-site
npm i react-router-dom lucide-react clsx tailwind-merge class-variance-authority
npm i @tailwindcss/vite tailwindcss tw-animate-css
npm i @radix-ui/react-accordion @radix-ui/react-checkbox @radix-ui/react-label \
      @radix-ui/react-progress @radix-ui/react-scroll-area @radix-ui/react-separator \
      @radix-ui/react-slot @radix-ui/react-tabs
npmD=""
```

Pin the majors you start with. This site ships `"react": "19.1.0"` and exact Radix patch
versions plus npm `overrides` — so CI resolves the same tree six months from now instead of
discovering a breaking minor release the day you publish a new chapter.

::note · Why the overrides block matters
Radix packages each depend on React with a `^` range. Without a pin, a nested dependency can
pull a second React copy, and you get "Invalid hook call" only in production. The overrides
make one version win:

```json
{
  "overrides": {
    "react": "19.1.0",
    "react-dom": "19.1.0",
    "@radix-ui/react-use-controllable-state": "1.2.2"
  }
}
```
::

## `vite.config.ts`

Three things: a relative base, the React plugin, and the Tailwind v4 plugin. Tailwind v4 has
no `tailwind.config.js` and no PostCSS step — configuration lives in CSS.

```ts
import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// base "./" + HashRouter = works at any GitHub Pages repo path with no config
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: { target: "es2022" },
});
```

The alias is not cosmetic: `@/content/registry` survives a folder reshuffle, and a
`../../../` chain in a content file is how you end up with two copies of one book.

## Theme tokens in `src/index.css`

Design decisions belong in one CSS block so a chapter reader, a comic page and a form all
draw from the same values. The site's identity is four tokens and a type scale:

```css
@import "tailwindcss";
@import "tw-animate-css";

:root {
  --background: oklch(0.99 0.004 265);
  --foreground: oklch(0.21 0.02 265);
  --primary: oklch(0.52 0.17 268);      /* signal violet: actions, links, live state */
  --accent: oklch(0.72 0.15 268);       /* orbit glow: hover and focus */
  --muted: oklch(0.55 0.02 265);
  --border: oklch(0.9 0.01 265);
  --radius: 0.75rem;
  --font-sans: ui-sans-serif, system-ui, sans-serif;
  --font-serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  --font-mono: ui-monospace, "JetBrains Mono", "SFMono-Regular", Menlo, monospace;
}

@theme inline {
  --color-primary: var(--primary);
  --color-background: var(--background);
  /* …every token the components reference, mapped to the variable above */
}
```

Long-form prose uses `--font-serif` at `max-w-[68ch]`; anything shorter uses `--font-serif`'s
companion sans for labels and controls. Two faces, one rule: the thing you read is serif, the
thing you operate is sans.

## UI primitives: own them

`src/components/ui/*` holds small wrappers around Radix (button, card, tabs, accordion,
checkbox, progress, table…). They are *yours* — a fork of shadcn's output, checked into the
repository, editable without a registry round-trip. Nothing in a content file imports these:
pages and `src/ui/*` compose them.

```tsx
// src/lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
```

## App shell and routes

```tsx
// src/App.tsx (shape)
const routes = [
  { to: "/", label: "Home", el: <Home /> },
  { to: "/library", label: "Library", el: <Library /> },
  { to: "/read/:workId/:sectionId?", label: "Read", el: <Reader /> },
  { to: "/video/:workId", label: "Watch", el: <VideoPage /> },
  { to: "/comic/:workId", label: "Read", el: <ComicPage /> },
  { to: "/study", label: "Study", el: <Book /> },
  { to: "/chapter/:n", label: "Chapter", el: <ChapterPage /> },
  { to: "/workbook", label: "Workbook", el: <WorkbookPage /> },
  { to: "/reference", label: "Reference", el: <Reference /> },
  { to: "/doc/:workId", label: "File", el: <DocumentPage /> },
];
```

`App` is the shell (header, footer, scroll reset) — it holds no content. Page components are
adapters: read from the registry, hand the data to a renderer in `src/ui/`.

## An error boundary, because static hosting has no logs

A client-side app on Pages fails silently: white screen, nothing in your CI. Wrap the tree so
the reader sees what broke and can get home.

```tsx
// src/main.tsx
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

```tsx
// src/components/error-boundary.tsx (core)
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-xl p-8">
        <h1 className="text-xl font-semibold">This page stopped responding</h1>
        <p className="text-sm opacity-70">{this.state.error.message}</p>
        <button onClick={() => (window.location.hash = "#/")}>Back to the start</button>
      </div>
    );
  }
}
```

Show the message. On GitHub Pages the person staring at the failure is you, on a phone,
six weeks after the deploy.

## Accessibility and motion, set once

Skip link as the first focusable element; visible focus rings; landmarks (`header`, `nav`,
`main`, `footer`); headings nested (one `h1` per page). For motion, only animate `opacity` and
`transform`, and provide an escape hatch:

```bash
npm i motion
```

```tsx
import { MotionConfig } from "motion/react";

<MotionConfig reducedMotion="user">{children}</MotionConfig>
```

Page transitions fade the incoming article instead of sliding it, so scrolling position and
screen readers stay sane.

::check · Part 2 done when
- [ ] `npm run dev` renders a shell with working navigation at any window size
- [ ] `dist/index.html` references `./assets/…` (relative), verify with `npm run build`
- [ ] Focus is visible on every interactive element, and a skip link jumps to `#main`
- [ ] Breaking a render on purpose shows the error boundary, then you revert it
::

Next: Part 3 — content as data. The schema, the registry, and the reason a new chapter
should never require touching a component.
