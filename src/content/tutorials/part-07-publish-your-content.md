# Part 7 · Publish your own documents, books, comics and videos

**Status:** Parts 1–6 established the app, content model, readers and deployment pipeline | **Active:** add real library items without changing page components | **Next:** validate, commit and publish from GitHub.

This part is a hands-on publishing manual. The key idea is that the site is a catalogue, not a file browser: a media file becomes visible only after its metadata is registered. Keep that separation and the existing Library, search, detail pages and readers pick up the new item automatically.

## 7.1 Understand the publishing pipeline

A simple analogy: `public/` is the storeroom; `src/content/` is the catalogue card; `registry.ts` is the master catalogue. Uploading a file to the storeroom alone does not put it on a shelf.

```text
Original file / artwork / video
             |
             v
     public/ (static assets) ----+
                                 |
Metadata in src/content/*.ts ----+--> registry.ts --> Library / search / detail view
                                 |
                                 +--> npm run content --> Vite build --> GitHub Pages
```

The current project uses React 19, TypeScript 5.8, Vite 7, React Router's `HashRouter`, and static files. There is no upload form or server-side database. To publish content, add the asset to Git, add its typed metadata, run validation, then push. This is deliberate: a static site is inexpensive and auditable, but editing the public catalogue requires a Git commit.

### The Target

Know which directory owns each kind of content.

### The Concept

- `public/` contains files copied as-is into the production build. Paths in metadata are relative to `public/`.
- `src/content/` contains typed metadata and the registry. It is compiled into the app.
- `src/content/types.ts` defines the contract. The `kind` field selects the correct renderer.
- `src/content/registry.ts` combines the content modules. Pages consume this registry rather than importing each book or video themselves.

### The Implementation

The existing union in `src/content/types.ts` is the authoritative model:

```ts
export type WorkKind = "book" | "course" | "comic" | "video" | "document";

export type WorkBase = {
  id: string;
  title: string;
  kind: WorkKind;
  blurb: string;
  author?: string;
  year?: number;
  tags?: string[];
  eyebrow?: string;
  cover?: string;
  order?: number;
};

export type DocumentWork = WorkBase & {
  kind: "document";
  href: string;
  format: string;
  note?: string;
};

export type VideoWork = WorkBase & {
  kind: "video";
  file: string;
  poster?: string;
  duration?: number;
  captions?: string;
  chapters?: { at: number; title: string }[];
  related?: { label: string; to: string }[];
  meta?: { label: string; value: string }[];
};

export type ComicWork = WorkBase & {
  kind: "comic";
  issueTitle?: string;
  credit?: string[];
  pages: {
    image: string;
    caption?: string;
    lines?: {
      text: string;
      type: "caption" | "speech" | "shout" | "thought";
      x: number;
      y: number;
      w?: number;
    }[];
  }[];
};
```

A written book is a `WrittenWork`: it has `sections`, and each section contains renderable `Block` values. The full definitions remain in `src/content/types.ts`; read that file before inventing a new field.

### The Verification

```bash
npm run content
```

The command should finish with `0 error(s)`. Warnings are printed separately. A missing asset referenced by a book figure is a hard failure; some non-book media reference checks are warnings, so also inspect the actual path and test the page in the browser.

## 7.2 Add a downloadable document (PDF, DOCX or EPUB)

### The Target

Add one downloadable file and make it appear in the Library.

### The Concept

A document is not parsed into a reader. It is a downloadable original described by `DocumentWork`. Store the binary under `public/documents/`, then register its relative path in `src/content/documents.ts`. Do not put a machine-specific absolute filesystem path in the app.

### The Implementation

1. Copy your file into `public/documents/`. Example:

```text
public/
  documents/
    getting-started-guide.pdf
```

2. Add this object to the array in `src/content/documents.ts`:

```ts
{
  id: "getting-started-guide-pdf",
  kind: "document",
  title: "Getting Started Guide",
  eyebrow: "Guide · PDF",
  blurb: "A printable introduction to the project, its terminology and the recommended workflow.",
  author: "Your Name",
  year: 2026,
  tags: ["guide", "onboarding", "pdf"],
  href: "documents/getting-started-guide.pdf",
  format: "PDF",
  note: "12 pages · 840 kB",
  order: 30,
},
```

