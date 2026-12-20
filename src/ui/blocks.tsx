import { Fragment, type ReactNode } from "react";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  ListChecks,
  MessagesSquare,
  ScanSearch,
  Sparkles,
  TriangleAlert,
  Waypoints,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Block } from "@/content/types";

/**
 * Renders content blocks. The manuscript JSON and the Markdown parser both emit exactly
 * this vocabulary, so a generated book and a hand-written tutorial share one renderer.
 *
 * Rich handles the inline layer (**bold**, _italic_, `code`, [link](href)); Blocks handles
 * structure. Nothing in here knows about any work in particular.
 */

const split = (src: string, re: RegExp) => src.split(re).filter((s) => s !== "" && s != null);

/** Marks a search term inside already-parsed inline text. */
function Marked({ text, q }: { text: string; q?: string }) {
  if (!q || q.length < 2) return <>{text}</>;
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp("(" + safe + ")", "gi"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded bg-amber-200/70 px-0.5 text-inherit dark:bg-amber-400/30">
            {p}
          </mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        )
      )}
    </>
  );
}

/** Inline markup -> elements. Only the four spans the content actually uses. */
export function Rich({ text, className, q }: { text: string; className?: string; q?: string }) {
  const parts = split(text || "", /(\*\*[^*]+\*\*|`[^`]+`|_[^_\n]+_|\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <span className={className}>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4)
          return (
            <strong key={i} className="font-semibold text-foreground">
              <Marked text={p.slice(2, -2)} q={q} />
            </strong>
          );
        if (p.startsWith("`") && p.endsWith("`") && p.length > 2)
          return (
            <code key={i} className="rounded bg-muted/80 px-1 py-0.5 font-mono text-[0.86em] break-words">
              <Marked text={p.slice(1, -1)} q={q} />
            </code>
          );
        if (p.startsWith("_") && p.endsWith("_") && p.length > 2)
          return (
            <em key={i}>
              <Marked text={p.slice(1, -1)} q={q} />
            </em>
          );
        const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (link) {
          const external = /^https?:/.test(link[2]) || link[2].startsWith("mailto:");
          return (
            <a
              key={i}
              href={link[2]}
              target={external ? "_blank" : undefined}
              rel={external ? "noreferrer noopener" : undefined}
              className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
            >
              {link[1]}
            </a>
          );
        }
        return (
          <Fragment key={i}>
            <Marked text={p} q={q} />
          </Fragment>
        );
      })}
    </span>
  );
}

const TOKEN =
  /(\/\/[^\n]*|#[^\n]*|--[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b(?:package|default|import|from|export|const|let|var|for|of|if|else|return|async|await|new|function|class|extends|type|interface|true|false|null|undefined|SELECT|FROM|WHERE|ORDER|GROUP|BY)\b|\$\d+|\b\d+(?:\.\d+)?\b)/g;
const IS = {
  comment: /^(\/\/|#|--)/,
  string: /^["'`]/,
  keyword:
    /^\b(?:package|default|import|from|export|const|let|var|for|of|if|else|return|async|await|new|function|class|extends|type|interface|true|false|null|undefined|SELECT|FROM|WHERE|ORDER|GROUP|BY)\b$/,
  param: /^\$\d+$/,
  number: /^\d/,
};

/** Small, dependency-free highlighter: comments, strings, keywords, params, numbers. */
function highlight(code: string): ReactNode[] {
  return split(code, TOKEN).map((t, i) => {
    const kind = IS.comment.test(t)
      ? "text-code-comment italic"
      : IS.string.test(t)
        ? "text-emerald-300"
        : IS.keyword.test(t)
          ? "text-violet-300"
          : IS.param.test(t)
            ? "text-amber-300"
            : IS.number.test(t)
              ? "text-sky-300"
              : "";
    return kind ? (
      <span key={i} className={kind}>
        {t}
      </span>
    ) : (
      <Fragment key={i}>{t}</Fragment>
    );
  });
}

