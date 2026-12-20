import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { KIND_LABEL, works } from "@/content/registry";
import { search } from "@/lib/search";
import { WorkCard } from "@/ui/work-card";
import { useLibrary, continuePoint, workProgress } from "@/lib/library-store";
import type { WorkKind } from "@/content/types";

/**
 * The library: everything published, filtered by kind, plus search across the full text.
 * Add a work to src/content/registry.ts and it appears here without touching this file.
 */
const FILTERS: ("all" | WorkKind)[] = ["all", "book", "course", "video", "comic", "document"];

export default function Library() {
  const [kind, setKind] = useState<"all" | WorkKind>("all");
  const [q, setQ] = useState("");
  const lib = useLibrary();
  const nav = useNavigate();
  const list = useMemo(
    () => (kind === "all" ? works : works.filter((w) => w.kind === kind)).slice().sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [kind]
  );
  const hits = useMemo(() => (q.trim().length > 1 ? search(q, 40) : []), [q]);
  const matchIds = useMemo(() => new Set(hits.map((h) => h.workId)), [hits]);
  const shown = q.trim().length > 1 ? list.filter((w) => matchIds.has(w.id)) : list;
  const resume = continuePoint(works, lib);

  return (
    <div className="space-y-7">
      <header className="space-y-2">
        <Badge variant="secondary">Library</Badge>
        <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Everything published here</h1>
        <p className="max-w-2xl text-muted-foreground">
          One registry, four kinds of work: the book and the tutorial series are readable in place,
          videos stream from this site, comics page through, and the source files download as they are.
        </p>
      </header>

      {resume ? (
        <Card className="border-primary/25 bg-primary/5">
          <CardContent className="flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                Continue · {KIND_LABEL[resume.work.kind]}
              </div>
              <div className="truncate font-serif text-lg font-medium">{resume.work.title}</div>
              <div className="text-xs text-muted-foreground">
                {resume.progress}% read
                {resume.section ? " · next: " + resume.section.title : ""}
              </div>
            </div>
            <Button onClick={() => nav("/read/" + resume.work.id + "/" + (resume.section?.id || ""))}>
              Pick up where you left off <ArrowRight />
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Tabs value={kind} onValueChange={(v) => setKind(v as WorkKind | "all")}>
          <TabsList>
            {FILTERS.map((f) => (
              <TabsTrigger key={f} value={f} className="capitalize">
                {f === "all" ? "All" : KIND_LABEL[f as WorkKind]}
                <span className="ml-1.5 text-[11px] opacity-60">
                  {f === "all" ? works.length : works.filter((w) => w.kind === f).length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative sm:ml-auto sm:w-80">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search every page of every work…"
            className={cn(
              "h-9 w-full rounded-md border bg-background pl-8 pr-8 text-sm outline-none",
              "focus:border-ring focus:ring-2 focus:ring-ring/30"
            )}
          />
          {q ? (
            <button
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </div>

      {q.trim().length > 1 ? (
        <p className="text-sm text-muted-foreground">
          {hits.length} place{hits.length === 1 ? "" : "s"} matching “{q}”
          {hits.length > 0 ? (
            <>
              {" · "}
              <Link to={hits2href(hits[0], q)} className="font-medium text-primary underline-offset-2 hover:underline">
                jump to the first
              </Link>
            </>
          ) : null}
        </p>
      ) : null}

      {shown.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((w) => (
            <WorkCard key={w.id} w={w} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nothing in the library matches that.{" "}
          <button className="text-primary underline underline-offset-2" onClick={() => { setQ(""); setKind("all"); }}>
            Clear the filters
          </button>
        </p>
      )}

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="size-4 text-primary" /> Add the next volume
          </CardTitle>
          <CardDescription>
            The site is built to grow. A new work is data, not code: drop a JSON manuscript (or a
            Markdown file, an MP4, or a folder of comic pages) into <code className="font-mono text-xs text-foreground/80">src/content/</code>,
            add one entry to the registry, and it appears here, in search, and in the nav counts.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 text-xs">
          <span className="text-muted-foreground">Cookbooks:</span>
          {["add a book", "add a comic", "add a video", "add a tutorial part"].map((label) => (
            <Link key={label} to="/read/build-this-site/part-06" className={cn(buttonVariantsGhost, "no-underline")}>
              {label}
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

const buttonVariantsGhost =
  "rounded-md border px-2.5 py-1 text-foreground/80 transition-colors hover:bg-accent hover:text-accent-foreground";

function hits2href(h: { workId: string; sectionId?: string }, q: string) {
  return h.sectionId ? "/read/" + h.workId + "/" + h.sectionId + "?q=" + encodeURIComponent(q) : "/library/" + h.workId;
}

/** Progress of every work, for the compact rail on the home page. */
export function useLibraryProgress() {
  const lib = useLibrary();
  return works
    .filter((w) => "sections" in w)
    .map((w) => ({ id: w.id, title: w.title, kind: w.kind, value: workProgress(w, lib) }));
}
