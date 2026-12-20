import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, BookOpenCheck, FileText, Images, Layers, Play, Search, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { KIND_LABEL, KIND_NOTE, asset, getWork, orderedSections, partsWithSections, workStats } from "@/content/registry";
import { isWritten } from "@/content/types";
import { ComicViewer, DocumentCard, VideoPlayer } from "@/ui/media";
import { FileGlyph } from "@/ui/glyphs";
import { useLibrary, lastSection, workProgress } from "@/lib/library-store";
import "@/ui/reader.css";

/**
 * One page, four kinds. Written works get a contents list and a reading position; videos get
 * the player; comics get the viewer; files get a download. Adding a new kind means one branch
 * here and one component in src/ui — nothing else moves.
 */
export default function Work() {
  const { workId } = useParams();
  const nav = useNavigate();
  const lib = useLibrary();
  const w = getWork(workId);

  if (!w) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <h1 className="font-serif text-2xl font-semibold">Not in the library</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Nothing is registered under that id. If you renamed a work, its old links stop working —
          ids in the registry are URLs.
        </p>
        <Link to="/library" className={cn(buttonVariants(), "mt-5 no-underline")}>
          Browse the library
        </Link>
      </div>
    );
  }

  const written = isWritten(w) ? w : null;
  const stats = written ? workStats(written) : null;
  const resume = written ? lastSection(written, lib) : undefined;
  const progress = written ? workProgress(written, lib) : 0;
  const figures = written ? written.sections.flatMap((s) => s.blocks.filter((b) => b.t === "figure").map((b) => ({ ...b, s }))) : [];

  return (
    <div className="space-y-8">
      <header className="grid gap-6 sm:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-xl border bg-muted/40">
          {w.cover ? (
            <img src={asset(w.cover)} alt="" className="aspect-4/3 w-full object-cover sm:aspect-3/4" />
          ) : (
            <div className="grid aspect-4/3 size-full place-items-center bg-[radial-gradient(20rem_10rem_at_50%_0%,var(--primary)/0.18,transparent_70%)] sm:aspect-3/4">
              <FileGlyph className="size-10 text-primary/70" />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="secondary">{KIND_LABEL[w.kind]}</Badge>
            {w.eyebrow ? <span className="uppercase tracking-[0.14em] text-muted-foreground">{w.eyebrow}</span> : null}
            {w.year ? <span className="text-muted-foreground">{w.year}</span> : null}
            {w.author ? <span className="text-muted-foreground">by {w.author}</span> : null}
          </div>
          <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-[2.35rem]">{w.title}</h1>
          {"subtitle" in w && w.subtitle ? (
            <p className="font-serif text-lg italic text-muted-foreground">{w.subtitle}</p>
          ) : null}
          <p className="max-w-2xl leading-relaxed text-foreground/90">{w.blurb}</p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {stats ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Layers className="size-3.5" /> {stats.sections} sections
                </span>
                <span className="inline-flex items-center gap-1">
                  <Timer className="size-3.5" /> ≈{stats.minutes.toLocaleString()} min
                </span>
                <span className="inline-flex items-center gap-1">
                  <Images className="size-3.5" /> {stats.figures} figures
                </span>
                <span>{stats.chars.toLocaleString()} characters</span>
              </>
            ) : null}
            {w.kind === "video" && w.duration ? <span>{Math.round(w.duration / 60)} min runtime</span> : null}
            {w.kind === "comic" ? <span>{w.pages.length} pages</span> : null}
            {w.kind === "document" ? <span>{w.format}</span> : null}
            {w.tags?.length ? <span>{w.tags.join(" · ")}</span> : null}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {written ? (
              <Button onClick={() => nav("/read/" + written.id + "/" + (resume?.id || orderedSections(written)[0]?.id))}>
                <BookOpenCheck /> {progress > 0 ? "Continue reading" : "Start reading"}
              </Button>
            ) : null}
            {w.kind === "video" ? (
              <a href={"#player"} className={cn(buttonVariants(), "no-underline")}>
                <Play /> Watch
              </a>
            ) : null}
            {w.kind === "comic" ? (
              <a href={"#pages"} className={cn(buttonVariants(), "no-underline")}>
                <Images /> Read issue 1
              </a>
            ) : null}
            {w.kind === "document" ? (
              <a href={asset(w.href)} download className={cn(buttonVariants(), "no-underline")}>
                <FileText /> Download {w.format.split(" ")[0]}
              </a>
            ) : null}
            <Link to="/library" className={cn(buttonVariants({ variant: "outline" }), "no-underline")}>
              Library
            </Link>
            <Link to="/library?q=" className={cn(buttonVariants({ variant: "ghost" }), "no-underline")}>
              <Search /> Search everything
            </Link>
          </div>

          {progress > 0 ? (
            <div className="flex items-center gap-3 pt-1">
              <Progress value={progress} className="h-1.5 w-40" />
              <span className="text-xs tabular-nums text-muted-foreground">{progress}% read</span>
            </div>
          ) : null}
        </div>
      </header>

      {written ? <WrittenBody workId={written.id} /> : null}
      {w.kind === "video" ? <VideoBody id={w.id} /> : null}
      {w.kind === "comic" ? <ComicBody id={w.id} /> : null}
      {w.kind === "document" ? <DocumentBody id={w.id} /> : null}

      {figures.length ? (
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Figures</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {figures.slice(0, 12).map((f, i) => (
              <Link
                key={i}
                to={"/read/" + w.id + "/" + f.s.id + "#figure"}
                className="group overflow-hidden rounded-lg border bg-card no-underline transition-shadow hover:shadow-md"
              >
                <img
                  src={asset("media/books/" + w.id + "/" + f.src)}
                  alt=""
                  loading="lazy"
                  className="aspect-4/3 w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <div className="p-2 text-[11px] leading-snug text-muted-foreground">
                  {f.caption?.slice(0, 60) || f.s.title}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {written?.files?.length ? (
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Source files</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {written.files.map((f) => (
              <DocumentCard key={f.href} href={f.href} label={f.label} format={f.note || "download"} />
            ))}
          </div>
        </section>
      ) : null}

      <Separator />
      <p className="text-xs text-muted-foreground">
        {KIND_NOTE[w.kind]}. Your place in this work is stored in this browser only.
      </p>
    </div>
  );
}

function WrittenBody({ workId }: { workId: string }) {
  const w = getWork(workId);
  const lib = useLibrary();
  if (!w || !isWritten(w)) return null;
  const groups = partsWithSections(w);
  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold">Contents</h2>
      {groups.map((g) => (
        <Card key={g.id}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-baseline gap-2 text-base">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">{g.label}</span>
              {g.title}
            </CardTitle>
            {g.summary ? <CardDescription>{g.summary}</CardDescription> : null}
          </CardHeader>
          <CardContent className="space-y-1">
            {g.sections.map((s) => {
              const pct = lib.read[w.id + ":" + s.id] || 0;
              return (
                <Link
                  key={s.id}
                  to={"/read/" + w.id + "/" + s.id}
                  className="flex items-center gap-3 rounded-lg px-2 py-2 no-underline transition-colors hover:bg-accent"
                >
                  <span className="w-8 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                    {s.n ?? "—"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{s.title}</span>
                    {s.summary ? (
                      <span className="block truncate text-xs text-muted-foreground">{s.summary}</span>
                    ) : null}
                  </span>
                  <span className="hidden w-24 shrink-0 sm:block">
                    <Progress value={Math.round(pct * 100)} className="h-1" />
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {s.minutes || Math.max(1, Math.round((s.blocks.length * 40) / 60))}m
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function VideoBody({ id }: { id: string }) {
  const w = getWork(id);
  if (!w || w.kind !== "video") return null;
  return (
    <section id="player" className="space-y-4">
      <VideoPlayer v={w} />
      {w.meta?.length ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          {w.meta.map((m) => (
            <div key={m.label} className="rounded-lg border bg-card p-3">
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{m.label}</dt>
              <dd className="mt-0.5 font-medium">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {w.related?.length ? (
        <div className="flex flex-wrap gap-2">
          {w.related.map((r) => (
            <Link key={r.to} to={r.to} className={cn(buttonVariants({ size: "sm", variant: "outline" }), "no-underline")}>
              {r.label}
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ComicBody({ id }: { id: string }) {
  const w = getWork(id);
  if (!w || w.kind !== "comic") return null;
  return (
    <section id="pages" className="space-y-4">
      <ComicViewer c={w} />
      {w.credit?.length ? (
        <p className="text-xs text-muted-foreground">{w.credit.join(" · ")}</p>
      ) : null}
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-base">Replace this issue with your own</CardTitle>
          <CardDescription>
            Put page images in <code className="font-mono text-xs text-foreground/80">public/media/comics/{w.id}/</code> and edit
            <code className="font-mono text-xs text-foreground/80"> src/content/comics.ts</code> — captions are data, so lettering
            stays editable and searchable instead of baked into the art.
          </CardDescription>
        </CardHeader>
      </Card>
    </section>
  );
}

function DocumentBody({ id }: { id: string }) {
  const w = getWork(id);
  if (!w || w.kind !== "document") return null;
  return (
    <section className="max-w-xl space-y-4">
      <DocumentCard href={w.href} format={w.format} label={"Download " + w.title} />
      {w.note ? <p className="text-sm text-muted-foreground">{w.note}</p> : null}
    </section>
  );
}
