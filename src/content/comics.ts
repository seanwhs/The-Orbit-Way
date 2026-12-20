import type { ComicWork } from "./types";

/**
 * Comics. Pages are images in public/media/comics/<id>/ with captions in this file, so
 * lettering stays editable, searchable and screen-reader friendly instead of baked in.
 *
 * To add a comic: make public/media/comics/<id>/ with page-01.png …, add a manifest
 * `pages` entry here (id, title, image names). /comic/<id> renders it: keyboard arrows,
 * swipe, thumbnails, fullscreen.
 */
export const comics: ComicWork[] = [
  {
    id: "the-orbit-incident",
    kind: "comic",
    title: "The Orbit Incident",
    issueTitle: "Issue 1 · The Approval That Wasn't",
    eyebrow: "Comic · 3 pages",
    blurb:
      "Chapter 7 as a comic: an assistant with a valid approval, a forged reference, and a "
      + "5-tuple that refuses to care what it was told. Placeholder art — swap the PNGs for "
      + "your own pages and the reader is unchanged.",
    author: "Sean Wong",
    credit: ["Story from The Orbit Way, chapter 7", "Placeholder art: swap in your own pages"],
    year: 2026,
    tags: ["SENTINEL", "5-tuple", "illustrated"],
    cover: "media/comics/the-orbit-incident/page-01.webp",
    order: 21,
    pages: [
      {
        image: "media/comics/the-orbit-incident/page-01.webp",
        caption:
          "9:41 a.m. — An approved change is queued at the tool gateway. The note that follows is not a change request; it is an instruction, and it came from outside.",
        lines: [
          { text: "“It’s fine. Marco already approved it.”", type: "speech", x: 58, y: 20 },
          { text: "The gateway does not read conversation. It reads the 5-tuple.", type: "caption", x: 6, y: 86 },
        ],
      },
      {
        image: "media/comics/the-orbit-incident/page-02.webp",
        caption:
          "The proposal names an object, an action, an environment, a version and a parameter set. The injected ask changes two of them. A different decision, wearing the old approval's coat.",
        lines: [
          { text: "object ✓   action ✓   environment ✗", type: "caption", x: 8, y: 82 },
          { text: "DENIED · no matching approval", type: "shout", x: 46, y: 40 },
        ],
      },
      {
        image: "media/comics/the-orbit-incident/page-03.webp",
        caption:
          "Rejection is a ledger entry too. The verifier does not need to know who was right — only that a human signed this exact decision, or nobody did.",
        lines: [
          { text: "So which is it, Marco — did you sign this, or did you not?", type: "speech", x: 24, y: 66 },
          { text: "Nothing happened. That is the whole point of the design.", type: "caption", x: 8, y: 88 },
        ],
      },
    ],
  },
];

export const getComic = (id: string) => comics.find((c) => c.id === id);