The `id` must be unique across the whole library. Use lowercase kebab-case. The `href` is relative to `public/`, so it deliberately does not begin with `/public/` or `/`.

3. Keep the original source file in the repository if you want it versioned and downloadable. For a 100-page PDF or a large archive, consider whether it belongs in a GitHub Release instead of the site bundle.

### The Verification

```bash
npm run content
npm run build
```

Run `npm run dev`, open `http://localhost:5173/#/library`, search for “Getting Started Guide”, open its card and test the download. If it is missing, check that the object is inside the exported `documents` array and that `registry.ts` still spreads `...documents`.

Common mistakes: wrong case in the filename (GitHub Pages is case-sensitive), using `public/documents/...` in `href`, forgetting `kind: "document"`, or reusing an existing ID.

## 7.3 Add a readable book

### The Target

Publish a book as a navigable, searchable, in-browser work with chapters and figures.

### The Concept

A book is different from a downloadable document. The site reader needs structured sections and blocks. The project's established authoring route is a Word manuscript (`.docx`) converted by `tools/extract_manuscript.py` into JSON. The JSON is generated output; the DOCX is the editing source. Do not hand-edit generated JSON because the next extraction overwrites it.

The extractor preserves headings, paragraphs, lists, tables, callouts, code samples and embedded images. It writes figures to `public/media/books/<book-id>/` and a JSON manifest to `src/content/books/<book-id>.json`.

### The Implementation

1. Add the manuscript and keep its filename simple:

```text
public/documents/field-notes.docx
```

2. Install the one Python dependency used by the extractor:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install python-docx
```

On Windows PowerShell, activate with `.venv\Scripts\Activate.ps1`.

3. Run the extractor with a stable ID and explicit metadata:

```bash
python3 tools/extract_manuscript.py \
  --id field-notes \
  --docx public/documents/field-notes.docx \
  --title "Field Notes" \
  --subtitle "A practical guide to the subject" \
  --author "Your Name" \
  --edition "First Edition" \
  --kind book
```

The output is:

```text
src/content/books/field-notes.json
public/media/books/field-notes/fig-01.png
public/media/books/field-notes/figures.json
```

4. Create `src/content/books/field-notes.ts`:

```ts
import raw from "./field-notes.json";
import type { Part, Section, WrittenWork } from "../types";

const sections = raw.sections as unknown as Section[];
const parts = raw.parts as unknown as Part[];

export const fieldNotes: WrittenWork = {
  id: "field-notes",
  kind: "book",
  title: raw.title as string,
  subtitle: raw.subtitle as string,
  author: raw.author as string,
  edition: raw.edition as string,
  status: "released",
  year: 2026,
  blurb: "A structured, in-browser edition of Field Notes, with chapters, figures and searchable text.",
  tags: ["field guide", "reference"],
  cover: "media/covers/field-notes.webp",
  order: 3,
  parts,
  sections,
  files: [
    {
      label: "Download manuscript (.docx)",
      href: "documents/field-notes.docx",
      note: "Editable original manuscript",
    },
  ],
};
```

5. Add a cover image at `public/media/covers/field-notes.webp`. If you do not have artwork yet, omit the `cover` property rather than pointing at a nonexistent file.

6. Register the book in `src/content/registry.ts`. Add the import with the other content imports:

```ts
import { fieldNotes } from "./books/field-notes";
```

Then include it in the `works` array:

```ts
export const works: Work[] = [
  orbitWay,
  fieldNotes,
  buildThisSite,
  ...videos,
  ...comics,
  ...documents,
];
```

The existing `works` list is the one source used by Library and search. Do not create a new page or modify `Library.tsx` for an ordinary book.

7. Commit the DOCX, generated JSON, figure directory, cover and TypeScript wrapper together. This keeps the source and published derivative in sync.

### The Verification

```bash
python3 tools/extract_manuscript.py --id field-notes --docx public/documents/field-notes.docx --title "Field Notes" --subtitle "A practical guide to the subject" --author "Your Name" --edition "First Edition" --kind book
npm run content
npm run build
```

Then open `http://localhost:5173/#/library`, select Field Notes, open several sections, and search for a phrase that appears in the manuscript. Check every figure. Confirm the DOCX download works.

The validator checks JSON structure, unique section IDs, known block types, figure paths, part references and chapter consistency. If extraction reports zero figures but your manuscript contains images, check that images are embedded in the Word document rather than linked externally.

