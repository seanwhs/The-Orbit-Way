import { Link } from "react-router-dom";
import { ArrowUpRight, Clock, Film, PanelsTopLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { KIND_LABEL, workStats } from "@/content/registry";
import { isWritten, type Work } from "@/content/types";
import { KIND_GLYPH } from "@/ui/glyphs";
import { useLibrary, workProgress } from "@/lib/library-store";
import { asset } from "@/content/registry";

/** The library card. One component for books, series, videos, comics and files. */
export function WorkCard({ w, className, stagger }: { w: Work; className?: string; stagger?: number }) {
  const lib = useLibrary();
  const Glyph = KIND_GLYPH[w.kind];
  const written = isWritten(w) ? w : null;
  const stats = written ? workStats(written) : null;
  const progress = written ? workProgress(written, lib) : 0;
  const href = "/library/" + w.id;
  const minutes =
    w.kind === "video" ? w.duration : w.kind === "comic" ? Math.max(1, Math.round(w.pages.length * 1.5)) : null;

  return (
    <Link
      to={href}
      className={cn(
        "group card-lift flex flex-col overflow-hidden rounded-xl border bg-card no-underline",
        className
      )}
      data-stagger={stagger}
    >
      <div className="relative aspect-16/10 overflow-hidden border-b bg-muted/40">
        {w.cover ? (
          <img
            src={asset(w.cover)}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-[600ms] ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="grid size-full place-items-center bg-[radial-gradient(28rem_14rem_at_50%_0%,var(--primary)/0.14,transparent_70%)]">
            <Glyph className="size-9 text-primary/70" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-2.5">
          <Badge variant="secondary" className="gap-1 border-0 bg-black/80 text-white">
            <Glyph className="size-3" />
            {KIND_LABEL[w.kind]}
          </Badge>
          {minutes ? (
            <span className="inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
              {w.kind === "video" ? <Film className="size-3" /> : <Clock className="size-3" />}
              {fmt(minutes)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        {w.eyebrow ? (
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {w.eyebrow}
          </div>
        ) : null}
        <h3 className="font-serif text-lg leading-snug font-semibold text-foreground group-hover:text-primary">
          {w.title}
          {w.kind === "comic" && "issueTitle" in w ? (
            <span className="ml-1 text-sm font-normal text-muted-foreground">{w.issueTitle}</span>
          ) : null}
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{w.blurb}</p>

        <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-muted-foreground">
          {stats ? (
            <>
              <span className="tabular-nums">{stats.sections} sections</span>
              <span aria-hidden>·</span>
              <span className="tabular-nums">
                {stats.minutes.toLocaleString()} min
              </span>
            </>
          ) : w.kind === "document" ? (
            <span className="inline-flex items-center gap-1">
              <PanelsTopLeft className="size-3.5" /> {w.format}
            </span>
          ) : (
            <span>{(w.tags || []).slice(0, 3).join(" · ")}</span>
          )}
          {progress > 0 && written ? (
            <span className="ml-auto inline-flex items-center gap-1.5 text-primary">
              <span className="h-1 w-14 overflow-hidden rounded-full bg-primary/15">
                <span className="block h-full rounded-full bg-primary" style={{ width: progress + "%" }} />
              </span>
              {progress}%
            </span>
          ) : (
            <ArrowUpRight className="ml-auto size-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none" />
          )}
        </div>
      </div>
    </Link>
  );
}

function fmt(minutes: number) {
  if (minutes < 60) return minutes + " min";
  const h = Math.floor(minutes / 60);
  return h + "h " + (minutes % 60 ? minutes % 60 + "m" : "");
}

export function WorkRow({ w }: { w: Work }) {
  const Glyph = KIND_GLYPH[w.kind];
  return (
    <Link
      to={"/library/" + w.id}
      className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 no-underline transition-colors hover:bg-accent"
    >
      <Glyph className="size-4 text-primary" />
      <span className="flex-1 text-sm font-medium text-foreground">{w.title}</span>
      <span className="text-xs text-muted-foreground">{KIND_LABEL[w.kind]}</span>
    </Link>
  );
}
