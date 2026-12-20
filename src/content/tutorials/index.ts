import type { Section, WrittenWork } from "../types";
import { parseMarkdown } from "@/lib/md";

/**
 * The tutorial series you are reading: one Markdown file per part.
 *
 * Adding a part is two edits — drop `part-07-….md` in this folder and add one line to
 * FILES. `npm run content` fails if a file is missing, unregistered, or stale, so the
 * list cannot drift.
 */
const FILES: { id: string; file: string; minutes: number }[] = [
  { id: "part-01", file: "part-01-overview.md", minutes: 11 },
  { id: "part-02", file: "part-02-scaffold.md", minutes: 16 },
  { id: "part-03", file: "part-03-content-as-data.md", minutes: 15 },
  { id: "part-04", file: "part-04-manuscript-from-word.md", minutes: 14 },
  { id: "part-05", file: "part-05-reader-ui.md", minutes: 17 },
  { id: "part-06", file: "part-06-deploy-and-extend.md", minutes: 19 },
  { id: "part-07", file: "part-07-publish-your-content.md", minutes: 28 },
  { id: "part-08", file: "part-08-learning-labs.md", minutes: 20 },
];

const SOURCES = import.meta.glob("./*.md", { query: "?raw", import: "default", eager: true }) as Record<
  string,
  string
>;

/**
 * A missing .md must not white-screen the site. Content errors are the one class of bug that
 * takes down every route at once, because this module runs before React mounts — so we report
 * loudly in the console and keep going. `node tools/check-content.mjs` (npm run content) is the
 * strict version, and it runs in CI.
 */
function toSection(entry: (typeof FILES)[number], n: number): Section {
  const src = SOURCES["./" + entry.file];
  if (!src) {
    console.error("[content] missing tutorial part: src/content/tutorials/" + entry.file);
    return {
      id: entry.id,
      kind: "chapter" as const,
      n,
      title: "Part " + n + " (content missing)",
      summary: entry.file + " was not found — see the console.",
      minutes: 1,
      blocks: [{ t: "callout", kind: "Warning", title: "File not found", body: [entry.file] }],
    };
  }
  const doc = parseMarkdown(src);
  const fallback = entry.file.replace(/^part-\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ");
  return {
    id: entry.id,
    kind: "chapter",
    n,
    title: doc.title || fallback,
    summary: doc.intro,
    minutes: entry.minutes,
    blocks: doc.blocks,
  };
}

export const buildThisSite: WrittenWork = {
  id: "build-this-site",
  kind: "course",
  eyebrow: "Tutorial series",
  title: "Build a Site Like This One",
  subtitle: "A multipart guide: content pipeline, reader, workbook, and free hosting on GitHub Pages",
  author: "Sean Wong",
  blurb:
    "How this site was built, part by part: the Vite and React scaffold, why every word lives "
    + "in JSON, the script that turns a Word manuscript into a readable book, the reader and "
    + "workbook UI that needs no server, and the GitHub Actions workflow that publishes it. "
    + "Includes the blank-page trap list, because it is always one of these.",
  tags: ["tutorial", "vite", "react", "github pages"],
  year: 2026,
  cover: "media/covers/build-this-site.svg",
  order: 2,
  sections: FILES.map((f, i) => toSection(f, i + 1)),
};