## 7.4 Add a comic

### The Target

Add a multi-page comic with captions and editable speech lettering.

### The Concept

The art is stored as page images, while captions and lettering remain metadata. This is better than baking every speech bubble into the image: the text can be corrected, searched and read by assistive technology, and the viewer can reposition or restyle it consistently.

Page image paths are relative to `public/`. Coordinates `x`, `y` and optional `w` are percentages, not pixels. Keep each value between 0 and 100 (and ensure the bubble remains inside the art).

### The Implementation

1. Add optimized page images:

```text
public/media/comics/first-contact/
  page-01.webp
  page-02.webp
  page-03.webp
```

Use WebP or appropriately compressed PNG/JPEG. Keep the page aspect ratios consistent within an issue.

2. Add the following complete entry to the array in `src/content/comics.ts`:

```ts
{
  id: "first-contact",
  kind: "comic",
  title: "First Contact",
  issueTitle: "Issue 1 · The Signal",
  eyebrow: "Comic · 3 pages",
  blurb: "A three-page introduction to the story.",
  author: "Your Name",
  credit: ["Story and art by Your Name"],
  year: 2026,
  tags: ["science fiction", "comic"],
  cover: "media/comics/first-contact/page-01.webp",
  order: 31,
  pages: [
    {
      image: "media/comics/first-contact/page-01.webp",
      caption: "A signal appears on the monitoring console.",
      lines: [
        { text: "We have a signal.", type: "speech", x: 62, y: 18, w: 30 },
        { text: "An unknown source. No reply yet.", type: "caption", x: 5, y: 86, w: 90 },
      ],
    },
    {
      image: "media/comics/first-contact/page-02.webp",
      caption: "The team decides to answer.",
      lines: [
        { text: "Send a narrow-band reply.", type: "speech", x: 12, y: 22, w: 42 },
        { text: "TRANSMITTING", type: "shout", x: 55, y: 72, w: 38 },
      ],
    },
    {
      image: "media/comics/first-contact/page-03.webp",
      caption: "A response arrives.",
      lines: [
        { text: "It answered.", type: "thought", x: 55, y: 20, w: 35 },
      ],
    },
  ],
},
```

No new import is needed in `registry.ts`: it already spreads `...comics`. Keep the object inside `export const comics: ComicWork[]`.

### The Verification

```bash
npm run content
npm run build
```

Open `http://localhost:5173/#/library/first-contact`. Test next/previous page controls, thumbnail navigation, keyboard arrows and mobile swipe. Verify each caption describes the right image and that lettering is legible at phone width.

If the artwork is missing, check the exact relative path and capitalization. If lettering is clipped, adjust its percentage coordinates and width; do not fix it by editing the global viewer unless the viewer itself is broken.

## 7.5 Add a video

### The Target

Publish a playable video with a poster, optional captions, chapters and related links.

### The Concept

The video player accepts either a path under `public/` or an absolute HTTPS URL. A poster is a still image shown before playback. Captions are WebVTT subtitles. Chapters are timestamps that seek the player.

Small videos are convenient to keep in Git. Large video files make every clone and historical checkout heavier because Git stores each version in repository history. GitHub blocks individual files over 100 MB. For larger or frequently updated media, use a release asset or object storage/CDN that supports HTTP byte ranges (`Accept-Ranges: bytes`) so scrubbing works.

### The Implementation

1. For a small file, add:

```text
public/media/videos/first-contact.mp4
public/media/covers/first-contact-poster.webp
public/media/subtitles/first-contact.en.vtt
```

2. A complete WebVTT example for `public/media/subtitles/first-contact.en.vtt`:

```vtt
WEBVTT

00:00:00.000 --> 00:00:03.500
A signal appears on the monitoring console.

00:00:03.500 --> 00:00:07.000
The team prepares a narrow-band response.

00:00:07.000 --> 00:00:10.000
A reply arrives.
```

3. Add an entry to `src/content/videos.ts`:

