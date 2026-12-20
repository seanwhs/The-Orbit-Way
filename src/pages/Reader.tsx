import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  X,
  Zap,
  Orbit,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { findSection, getWork, orderedSections, sectionIndex, partsWithSections } from "@/content/registry";
import { isWritten } from "@/content/types";
import type { Section } from "@/content/types";
import { Blocks, MinutesBadge, anchorId, headingsOf } from "@/ui/blocks";
import { useLibrary, useLibraryActions, workProgress } from "@/lib/library-store";
import "@/ui/reader.css";

/**
 * The reader: one component that serves the book and the tutorial series.
 *
 * Everything a reader wants is here and none of it needs a server — place, progress,
 * typography, contents, search highlight, prev/next. The data comes from the registry, so a
 * text file added to src/content/tutorials is readable the moment it is registered.
 */
export default function Reader() {
  const { workId, sectionId } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const work = getWork(workId);
  const lib = useLibrary();
  const { setProgress, openSection, setPrefs } = useLibraryActions();
  const query = params.get("q") || "";
  const [drawer, setDrawer] = useState(false);
  const [focus, setFocus] = useState(false);
  const [fraction, setFraction] = useState(0);
  const articleRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => (work && isWritten(work) ? orderedSections(work) : []), [work]);
  const section = useMemo(
    () => (work && isWritten(work) ? findSection(work, sectionId) : undefined),
    [work, sectionId]
  );

  // A work with no sections is a video/comic/file: send it to its own page.
  useEffect(() => {
    if (work && !isWritten(work)) nav("/library/" + work.id, { replace: true });
  }, [work, nav]);

  // Track position + progress.
  useEffect(() => {
    if (!work || !section) return;
    openSection(work.id, section.id);
    const el = articleRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const total = r.height - window.innerHeight * 0.6;
        const done = Math.min(1, Math.max(0, -r.top + 80) / Math.max(total, 1));
        setFraction(done);
        setProgress(work.id, section.id, done);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [work, section, openSection, setProgress]);

  // Deep links: #topic from search results or the contents list.
  useEffect(() => {
    const anchor = params.get("to") || params.get("goto");
    if (!anchor) return;
    const t = window.setTimeout(() => {
      document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(t);
  }, [params, section?.id]);

  const idx = section ? sectionIndex({ ...work, sections } as never, section.id) : -1;
  const prev = idx > 0 ? sections[idx - 1] : undefined;
  const next = idx >= 0 && idx < sections.length - 1 ? sections[idx + 1] : undefined;

  // Keyboard: j/k or arrows for sections, [ ] for text size, esc closes drawers.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || e.metaKey || e.ctrlKey) return;
      if (e.key === "Escape") setDrawer(false);
      if (!work || !isWritten(work)) return;
      if (e.key === "ArrowRight" && next) nav("/read/" + work.id + "/" + next.id);
      if (e.key === "ArrowLeft" && prev) nav("/read/" + work.id + "/" + prev.id);
      if (e.key === "[") setPrefs({ size: "sm" });
      if (e.key === "]") setPrefs({ size: "lg" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, nav, work, setPrefs]);

  if (!work || !isWritten(work) || !section) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <h1 className="font-serif text-2xl font-semibold">Nothing to read here</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          That work or chapter does not exist. It may have been renamed — the library still has
          everything.
        </p>
        <Link to="/library" className={cn(buttonVariants(), "mt-5 no-underline")}>
          Open the library
        </Link>
      </div>
    );
  }

  const groups = partsWithSections(work);
  const part = groups.find((g) => g.sections.some((s) => s.id === section.id));
  const headings = headingsOf(section.blocks);
  const progress = workProgress(work, lib);
  const complete = (lib.read[work.id + ":" + section.id] || 0) >= 0.95;
  const study = section.kind === "chapter" && section.n && work.studyRoute ? work.studyRoute(section.n) : undefined;

  return (
    <div className="reader-shell -mx-4 -my-8 sm:-mx-6" data-size={lib.prefs.size} data-width={lib.prefs.width}>
      <div className="read-progress" style={{ width: Math.round(fraction * 100) + "%" }} aria-hidden />

      <div className={cn("mx-auto flex w-full gap-8 px-4 sm:px-6", focus ? "max-w-4xl" : "max-w-[92rem]")}>
        {!focus && (
          <aside className="toc-sticky hidden w-72 shrink-0 py-8 lg:block">
            <Contents workId={work.id} groups={groups} current={section.id} progress={progress} />
          </aside>
        )}

        <div className={cn("min-w-0 flex-1", focus ? "mx-auto" : "mx-auto max-w-3xl lg:mx-0", "reader-page")}>
          <Toolbar
            workId={work.id}
            count={sections.length}
            index={idx}
            progress={progress}
            focus={focus}
            onDrawer={() => setDrawer(true)}
            onFocus={() => setFocus((f) => !f)}
            size={lib.prefs.size}
            width={lib.prefs.width}
            onSize={(size) => setPrefs({ size })}
            onWidth={(width) => setPrefs({ width })}
          />

          <article ref={articleRef} key={section.id} className="animate-slide-in pb-16 pt-3">
            <header className="border-b pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="secondary">{part?.label || work.title}</Badge>
                {section.kind === "chapter" && section.n ? (
                  <span className="font-mono uppercase tracking-[0.2em] text-muted-foreground">
                    {work.kind === "course" ? "Part" : "Chapter"} {section.n}
                  </span>
                ) : null}
                <MinutesBadge minutes={section.minutes || 4} />
                {complete ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <Check className="size-3.5" /> read
                  </span>
                ) : null}
              </div>
              <h1 className="mt-2 font-serif text-3xl leading-tight font-semibold tracking-tight sm:text-[2.1rem]">
                {section.title}
              </h1>
              {section.summary ? (
                <p className="mt-2 text-sm text-muted-foreground italic">{section.summary}</p>
              ) : null}
              {query ? (
                <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-1.5 text-xs">
                  Highlighting “{query}” in this section · <Link to={"/read/" + work.id + "/" + section.id} className="underline">clear</Link>
                </p>
              ) : null}
            </header>

            {headings.length > 2 ? (
              <nav aria-label="In this section" className="mt-5 rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <List className="size-3.5" /> In this section
                </div>
                <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                  {headings.map((h, i) => (
                    <li key={h.id} className={h.level === 3 ? "pl-3 opacity-80" : ""}>
                      <a href={"#" + h.id} className="text-foreground/80 no-underline hover:text-primary hover:underline">
                        {i + 1}. {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}

            <div className="reader-prose mt-7">
              <Blocks blocks={section.blocks} base={"media/books/" + work.id + "/"} q={query} />
            </div>

            <footer className="mt-10 border-t pt-6">
              <div className="flex flex-wrap items-center gap-2">
                {study ? (
                  <Link to={study} className={cn(buttonVariants({ size: "sm" }), "no-underline")}>
                    <BookOpenCheck /> Open Chapter {section.n} workbook
                  </Link>
                ) : null}
                {section.kind === "chapter" && section.n && work.id === "the-orbit-way" ? (
                  <Link to={`/simulator?chapter=${section.n}`} className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "no-underline")}>
                    <Orbit /> Launch 3D simulation
                  </Link>
                ) : null}
                <Button
                  size="sm"
                  variant={complete ? "secondary" : "outline"}
                  onClick={() => setProgress(work.id, section.id, complete ? 0.5 : 1)}
                >
                  <Check /> {complete ? "Marked as read" : "Mark as read"}
                </Button>
                <a
                  href={"#/read/" + work.id + "/" + section.id}
                  className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "no-underline")}
                  onClick={(e) => {
                    e.preventDefault();
                    window.print();
                  }}
                >
                  <Printer /> Print
                </a>
                <span className="ml-auto text-xs text-muted-foreground">
                  {idx + 1} of {sections.length} · {progress}% of {work.title} read
                </span>
              </div>

              <nav aria-label="Section navigation" className="mt-6 grid gap-3 sm:grid-cols-2">
                {prev ? (
                  <Link to={"/read/" + work.id + "/" + prev.id} className="group rounded-xl border p-4 no-underline transition-colors hover:bg-accent">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ArrowLeft className="size-3.5" /> Previous
                    </span>
                    <span className="mt-1 block font-serif font-medium text-foreground group-hover:text-primary">
                      {prev.title}
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link to={"/read/" + work.id + "/" + next.id} className="group rounded-xl border p-4 text-right no-underline transition-colors hover:bg-accent">
                    <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                      Next <ArrowRight className="size-3.5" />
                    </span>
                    <span className="mt-1 block font-serif font-medium text-foreground group-hover:text-primary">
                      {next.title}
                    </span>
                  </Link>
                ) : (
                  <Link to="/library/the-orbit-way" className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-right no-underline">
                    <span className="text-xs text-primary">You reached the end</span>
                    <span className="mt-1 block font-serif font-medium text-foreground">Back to the library</span>
                  </Link>
                )}
              </nav>
            </footer>
          </article>
        </div>
      </div>

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} aria-label="Close contents" />
          <div className="animate-slide-in absolute inset-y-0 left-0 w-[19rem] max-w-[86vw] overflow-y-auto border-r bg-background p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-serif font-semibold">{work.title}</span>
              <Button size="icon" variant="ghost" onClick={() => setDrawer(false)} aria-label="Close contents">
                <X />
              </Button>
            </div>
            <Contents workId={work.id} groups={groups} current={section.id} progress={progress} onPick={() => setDrawer(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Contents({
  workId,
  groups,
  current,
  progress,
  onPick,
}: {
  workId: string;
  groups: ReturnType<typeof partsWithSections>;
  current: string;
  progress: number;
  onPick?: () => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Contents</h2>
        <span className="text-[11px] tabular-nums text-muted-foreground">{progress}%</span>
      </div>
      <Progress value={progress} className="mt-1.5 h-1" />
      <nav className="mt-3 space-y-4 text-sm">
        {groups.map((g) => (
          <div key={g.id}>
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">{g.label}</div>
            <ul className="mt-1 space-y-px border-l">
              {g.sections.map((s: Section) => (
                <li key={s.id}>
                  <Link
                    to={"/read/" + workId + "/" + s.id}
                    onClick={() => onPick?.()}
                    className={cn(
                      "-ml-px block border-l-2 py-1 pl-3 no-underline transition-colors",
                      s.id === current
                        ? "border-primary font-medium text-foreground"
                        : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    )}
                  >
                    {s.n ? <span className="mr-1.5 font-mono text-[11px] opacity-60">{s.n}</span> : null}
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

function Toolbar({
  workId,
  index,
  count,
  progress,
  focus,
  onDrawer,
  onFocus,
  size,
  width,
  onSize,
  onWidth,
}: {
  workId: string;
  count: number;
  index: number;
  progress: number;
  focus: boolean;
  onDrawer: () => void;
  onFocus: () => void;
  size: string;
  width: string;
  onSize: (s: "sm" | "md" | "lg") => void;
  onWidth: (w: "reading" | "wide") => void;
}) {
  return (
    <div className="sticky top-14 z-20 -mx-4 flex flex-wrap items-center gap-2 border-b bg-background/92 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6">
      <Button size="sm" variant="outline" className="lg:hidden" onClick={onDrawer}>
        <PanelLeftOpen /> Contents
      </Button>
      <span className="hidden text-xs text-muted-foreground lg:inline">
        {index + 1} / {count}
      </span>
      <div className="ml-auto flex items-center gap-1">
        <div className="flex items-center gap-0.5 rounded-md border p-0.5" role="group" aria-label="Text size">
          {(["sm", "md", "lg"] as const).map((s) => (
            <button
              key={s}
              onClick={() => onSize(s)}
              aria-pressed={size === s}
              className={cn(
                "rounded px-1.5 py-0.5 font-serif leading-none text-muted-foreground transition-colors hover:text-foreground",
                size === s && "bg-primary text-primary-foreground hover:text-primary-foreground",
                s === "sm" && "text-[11px]",
                s === "md" && "text-[13px]",
                s === "lg" && "text-[15px]"
              )}
            >
              A
            </button>
          ))}
        </div>
        <Button size="sm" variant={width === "wide" ? "secondary" : "ghost"} onClick={() => onWidth(width === "wide" ? "reading" : "wide")}>
          Wide
        </Button>
        <Button size="sm" variant={focus ? "secondary" : "ghost"} onClick={onFocus} title="Hide the navigation while you read">
          {focus ? <PanelLeftClose /> : <Zap />} {focus ? "Reader" : "Focus"}
        </Button>
        <Link to={"/library/" + workId} className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "no-underline")}>
          Details
        </Link>
      </div>
      <span className="w-full sm:hidden">
        <Progress value={progress} className="h-1" />
      </span>
    </div>
  );
}
