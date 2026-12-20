import type { VideoWork } from "./types";

/**
 * Videos. One entry each. `file` may be a public/media/videos/ path or an absolute URL —
 * that choice is the only hosting decision here, and README.md explains the trade.
 * Regenerate posters with: magick in.mp4 -vf "select=eq(n\,60)" -vframes 1 out.png
 *
 * To add a video: put the file in public/media/videos/, copy the poster into
 * public/media/covers/, add an entry here. /library and the work page pick it up.
 */
export const videos: VideoWork[] = [
  {
    id: "how-the-5-tuple-stops-rogue-ai",
    kind: "video",
    title: "How the 5-Tuple Stops a Rogue AI",
    eyebrow: "Short · Chapter 7",
    blurb:
      "A short visual walkthrough of chapter 7: an approval is bound to five things — object, "
      + "action, environment, version, parameters — so a valid signature cannot be reused for a "
      + "different decision. Rewind it any time; your place is kept in this browser.",
    author: "Sean Wong",
    year: 2026,
    tags: ["SENTINEL", "5-tuple", "guardrails"],
    file: "media/videos/how-the-5-tuple-stops-rogue-ai.mp4",
    poster: "media/covers/how-the-5-tuple-stops-rogue-ai.webp",
    duration: 80,
    order: 12,
    related: [
      { label: "Read chapter 7 · SENTINEL and the 5-Tuple", to: "/read/the-orbit-way/chapter-7" },
      { label: "Study chapter 7", to: "/chapter/7" },
      { label: "Risk tiers at a glance", to: "/reference" },
    ],
    meta: [
      { label: "Covers", value: "Chapters 7, 10, 11" },
      { label: "Length", value: "1 min 20 s" },
      { label: "File", value: "9.5 MB · MP4" },
    ],
  },
  {
    id: "the-orbit-way-film",
    kind: "video",
    title: "The Orbit Way — The Film",
    eyebrow: "Feature · The whole argument",
    blurb:
      "The book's argument in just under ten minutes: assistants propose, humans approve, a "
      + "ledger records. Watch it before chapter 1 for the shape of the thing, or after "
      + "chapter 25 to see what it was defending all along.",
    author: "Sean Wong",
    year: 2026,
    tags: ["overview", "governance", "agentic AI"],
    file: "media/videos/the-orbit-way.mp4",
    poster: "media/covers/the-orbit-way-film.webp",
    duration: 590,
    order: 11,
    related: [
      { label: "Start reading at chapter 1", to: "/read/the-orbit-way/chapter-1" },
      { label: "The cast, 4 + 1 + 1 + 4", to: "/" },
      { label: "Open the workbook", to: "/workbook" },
    ],
    meta: [
      { label: "Covers", value: "The whole book" },
      { label: "Length", value: "9 min 50 s" },
      { label: "File", value: "43 MB · MP4" },
    ],
  },
];

export const getVideo = (id: string) => videos.find((v) => v.id === id);
