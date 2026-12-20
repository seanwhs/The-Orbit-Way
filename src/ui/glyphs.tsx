import { cn } from "@/lib/utils";

/**
 * Site glyphs, drawn here rather than pulled from an icon package: consistent stroke weight,
 * currentColor, and they animate (the orbit spins on hover, the play head slides).
 */
type P = { className?: string; strokeWidth?: number; title?: string };
const base = (className?: string) => cn("size-5 shrink-0", className);

export function OrbitMark({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn(base(className), "origin-center")} aria-hidden>
      <ellipse cx="12" cy="12" rx="10" ry="5.4" transform="rotate(-28 12 12)" stroke="currentColor" strokeWidth={strokeWidth} opacity=".65" />
      <circle cx="12" cy="12" r="3.4" fill="currentColor" />
      <circle cx="20.2" cy="8.1" r="1.5" fill="currentColor" opacity=".9" />
    </svg>
  );
}

export function BookGlyph({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={base(className)} aria-hidden>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v13a1.6 1.6 0 0 0-1.6-1.6H5.5A1.5 1.5 0 0 1 4 15.9z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v13a1.6 1.6 0 0 1 1.6-1.6h4.9A1.5 1.5 0 0 0 20 15.9z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" opacity=".55" />
    </svg>
  );
}

export function FilmGlyph({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={base(className)} aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2.2" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21" stroke="currentColor" strokeWidth={strokeWidth} opacity=".6" />
    </svg>
  );
}

export function PanelGlyph({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={base(className)} aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.4" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M3.5 13h9V3.5M12.5 13v7.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M15.6 6.6h3.4M15.6 9.4h3.4" stroke="currentColor" strokeWidth={strokeWidth} opacity=".6" strokeLinecap="round" />
    </svg>
  );
}

export function StepsGlyph({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={base(className)} aria-hidden>
      <path d="M4 18h4.2v-4.2H4zM10.2 13.8H14V9.6h-3.8zM16.4 9.6h4.2V5.4h-4.2z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      <path d="M4 21.4h16.6" stroke="currentColor" strokeWidth={strokeWidth} opacity=".35" strokeLinecap="round" />
    </svg>
  );
}

export function FileGlyph({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={base(className)} aria-hidden>
      <path d="M6 3.6h7.4L18.4 8.4v12H6z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      <path d="M13.4 3.6v4.8h4.8" stroke="currentColor" strokeWidth={strokeWidth} opacity=".6" />
      <path d="M8.8 12.6h6.4M8.8 15.8h6.4M8.8 18h3.6" stroke="currentColor" strokeWidth={strokeWidth} opacity=".5" strokeLinecap="round" />
    </svg>
  );
}

export function PlayGlyph({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={base(className)} aria-hidden>
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth={strokeWidth} opacity=".5" />
      <path d="M10 8.6l6 3.4-6 3.4z" fill="currentColor" />
    </svg>
  );
}

export const KIND_GLYPH = {
  book: BookGlyph,
  course: StepsGlyph,
  video: FilmGlyph,
  comic: PanelGlyph,
  document: FileGlyph,
} as const;