```ts
{
  id: "first-contact-film",
  kind: "video",
  title: "First Contact — The Film",
  eyebrow: "Short film",
  blurb: "A ten-minute introduction to the First Contact story.",
  author: "Your Name",
  year: 2026,
  tags: ["film", "science fiction"],
  file: "media/videos/first-contact.mp4",
  poster: "media/covers/first-contact-poster.webp",
  captions: "media/subtitles/first-contact.en.vtt",
  duration: 600,
  order: 32,
  chapters: [
    { at: 0, title: "The signal" },
    { at: 180, title: "The decision" },
    { at: 420, title: "The response" },
  ],
  related: [
    { label: "Read the companion story", to: "/library/first-contact" },
    { label: "Browse the library", to: "/library" },
  ],
  meta: [
    { label: "Length", value: "10 min" },
    { label: "Format", value: "MP4" },
    { label: "Captions", value: "English" },
  ],
},
```

No registry change is needed because `registry.ts` already spreads `...videos`. `duration` and chapter `at` values are seconds. Ensure the chapter timestamps are within the actual duration.

4. For an externally hosted file, change only the `file` value to its full HTTPS URL. The origin must permit browser playback and byte-range requests. Keep the poster and captions paths local if desired.

### The Verification

```bash
npm run content
npm run build
```

Open `http://localhost:5173/#/library/first-contact-film`. Check playback, pause/resume, seeking, chapter links, poster and captions. Test on a phone and on a slower connection.

If the video is a tiny text file rather than playable media, Git LFS may have checked out a pointer instead of the actual object. Run `file public/media/videos/first-contact.mp4` and inspect the first line; a real MP4 is binary, not text beginning `version https://git-lfs.github.com/spec/v1`.

## 7.6 Keep media manageable in Git

### The Target

Choose a storage approach before adding a large collection of videos or page scans.

### The Concept

Git is excellent for source code and small assets; it is not automatically a media streaming service. A file committed to Git remains in history even after deletion. Removing a 400 MB video in a later commit does not make earlier clones smaller.

### The Implementation

Use these practical rules:

- Keep small PDFs, covers, comic pages and short clips in `public/` when the total repository remains reasonable.
- Compress images before committing. Prefer WebP for photographic art and SVG for simple vector covers.
- For large media, use GitHub Release assets or object storage such as Cloudflare R2 / Amazon S3 and store the resulting HTTPS URL in the content metadata.
- Git LFS is an option when you deliberately want media versioned with the repository. Enable LFS before pushing large objects, install it on every machine that clones the repository, and check current storage/bandwidth quotas.

Useful inspection commands:

```bash
du -sh .git public
find public -type f -size +20M -print
git log --all --stat -- public/media/videos
```

Do not commit API keys, storage credentials or signed upload secrets to a public repository. This static site does not need secrets to display public assets.

### The Verification

Before pushing, check the largest files and confirm the video origin supports range requests. For a hosted URL, inspect its response headers with your provider's dashboard or:

```bash
curl -I "https://media.example.com/first-contact.mp4"
```

Look for `Accept-Ranges: bytes` and a suitable content type. CORS and provider policies can also affect browser playback.

## 7.7 Publish the site with GitHub Pages

### The Target

Push the project to a GitHub repository and let GitHub Actions build and publish it.

### The Concept

GitHub Pages serves the compiled static output; it does not run Node or compile TypeScript in the visitor's browser. The workflow checks out your source, installs the exact lockfile dependencies, validates content, builds `dist/`, uploads that folder as a Pages artifact and deploys it.

Two existing project choices make repository subpaths work:

- `vite.config.ts` uses `base: "./"` so generated asset URLs are relative.
- `src/main.tsx` uses `HashRouter`, so routes live after `#` and do not require server rewrite rules.

### The Implementation

1. Create an empty repository on GitHub, for example `my-orbit-library`. Do not initialize it with a README if you already have this project locally.

2. From the project root, confirm your branch and commit:

```bash
git status
git switch -c main
git add -A
git commit -m "Prepare Orbit Way library for GitHub Pages"
```

If `main` already exists, `git switch main` instead of creating it.

3. Add the remote and push. Replace the URL with your repository's actual URL:

```bash
git remote add origin https://github.com/YOUR-USERNAME/my-orbit-library.git
git push -u origin main
```

If `origin` already exists, inspect it with `git remote -v` and update it using `git remote set-url origin https://github.com/YOUR-USERNAME/my-orbit-library.git`.

4. In GitHub, open **Settings → Pages → Build and deployment → Source**, then choose **GitHub Actions**. Do not choose “Deploy from a branch”; that would publish the source tree rather than Vite's compiled `dist/` output.

