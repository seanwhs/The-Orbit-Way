import raw from "./the-orbit-way.json";
import { chapters } from "@/lib/book";
import type { Block, Part, Section, WrittenWork } from "../types";

/**
 * The Orbit Way — full manuscript.
 *
 * Generated from public/documents/The_Orbit_Way.docx by tools/extract_manuscript.py:
 *
 *     python3 tools/extract_manuscript.py
 *
 * Do not hand-edit the JSON: change the .docx (or the tool) and regenerate, or your edits
 * vanish the next time the manuscript is refreshed.
 */
const sections = raw.sections as unknown as Section[];
const parts = raw.parts as unknown as Part[];

/** The Word cover page is a layout table, and the site has its own cover art. */
const isCoverBox = (b: Block) => b.t === "callout" && !b.title && b.body.length > 4;

const readable: Section[] = sections
  .filter((s) => s.id !== "title-page")
  .map((s) => ({ ...s, blocks: s.blocks.filter((b) => !isCoverBox(b)) }))
  .filter((s) => s.blocks.length > 0 || s.kind === "chapter")
  .map((s) => {
    if (s.kind !== "chapter") return s;
    const study = chapters.find((c) => c.n === s.n);
    // Keep the manuscript's own title (it is the full wording); use the workbook for the one-liner.
    return study ? { ...s, summary: study.fq.what } : s;
  });

export const orbitWay: WrittenWork = {
  id: "the-orbit-way",
  kind: "book",
  title: (raw.title as string) || "The Orbit Way",
  subtitle: raw.subtitle as string,
  author: raw.author as string || "Sean Wong",
  edition: raw.edition as string,
  status: "draft",
  year: 2026,
  blurb:
    "All 25 chapters of the Draft Edition, in the browser: the four-question walkthrough for "
    + "every concept, the Acme File scenes, the ledgers, the Rego policy, the figures. "
    + "Your place is saved locally, and each chapter links straight to its workbook.",
  tags: ["agentic AI", "architecture", "governance", "platform design"],
  cover: "media/covers/the-orbit-way.webp",
  order: 1,
  parts,
  sections: readable,
  files: [
    {
      label: "Manuscript (.docx)",
      href: "documents/The_Orbit_Way.docx",
      note: "The Word file this reader is generated from",
    },
    {
      label: "Companion Workbook (.docx)",
      href: "documents/The_Orbit_Way_Companion_Workbook.docx",
      note: "Printable exercises",
    },
  ],
  studyRoute: (n: number) => "/chapter/" + n,
};