const CALLOUT: Record<string, { icon: typeof Lightbulb; ring: string; tone: string; label: string }> = {
  KeyConcept: { icon: Sparkles, ring: "border-primary/35 bg-primary/5", tone: "text-primary", label: "Key concept" },
  KeyTakeaways: { icon: ListChecks, ring: "border-primary/25 bg-primary/5", tone: "text-primary", label: "Key takeaways" },
  FromTheAcmeFile: { icon: MessagesSquare, ring: "border-amber-500/35 bg-amber-500/5", tone: "text-amber-700 dark:text-amber-400", label: "From the Acme File" },
  Pitfall: { icon: TriangleAlert, ring: "border-destructive/35 bg-destructive/5", tone: "text-destructive", label: "Pitfall" },
  InPractice: { icon: Waypoints, ring: "border-sky-500/35 bg-sky-500/5", tone: "text-sky-700 dark:text-sky-400", label: "In practice" },
  Note: { icon: FileText, ring: "border-border bg-muted/40", tone: "text-muted-foreground", label: "Note" },
  Check: { icon: CheckCircle2, ring: "border-emerald-600/35 bg-emerald-500/5", tone: "text-emerald-700 dark:text-emerald-400", label: "Checklist" },
  Rules: { icon: Bookmark, ring: "border-primary/30 bg-primary/5", tone: "text-primary", label: "Rules" },
  Trap: { icon: ScanSearch, ring: "border-destructive/35 bg-destructive/5", tone: "text-destructive", label: "Deploy trap" },
  Task: { icon: ListChecks, ring: "border-border bg-muted/40", tone: "text-muted-foreground", label: "Do it now" },
  Why: { icon: Lightbulb, ring: "border-primary/30 bg-primary/5", tone: "text-primary", label: "Why" },
  Tip: { icon: Lightbulb, ring: "border-emerald-600/30 bg-emerald-500/5", tone: "text-emerald-700 dark:text-emerald-400", label: "Tip" },
  Warning: { icon: TriangleAlert, ring: "border-destructive/35 bg-destructive/5", tone: "text-destructive", label: "Warning" },
  Example: { icon: FileText, ring: "border-border bg-muted/40", tone: "text-muted-foreground", label: "Example" },
};

/** h2/h3 headings of a section, for the in-page contents list. */
export function headingsOf(blocks: Block[]) {
  return blocks
    .filter((b): b is Extract<Block, { t: "h2" | "h3" }> => b.t === "h2" || b.t === "h3")
    .map((b) => ({ level: b.t === "h2" ? 2 : 3, text: b.x.replace(/:\s*$/, ""), id: anchorId(b.x.replace(/:\s*$/, "")) }));
}

export const anchorId = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

function Callout({ kind, title, body, sub, q }: { kind: string; title?: string; body: string[]; sub?: Block[]; q?: string }) {
  // kinds arrive from Word ("Key Takeaways") and from Markdown ("warning"): normalise, never guess
  const c = CALLOUT[kind] || CALLOUT[kind.replace(/\s+/g, "")] || CALLOUT[kind.toLowerCase()] || CALLOUT.Note;
  const Icon = c.icon;
  return (
    <aside className={cn("animate-fade-up rounded-xl border p-4 sm:p-5", c.ring)}>
      <div className={cn("flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]", c.tone)}>
        <Icon className="size-3.5 shrink-0" strokeWidth={2.2} />
        {kind === "FromTheAcmeFile" && title ? "From the Acme File" : c.label}
      </div>
      {title && kind !== "FromTheAcmeFile" ? (
        <p className="mt-1.5 font-serif text-base font-semibold text-foreground">
              <Rich text={title} q={q} />
            </p>
      ) : title ? (
        <p className="mt-1.5 font-serif text-sm italic text-muted-foreground">
              <Rich text={title} q={q} />
            </p>
      ) : null}
      <div className="mt-2 space-y-2 font-serif text-[0.95rem] leading-[1.75] text-foreground/90">
        {body.map((b, i) => (
          <p key={i}>
            <Rich text={b} q={q} />
          </p>
        ))}
      </div>
      {sub?.length ? (
        <div className="mt-3 space-y-3">
          {sub.map((x, i) => (
            <BlockView key={i} b={x} q={q} />
          ))}
        </div>
      ) : null}
    </aside>
  );
}