5. The repository already contains `.github/workflows/deploy.yml`. It runs on pushes to `main` and manual dispatch. Its essential build and deploy jobs are:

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
      - run: npm ci
      - run: npm run content
      - run: npm run build
      - run: npm run smoke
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

The workflow file in the repository is the source of truth; keep its full contents intact.

6. Open the **Actions** tab. Wait for both `build` and `deploy` jobs to finish successfully. Pages will show the published URL under **Settings → Pages**. For a project repository it is normally `https://YOUR-USERNAME.github.io/my-orbit-library/`.

7. Every future content change follows the same loop:

```bash
npm run content
npm run build
npm run smoke
git add -A
git commit -m "Add new library content"
git push
```

### The Verification

Test the live URL on desktop and mobile:

- Home page loads and the browser console has no uncaught errors.
- Library shows the new content and search finds its title.
- Every document download works.
- Book sections and figures load.
- Comic pages and lettering render.
- Video playback and captions work.
- Refresh a deep link such as `/#/library/first-contact-film`; it should remain in the app.
- Browser Back and Forward work.
- The workflow's deploy job is green.

If the site is blank, check these in order: Pages source is **GitHub Actions**; the workflow deployed `dist/`; `base` remains `"./"`; the app still uses `HashRouter`; asset paths match exact case; and the browser Network panel has no 404s.

## Deep Dive & Reference

### Which module should I edit?

| Content type | Asset location | Metadata location | Reader experience |
| --- | --- | --- | --- |
| Downloadable document | `public/documents/` | `src/content/documents.ts` | Download |
| Readable book | `public/documents/` for DOCX; generated figures under `public/media/books/<id>/` | `src/content/books/<id>.ts` plus generated JSON; import in `registry.ts` | In-browser chapters |
| Comic | `public/media/comics/<id>/` | `src/content/comics.ts` | Page viewer |
| Video | `public/media/videos/` or external HTTPS host | `src/content/videos.ts` | Video player |
| Tutorial part | None unless it has assets | `src/content/tutorials/<part>.md` and `src/content/tutorials/index.ts` | Course reader |

### The IDs and paths rules

1. IDs are globally unique, lowercase kebab-case, and stable after publication because reader progress and links can refer to them.
2. All local asset paths are relative to `public/`; do not prefix with `/` or `public/`.
3. Match filename capitalization exactly. A path that works on a case-insensitive laptop may fail on Linux hosting.
4. Keep `registry.ts` as the central list. Documents, comics and videos are already spread into it; a new book requires an explicit import and array entry.
5. Run `npm run content` before every build. It is a fast publishing gate, not a substitute for opening the content in a browser.
6. Commit source manuscripts and generated outputs together so a clean clone builds without needing the author's workstation.

### Commands at a glance

```bash
npm ci                 # install exactly what package-lock.json records
npm run dev            # local development server
npm run content        # validate ids, manuscript, figures, paths and tutorial files
npm run build          # TypeScript check + production Vite build
npm run smoke          # smoke-test built routes and content
npm run check          # content + build + smoke in sequence
npm run manuscript     # regenerate the default Orbit Way manuscript from DOCX
```

### Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Item does not appear in Library | Metadata object not exported or module not in registry | Check the exported array and `registry.ts` |
| Cover or page is broken | Incorrect relative path or filename case | Compare metadata to exact path under `public/` |
| Book extraction fails | `python-docx` missing or source DOCX path wrong | Activate venv, install dependency, verify the file |
| New book has no chapters | Manuscript heading styles do not match extractor expectations | Use Word Heading styles and inspect generated JSON |
| Comic lettering is off-page | Percentage coordinates are wrong | Adjust `x`, `y`, `w` against page dimensions |
| Video won't scrub | Host does not support byte ranges | Move to a compatible origin or use local MP4 |
| Video is a tiny text file | Git LFS pointer checked out without LFS | Install Git LFS and fetch the object |
| Pages is blank | Branch deployment, absolute asset paths or wrong router | Use Actions source, relative base and HashRouter |
| Workflow cannot run `npm ci` | Lockfile not committed or out of sync | Run `npm install`, commit updated lockfile |

**Milestone complete:** you can now add all four library formats, validate them locally, and publish the same repository through GitHub Pages. The content pipeline is intentionally data-driven: ordinary publishing work should not require a new React page.
