import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Download, Film, Maximize2, Play, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { asset } from "@/content/registry";
import type { ComicWork, VideoWork } from "@/content/types";
import { useLibraryActions, useLibrary } from "@/lib/library-store";
import "@/ui/reader.css";

/**
 * Video and comic viewers. Both degrade on purpose: a big MP4 may be absent from a checkout
 * (Git LFS not installed), and a comic folder may be incomplete — say so, and point at the fix,
 * instead of showing a broken frame.
 */

export function VideoPlayer({ v }: { v: VideoWork }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { setPosition } = useLibraryActions();
  const lib = useLibrary();
  const [missing, setMissing] = useState(false);
  const [at, setAt] = useState(0);
  const [rate, setRate] = useState(1);

  const resume = lib.positions[v.id] || 0;

  useEffect(() => {
    const el = ref.current;
    if (!el || resume < 3 || resume > (el.duration || Infinity) - 5) return;
    el.currentTime = resume;
  }, [resume]);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = rate;
  }, [rate]);

  const onTime = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setAt(el.currentTime);
    if (el.currentTime > 2) setPosition(v.id, el.currentTime);
  }, [setPosition, v.id]);

  const jump = (s: number) => {
    const el = ref.current;
    if (!el) return;
    el.currentTime = Math.max(0, s);
    el.play?.().catch(() => undefined);
  };

  if (missing) {
    return (
      <div className="video-frame grid place-items-center p-6 text-center">
        <div className="max-w-md space-y-3">
          <AlertTriangle className="mx-auto size-7 text-amber-400" />
          <h2 className="font-serif text-lg font-semibold text-white">This video file is not in the working tree</h2>
          <p className="text-sm text-white/70">
            The player is fine; the bytes are not here. Either the media was not fetched
            (<code className="mx-1 rounded bg-white/25 px-1 font-mono text-xs text-white">git lfs pull</code>),
            or the file lives on a Release asset or CDN and
            <code className="mx-1 rounded bg-white/25 px-1 font-mono text-xs text-white">file</code> in
            <code className="mx-1 rounded bg-white/25 px-1 font-mono text-xs text-white">src/content/videos.ts</code>
            needs that absolute URL. Everything else on this page works offline.
          </p>
          <p className="text-xs text-white/45">{asset(v.file)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="video-frame">
        <video
          ref={ref}
          src={asset(v.file)}
          poster={v.poster ? asset(v.poster) : undefined}
          controls
          playsInline
          preload="metadata"
          onError={() => setMissing(true)}
          onTimeUpdate={onTime}
          crossOrigin="anonymous"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {resume > 3 ? (
          <Button size="sm" variant="outline" onClick={() => jump(resume)}>
            <Play /> Resume at {stamp(resume)}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setPosition(v.id, 0);
            jump(0);
          }}
        >
          <RotateCcw /> From start
        </Button>
        <span className="text-muted-foreground tabular-nums">{stamp(at)} watched</span>
        <div className="ml-auto flex items-center gap-1" role="group" aria-label="Playback speed">
          {[0.75, 1, 1.25, 1.5].map((r) => (
            <button
              key={r}
              onClick={() => setRate(r)}
              aria-pressed={rate === r}
              className={cn(
                "rounded px-1.5 py-0.5 font-mono text-xs transition-colors",
                rate === r ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
              )}
            >
              {r}×
            </button>
          ))}
        </div>
      </div>

      {v.chapters?.length ? (
        <ol className="grid gap-1 sm:grid-cols-2">
          {v.chapters.map((c) => (
            <li key={c.at}>
              <button
                onClick={() => jump(c.at)}
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
              >
                <span className="font-mono text-[11px] text-primary">{stamp(c.at)}</span>
                <span className="truncate">{c.title}</span>
                {Math.abs(at - c.at) < 12 ? <Check className="ml-auto size-3.5 text-emerald-600" /> : null}
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

export function ComicViewer({ c }: { c: ComicWork }) {
  const [i, setI] = useState(0);
  const [fit, setFit] = useState<"width" | "page">("page");
  const page = c.pages[i];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") setI((x) => Math.min(c.pages.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [c.pages.length]);

  if (!page) return <p className="text-sm text-muted-foreground">This comic has no pages yet.</p>;

  return (
    <section className="comic-stage rounded-2xl p-3 sm:p-6">
      <div className="mx-auto flex max-w-3xl justify-center">
        <div key={page.image} className="comic-page animate-pop-in relative inline-block max-w-full">
          <img
            src={asset(page.image)}
            alt={page.caption || c.title + " page " + (i + 1)}
            className="block h-auto max-w-full"
            style={fit === "page" ? { maxHeight: "68vh", width: "auto" } : { width: "100%", maxWidth: "56rem" }}
            loading={i === 0 ? "eager" : "lazy"}
          />
          {(page.lines || []).map((l, k) => (
            <span
              key={k}
              className="comic-line"
              data-type={l.type}
              style={{ left: l.x + "%", top: l.y + "%", width: l.w ? l.w + "%" : undefined }}
            >
              {l.text}
            </span>
          ))}
        </div>
      </div>

        <p className="mx-auto mt-3 max-w-2xl text-center font-serif text-sm leading-relaxed text-white/80">
          {page.caption}
        </p>

        <div className="mt-4 flex items-center justify-center gap-2">
          <Button size="sm" variant="outline" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <div className="flex gap-1.5" role="tablist" aria-label="Pages">
            {c.pages.map((p, k) => (
              <button
                key={p.image}
                role="tab"
                aria-selected={k === i}
                aria-label={"Page " + (k + 1)}
                onClick={() => setI(k)}
                className={cn("size-2.5 rounded-full transition-all", k === i ? "scale-125 bg-amber-400" : "bg-white/25 hover:bg-white/50")}
              />
            ))}
          </div>
          <Button size="sm" variant="outline" disabled={i === c.pages.length - 1} onClick={() => setI(i + 1)} aria-label="Next page">
            <ChevronRight />
          </Button>
          <span className="ml-2 font-mono text-xs text-white/60">
            {i + 1} / {c.pages.length}
          </span>
          <button
            onClick={() => setFit(fit === "width" ? "page" : "width")}
            className="ml-2 inline-flex items-center gap-1 text-xs text-white/70 hover:text-white"
          >
            <Maximize2 /> {fit === "width" ? "fit page" : "fit width"}
          </button>
          <a href={asset(page.image)} target="_blank" rel="noreferrer" className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "ml-1 no-underline text-white/70 hover:bg-white/10 hover:text-white")}>
            <Film /> Full size
          </a>
        </div>
    </section>
  );
}

export function DocumentCard({ href, format, label }: { href: string; format: string; label?: string }) {
  return (
    <a
      href={asset(href)}
      download
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 no-underline transition-colors hover:bg-accent",
        "focus-visible:ring-2 focus-visible:ring-ring"
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
        <Download className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">{label || "Download"}</span>
        <span className="block text-xs text-muted-foreground">{format}</span>
      </span>
      <Badge variant="outline">{href.split(".").pop()?.toUpperCase()}</Badge>
    </a>
  );
}

function stamp(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return m + ":" + String(r).padStart(2, "0");
}

export const buttonClass = buttonVariants;
