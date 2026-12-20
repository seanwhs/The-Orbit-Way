import type { Block } from "@/content/types";

/**
 * A very small Markdown -> block parser.
 *
 * Tutorials are written as .md files (see src/content/tutorials) because prose is easier
 * to review than JSON. They compile to exactly the same block vocabulary the manuscript
 * renderer knows, so one renderer serves both a Word-generated book and hand-written docs.
 *
 * Supported: # ## ### headings, paragraphs, - lists, 1. lists, ``` fenced code with a
 * language, | tables with a header row, ![alt](src) figures, ::: callouts, and the inline
 * **bold** / _italic_ / `code` / [link](href) spans used in the manuscript too.
 */

export type ParsedDoc = { title: string; intro?: string; blocks: Block[] };

const CALLOUT_KINDS = ["note", "tip", "warning", "rules", "why", "check", "task", "trap", "example"];

function calloutKind(label: string): { kind: string; title: string } {
  const clean = label.replace(/[:\s]+$/g, "").trim();
  const first = clean.split(/\s+/)[0]?.toLowerCase() || "";
  if (CALLOUT_KINDS.includes(first)) {
    return { kind: first[0].toUpperCase() + first.slice(1), title: clean.split(/\s+/).slice(1).join(" ") };
  }
  return { kind: "Note", title: clean };
}

/** true when the k-th line of a block sits inside a fenced code region */
function betweenFences(lines: string[], k: number) {
  let depth = 0;
  for (let j = 0; j < k; j++) if (/^```/.test(lines[j])) depth = depth ? 0 : 1;
  return depth === 1 || /^```/.test(lines[k]);
}

export function parseMarkdown(src: string): ParsedDoc {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let title = "";
  let intro: string | undefined;
  let i = 0;

  const push = (b: Block) => blocks.push(b);

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // fenced code
    const fence = line.match(/^```([\w-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || "text";
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // closing fence
      push({ t: "code", lang, x: body.join("\n") });
      continue;
    }

    // callout  ::Kind · Title ... ::   (::: also accepted)
    const open = line.match(/^:{2,}\s*([^\n]*)$/);
    if (open) {
      const { kind, title: ctitle } = calloutKind(open[1] || "Note");
      const inner: string[] = [];
      i++;
      let inFence = false;
      while (i < lines.length && (inFence || !/^:{2,}\s*$/.test(lines[i]))) {
        if (/^```/.test(lines[i])) inFence = !inFence;
        inner.push(lines[i]);
        i++;
      }
      i++; // closing :::
      const prose = inner.filter((l, k) => !betweenFences(inner, k)).map((l) => l.replace(/^\s{0,4}[-*]\s+/, "").trim()).filter(Boolean);
      const sub = parseMarkdown(inner.join("\n")).blocks.filter((b) => b.t !== "p");
      if (prose.length || sub.length) push({ t: "callout", kind, title: ctitle, body: prose, sub });
      continue;
    }

    // headings
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = h[2].trim();
      if (level === 1 && !title) {
        title = text;
        i++;
        continue;
      }
      push({ t: level >= 3 ? "h3" : "h2", x: text });
      i++;
      continue;
    }

    // figure on its own line
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*(.*)$/);
    if (img) {
      push({ t: "figure", src: img[2], alt: img[1], caption: img[3].trim() || img[1] });
      i++;
      continue;
    }

    // table
    if (/^\|/.test(line) && /^\|[\s:|-]+\|?\s*$/.test(lines[i + 1] || "")) {
      const cells = (l: string) =>
        l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim().replace(/\\\|/g, "|"));
      const header = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(cells(lines[i++]));
      push({ t: "table", header, rows });
      continue;
    }

    // lists
    if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) {
        let text = lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, "");
        i++;
        // fold continuation lines into the item
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) {
          text += " " + lines[i].trim();
          i++;
        }
        items.push(text.trim());
      }
      push({ t: ordered ? "ol" : "ul", items });
      continue;
    }

    // horizontal rule / stray markdown artifacts
    if (/^([-*_]\s*){3,}$/.test(line)) {
      i++;
      continue;
    }

    // paragraph
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|:::|\||!\[|\s*[-*•]\s|\s*\d+[.)]\s)/.test(lines[i]) &&
      !/^([-*_]\s*){3,}$/.test(lines[i])
    ) {
      buf.push(lines[i].trim());
      i++;
    }
    const x = buf.join(" ").replace(/\s+([,.;:])/g, "$1");
    if (!title && !intro && blocks.length === 0) intro = x;
    if (x) push({ t: "p", x });
  }

  return { title, intro, blocks };
}

/** Plain text of a block list — used for search indexing and reading-time estimates. */
export function blocksToText(blocks: Block[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.t === "code") out.push(b.x);
    else if (b.t === "ul" || b.t === "ol") out.push(b.items.join(" "));
    else if (b.t === "table") out.push(b.header.join(" ") + " " + b.rows.map((r) => r.join(" ")).join(" "));
    else if (b.t === "callout") out.push((b.title || "") + " " + b.body.join(" ") + " " + blocksToText(b.sub || []));
    else if (b.t === "figure") out.push(b.caption || b.alt || "");
    else out.push(b.x);
  }
  return out.join(" \u00b7 ");
}
