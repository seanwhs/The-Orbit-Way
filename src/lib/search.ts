import { works } from "@/content/registry";
import type { Work, WrittenWork } from "@/content/types";
import { blocksToText } from "@/lib/md";

/**
 * Client-side search over the whole library.
 *
 * Built lazily once, then cached: the whole book is ~220k characters, which is nothing to a
 * browser and everything to a network round-trip. Search never leaves the page.
 */

export type Hit = {
  workId: string;
  workTitle: string;
  kind: Work["kind"];
  sectionId?: string;
  title: string;
  snippet: string;
  score: number;
};

type Entry = {
  workId: string;
  workTitle: string;
  kind: Work["kind"];
  sectionId?: string;
  title: string;
  text: string;
  lower: string;
};

let index: Entry[] | null = null;

function sectionText(w: WrittenWork) {
  return w.sections.map((s) => ({ s, text: blocksToText(s.blocks) }));
}

export function buildIndex(): Entry[] {
  if (index) return index;
  const out: Entry[] = [];
  for (const w of works) {
    if ("sections" in w) {
      for (const { s, text } of sectionText(w)) {
        out.push({
          workId: w.id,
          workTitle: w.title,
          kind: w.kind,
          sectionId: s.id,
          title: s.title,
          text,
          lower: (w.title + " " + s.title + " " + text).toLowerCase(),
        });
      }
      out.push({
        workId: w.id,
        workTitle: w.title,
        kind: w.kind,
        title: w.title,
        text: w.blurb,
        lower: (w.title + " " + (w.subtitle || "") + " " + w.blurb).toLowerCase(),
      });
    } else {
      const blurb = "blurb" in w ? w.blurb : "";
      const more = w.kind === "comic" ? w.pages.map((p) => (p.caption || "") + " " + (p.lines || []).map((l) => l.text).join(" ")).join(" ") : blurb;
      out.push({
        workId: w.id,
        workTitle: w.title,
        kind: w.kind,
        title: w.title,
        text: more,
        lower: (w.title + " " + blurb + " " + more + " " + (w.tags || []).join(" ")).toLowerCase(),
      });
    }
  }
  index = out;
  return out;
}

/**
 * Two signals, deliberately simple: how strongly the term matched (title beats body) and
 * whether all terms are present (phrases outrank keyword soup).
 */
export function search(query: string, limit = 24): Hit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const titlePhrase = q;
  const hits: Hit[] = [];

  for (const e of buildIndex()) {
    let score = 0;
    const inTitle = e.title.toLowerCase();
    if (inTitle.includes(titlePhrase)) score += 40;
    let found = 0;
    for (const t of terms) {
      if (inTitle.includes(t)) score += 12;
      const matches = e.lower.split(t).length - 1;
      if (matches) {
        found += 1;
        score += Math.min(matches, 6) * 2;
      }
    }
    if (found === 0) continue;
    if (found === terms.length) score += 15;
    const at = e.lower.indexOf(terms[0]);
    const from = Math.max(0, at - 60);
    const snippet =
      (from > 0 ? "…" : "") +
      e.text.slice(from, from + 180).replace(/\s+/g, " ").trim() +
      (e.text.length > from + 180 ? "…" : "");
    hits.push({
      workId: e.workId,
      workTitle: e.workTitle,
      kind: e.kind,
      sectionId: e.sectionId,
      title: e.sectionId ? e.title : e.workTitle,
      snippet: snippet || e.text.slice(0, 160),
      score,
    });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
