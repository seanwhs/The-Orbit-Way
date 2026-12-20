import type { DocumentWork } from "./types";

/**
 * Downloadable files. These are the originals the site is generated from — keep them so a
 * reader offline, a printer, or a future migration still has the source of truth.
 */
export const documents: DocumentWork[] = [
  {
    id: "the-orbit-way-docx",
    kind: "document",
    title: "The Orbit Way",
    eyebrow: "Manuscript · Word",
    blurb:
      "The full Draft Edition manuscript as edited in Word: 25 chapters, six parts, every "
      + "figure and code sample. This is the file tools/extract_manuscript.py reads.",
    author: "Sean Wong",
    year: 2026,
    tags: ["book", "manuscript"],
    cover: "media/covers/the-orbit-way.webp",
    href: "documents/The_Orbit_Way.docx",
    format: "DOCX · 1.8 MB",
    note: "25 chapters · 6 parts",
  },
  {
    id: "companion-workbook-docx",
    kind: "document",
    title: "Companion Workbook",
    eyebrow: "Exercises · Word",
    blurb:
      "The printable workbook: four-question notes, reflections and an apply exercise for each "
      + "chapter. The interactive version lives at /study and saves to your browser.",
    author: "Sean Wong",
    year: 2026,
    tags: ["workbook", "printable"],
    href: "documents/The_Orbit_Way_Companion_Workbook.docx",
    format: "DOCX · 43 kB",
    note: "Print it, or use the site",
  },
];

export const getDocument = (id: string) => documents.find((d) => d.id === id);
