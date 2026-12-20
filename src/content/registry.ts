import type { Section, VideoWork, Work, WorkKind, WrittenWork } from "./types";
import { orbitWay } from "./books/the-orbit-way";
import { buildThisSite } from "./tutorials";
import { videos } from "./videos";
import { comics } from "./comics";
import { documents } from "./documents";

/**
 * The registry — every published work in one list. This is the extension point:
 *
 *   1. put content in src/content/<kind>/…   (JSON, Markdown, or a file in public/)
 *   2. import it here and add it to `works`
 *
 * /library, the nav, search, Home's rail and each detail page read from this file only.
 * No page component needs to change, and nothing needs a server.
 */
export const works: Work[] = [orbitWay, buildThisSite, ...videos, ...comics, ...documents];

export const KIND_LABEL: Record<WorkKind, string> = {
  book: "Book",
  course: "Series",
  video: "Video",
  comic: "Comic",
  document: "File",
};

export const KIND_NOTE: Record<WorkKind, string> = {
  book: "Long-form text, readable in place",
  course: "A multipart tutorial, one part per page",
  video: "Streams from this site — no third-party player",
  comic: "Pages with editable captions",
  document: "Downloadable originals",
};

export const worksOf = <K extends WorkKind>(kind: K) =>
  works.filter((w): w is Extract<Work, { kind: K }> => w.kind === kind);

export const getWork = (id?: string): Work | undefined =>
  id ? works.find((w) => w.id === id) : undefined;

export const writtenWorks = (): WrittenWork[] => works.filter((w): w is WrittenWork => "sections" in w);

export const videoWorks = (): VideoWork[] => works.filter((w): w is VideoWork => w.kind === "video");

/**
 * Resolve a public/ path for the browser.
 *
 * Returns a path relative to the current document, never a root-absolute one: the bundle is
 * built with vite `base: "./"` so it works at a domain root, under /any/repo/path/, and from
 * file://. A leading slash here is the classic "images 404 only on GitHub Pages" bug.
 */
export function asset(p?: string): string | undefined {
  if (!p) return undefined;
  if (/^(https?:|data:|blob:|mailto:)/.test(p)) return p;
  return p.replace(/^\.?\//, "");
}

/** Reading order inside a written work: front matter, chapters (in numbering order), back matter. */
const RANK: Record<NonNullable<Section["kind"]>, number> = { front: 0, chapter: 1, back: 2 };
export const orderedSections = (w: WrittenWork): Section[] =>
  [...w.sections].sort(
    (a, b) => (RANK[a.kind ?? "chapter"] ?? 1) - (RANK[b.kind ?? "chapter"] ?? 1) || (a.n ?? 0) - (b.n ?? 0)
  );

export const findSection = (w: WrittenWork, id?: string) => {
  const list = orderedSections(w);
  if (!id) return list[0];
  return list.find((s) => s.id === id) ?? list.find((s) => s.id.endsWith(id)) ?? undefined;
};

export const sectionIndex = (w: WrittenWork, id: string) => orderedSections(w).findIndex((s) => s.id === id);

/** A book's part, with its sections attached, for the table of contents. */
export function partsWithSections(w: WrittenWork) {
  const list = orderedSections(w);
  if (!w.parts?.length) {
    return [{ id: w.id, label: w.eyebrow ?? KIND_LABEL[w.kind], title: w.title, summary: undefined, sections: list }];
  }
  const loose = list.filter((s) => s.part == null || !w.parts!.some((p) => p.idx === s.part));
  const groups = w.parts.map((p) => ({ ...p, sections: list.filter((s) => s.part === p.idx) }));
  if (loose.length) groups.unshift({ idx: -1, id: "front", label: "Begin", title: "Before chapter one", sections: loose });
  return groups;
}

/** Word count and a rough reading time, computed once per work. */
export function sectionStats(s: Section) {
  let chars = 0;
  const eat = (t?: string) => {
    chars += (t || "").length;
  };
  for (const b of s.blocks) {
    if (b.t === "ul" || b.t === "ol") b.items.forEach(eat);
    else if (b.t === "table") {
      b.header.forEach(eat);
      b.rows.forEach((r) => r.forEach(eat));
    } else if (b.t === "callout") {
      eat(b.title);
      b.body.forEach(eat);
    } else if (b.t === "figure") eat(b.caption);
    else eat((b as { x: string }).x);
  }
  return { chars, minutes: s.minutes ?? Math.max(1, Math.round(chars / 1400)) };
}

export const workStats = (w: WrittenWork) => {
  const total = w.sections.reduce((a, s) => a + sectionStats(s).chars, 0);
  return {
    chars: total,
    minutes: Math.round(total / 1400),
    sections: w.sections.length,
    figures: w.sections.reduce((a, s) => a + s.blocks.filter((b) => b.t === "figure").length, 0),
  };
};