function DataTable({ header, rows, caption, q }: { header: string[]; rows: string[][]; caption?: string; q?: string }) {
  const width = Math.max(rows.length ? rows[0].length : 0, header.length, 1);
  const pad = (r: string[]) => (width === 1 ? [...r, ""] : r);
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          {header.length > 0 && header.some(Boolean) ? (
            <thead>
              <tr className="bg-muted/60 text-left">
                {pad(header).map((h, i) => (
                  <th key={i} className="border-b px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {h || " "}
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className={cn("align-top", ri % 2 ? "bg-muted/20" : "")}>
                {pad(r).map((c, ci) => (
                  <td key={ci} className="border-b px-3 py-2 last:border-r-0">
                    {ci === 0 ? (
                      <strong className="font-semibold text-foreground">
                        <Rich text={c} q={q} />
                      </strong>
                    ) : (
                      <Rich text={c} q={q} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption ? (
        <figcaption className="border-t bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          <Rich text={caption} q={q} />
        </figcaption>
      ) : null}
    </figure>
  );
}

export function Figure({ src, alt, caption, base, q }: { src: string; alt?: string; caption?: string; base?: string; q?: string }) {
  const href = /^(https?:|\/|\.\/)/.test(src) ? src : (base || "") + src;
  return (
    <figure id={anchorId(caption || alt || src)} className="scroll-mt-24">
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="group block overflow-hidden rounded-xl border bg-card p-2 transition-shadow hover:shadow-md"
        aria-label={`Open ${alt || "figure"} full size`}
      >
        <img
          src={href}
          alt={alt || caption || ""}
          loading="lazy"
          width={1280}
          height={800}
          className="mx-auto h-auto w-full rounded-lg object-contain transition-transform duration-[400ms] ease-out group-hover:scale-[1.01] motion-reduce:transition-none motion-reduce:hover:scale-100"
        />
      </a>
      {caption ? (
        <figcaption className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">
          <Rich text={caption} q={q} />
        </figcaption>
      ) : null}
    </figure>
  );
}

export function BlockView({ b, base, q }: { b: Block; base?: string; q?: string }) {
  switch (b.t) {
    case "h2": {
      const text = b.x.replace(/:\s*$/, "");
      return (
        <h2 id={anchorId(text)} className="scroll-mt-24 pt-2 font-serif text-[1.45rem] font-semibold leading-snug tracking-tight text-foreground">
          <Rich text={text} q={q} />
        </h2>
      );
    }
    case "h3":
      return (
        <h3 id={anchorId(b.x)} className="scroll-mt-24 font-serif text-lg font-semibold text-foreground">
          <Rich text={b.x} q={q} />
        </h3>
      );
    case "p": {
      const x = b.x.trim();
      if (/^(PART|Chapter)\s+[IVX0-9]/i.test(x) && x.length < 40)
        return <p className="pt-2 text-xs uppercase tracking-[0.24em] text-primary">{x}</p>;
      if (/^[•▪◦-]\s/.test(x))
        return (
          <p className="font-serif leading-[1.8] text-foreground/90">
            <span className="mr-2 text-primary">•</span>
            <Rich text={x.replace(/^[•▪◦-]\s+/, "")} q={q} />
          </p>
        );
      const lead = x.length > 220 ? "first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-[3.1rem] first-letter:leading-[0.82] first-letter:font-semibold first-letter:text-primary" : "";
      return (
        <p className={cn("font-serif text-[1.05rem] leading-[1.8] text-foreground/90", lead)}>
          <Rich text={x} q={q} />
        </p>
      );
    }
    case "ul":
    case "ol": {
      const List = b.t === "ol" ? "ol" : "ul";
      return (
        <List className={cn("space-y-1.5 pl-1 font-serif leading-[1.75] text-foreground/90", b.t === "ol" && "list-decimal pl-5")}>
          {b.items.map((it, i) => (
            <li key={i} className="relative pl-5">
              {b.t === "ul" ? (
                <span className="absolute left-0 top-[0.62em] size-1.5 rounded-full bg-primary/70" aria-hidden />
              ) : null}
              <Rich text={it} q={q} />
            </li>
          ))}
        </List>
      );
    }
    case "code":
      return (
        <figure className="overflow-hidden rounded-xl border border-code/60 bg-code">
          <div className="flex items-center justify-between border-b border-white/10 bg-code/80 px-3 py-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-code-comment">
              {b.lang || "code"}
            </span>
            <span className="flex gap-1" aria-hidden>
              <span className="size-2 rounded-full bg-white/15" />
              <span className="size-2 rounded-full bg-white/15" />
              <span className="size-2 rounded-full bg-primary/60" />
            </span>
          </div>
          <pre className="overflow-x-auto px-3 py-3 text-[12.5px] leading-[1.65] text-code-foreground sm:px-4">
            <code className="font-mono whitespace-pre">{highlight(b.x)}</code>
          </pre>
        </figure>
      );
    case "table":
      return <DataTable header={b.header} rows={b.rows} caption={(b as { caption?: string }).caption} q={q} />;
    case "callout":
      return <Callout kind={b.kind} title={b.title} body={b.body} sub={b.sub} q={q} />;
    case "figure":
      return <Figure src={b.src} alt={b.alt} caption={b.caption} base={base} q={q} />;
    case "quote":
      return (
        <blockquote className="border-l-2 border-primary/50 pl-4 font-serif text-lg italic leading-relaxed text-foreground/85">
          <Rich text={b.x} q={q} />
          {b.who ? <footer className="mt-1 text-sm not-italic text-muted-foreground">— {b.who}</footer> : null}
        </blockquote>
      );
    default:
      return null;
  }
}

export function Blocks({ blocks, base, q }: { blocks: Block[]; base?: string; q?: string }) {
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} base={base} q={q} />
      ))}
    </div>
  );
}

export function MinutesBadge({ minutes }: { minutes: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Clock className="size-3" strokeWidth={2} />
      {minutes} min
    </span>
  );
}
