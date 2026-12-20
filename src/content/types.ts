/**
 * Content model for the Orbit Way companion site.
 *
 * Everything published on the site is described here. Adding a new book,
 * comic, video or tutorial means dropping files in `src/content/` and adding
 * one entry to `src/content/registry.ts` — no page code changes.
 */

/** A single renderable unit of prose. See src/ui/blocks.tsx. */
export type Block =
  | { t: "h2"; x: string }
  | { t: "h3"; x: string }
  | { t: "p"; x: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "code"; lang: string; x: string }
  | { t: "table"; header: string[]; rows: string[][] }
  | {
      t: "callout";
      kind: string;
      title?: string;
      body: string[];
      /** structured children (code, tables, lists) written inside a :::. */
      sub?: Block[];
    }
  | { t: "figure"; src: string; alt?: string; caption?: string }
  | { t: "quote"; x: string; who?: string };

/** One navigable page inside a work: a chapter, a tutorial part, a front-matter section. */
export type Section = {
  id: string;
  title: string;
  /** chapter | front | back — drives numbering and TOC grouping. */
  kind?: "chapter" | "front" | "back";
  n?: number;
  part?: number;
  /** one-line description shown in the contents list */
  summary?: string;
  minutes?: number;
  blocks: Block[];
};

export type Part = { idx: number; id: string; label: string; title: string; summary?: string };

/** Meta shared by every work type. */
export type WorkBase = {
  id: string;
  title: string;
  kind: WorkKind;
  blurb: string;
  author?: string;
  year?: number;
  tags?: string[];
  /** shown next to the title on cards and the work page */
  eyebrow?: string;
  /** optional artwork, relative to public/ (e.g. "media/covers/orbit-way.png") */
  cover?: string;
  /** free-form ordering weight; lower shows first */
  order?: number;
};

export type WorkKind = "book" | "course" | "comic" | "video" | "document";

/** Files offered for download on a written work's page. */
export type WorkFile = { label: string; href: string; note?: string };

/** Long-form text: a book, a course, a field guide. */
export type WrittenWork = WorkBase & {
  kind: "book" | "course";
  subtitle?: string;
  edition?: string;
  status?: "draft" | "released";
  /** manuscript JSON, imported statically */
  sections: Section[];
  parts?: Part[];
  /** extra files offered on the work page */
  files?: { label: string; href: string; note?: string }[];
  /** link study material by chapter number */
  studyRoute?: (n: number) => string;
};

/** A comic: pages are images with optional overlaid lettering. */
export type ComicWork = WorkBase & {
  kind: "comic";
  issueTitle?: string;
  credit?: string[];
  pages: {
    image: string;
    caption?: string;
    /** lettering drawn on top of the art, positions in % of the page */
    lines?: { text: string; type: "caption" | "speech" | "shout" | "thought"; x: number; y: number; w?: number }[];
  }[];
};

/** A video. File may live in public/ or on any absolute URL (Release asset, CDN). */
export type VideoWork = WorkBase & {
  kind: "video";
  file: string;
  poster?: string;
  /** seconds, if known — used for the card badge */
  duration?: number;
  /** absolute or repo-root-relative, e.g. "media/subtitles/orbit.vtt" */
  captions?: string;
  chapters?: VideoChapter[];
  related?: { label: string; to: string }[];
  meta?: { label: string; value: string }[];
};

/** A downloadable file (PDF/DOCX/EPUB) presented with a detail card. */
export type DocumentWork = WorkBase & {
  kind: "document";
  href: string;
  format: string;
  note?: string;
};

export type Work = WrittenWork | ComicWork | VideoWork | DocumentWork;

export const isWritten = (w: Work): w is WrittenWork => w.kind === "book" || w.kind === "course";
export const isComic = (w: Work): w is ComicWork => w.kind === "comic";
export const isVideo = (w: Work): w is VideoWork => w.kind === "video";
export const isDocument = (w: Work): w is DocumentWork => w.kind === "document";

export type VideoChapter = { at: number; title: string };
