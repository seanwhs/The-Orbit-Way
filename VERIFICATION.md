# Verification report

Run date: 2026-12-20. Everything below was executed against the built bundle
(`npm run build` → `dist/`) served from a **sub-directory** —
`http://localhost:8101/The-Orbit-Way/` — because that is the shape of a GitHub Pages project
site, and it is where absolute asset paths go wrong.

## Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript project build | `tsc -b` | clean |
| Content graph (ids, links, figures, fences, media sizes, workflow) | `npm run content` | 0 errors, 0 warnings |
| Bundle integrity (`index.html` refs, relative paths, `.nojekyll`, `404.html`, every content asset present) | `npm run smoke` | 44 files, 55.4 MB, ok |
| Route render + console + network | Playwright, 26 routes | no page errors, no 404s |
| WCAG AA text contrast, 13 routes × 4 viewports | computed-style sweep through ancestor blends | all pass |
| Layout overflow, 360/768/1024/1440 px | `scrollWidth` vs viewport | none |

## Routes exercised

```
/  /library  /library/the-orbit-way  /library/build-this-site
/library/the-orbit-way-film  /library/how-the-5-tuple-stops-rogue-ai
/library/the-orbit-incident  /library/the-orbit-way-docx  /library/companion-workbook-docx
/read/the-orbit-way(/chapter-N, glossary, how-to-read-this-book, unknown)
/read/build-this-site/part-01…06
/book  /chapter/7  /workbook  /reference  /unknown-route
```

Manuscript depth per chapter, read out of the DOM: 3.6 k–9.8 k characters, 1–2 code samples,
1–3 figures, and 4 tinted callouts — i.e. the chapter text itself, not a summary. Glossary table
renders 42 rows; chapter 8 renders the real `ledger_seq` JSON and the `appendLedger` TypeScript.

## Interaction pass

- Header links: click-through from Home to Library, Read, Study, Workbook, Reference and the wordmark
  → all render (the original report was "every link is a blank page")
- Reader: contents-rail jump → `chapter-4`; `ArrowRight` → `chapter-5`; `localStorage`
  `orbit-library-v1` records `last` per work; size/measure prefs persist
- Search on `/library`: "5-tuple" → 8 sections; "jump to the first" lands on `chapter-7?q=5-tuple`
  with both occurrences highlighted
- Video: `the-orbit-way.mp4` reaches `readyState 4`, `duration 590 s`, `videoWidth 1280` (actual
  decode, not a poster); resume/speed chips wired to the same store
- Comic: page 1 → page 2 via arrow key, 3 page dots, lettering overlays positioned, images 1152 px
- Study ↔ book: chapter page links into the manuscript and back
- Mobile 390 px: no horizontal overflow, contents drawer opens and closes

## Bugs found and fixed during verification

1. **White-on-white code samples.** Code panels used `bg-primary-foreground` + `text-primary-foreground`,
   which is near-white on near-white in light theme. Replaced with dedicated `--code`,
   `--code-foreground`, `--code-comment` tokens (dark in both themes).
2. **Comic stage overflowed narrow viewports** by 532 px at 360 px: a hardcoded 4/3 aspect frame
   fought square page art. The image now sizes itself; the stage clips cleanly.
3. **Callout kinds from Word never matched the styling map** (`Key Takeaways` vs `KeyTakeaways`), so
   every box fell back to the neutral Note colour. Lookup now normalises whitespace and case.
4. **Contrast**: inactive tabs (4.35:1) and the cover-art chips (3.1:1) were under AA. Both fixed.
5. **A missing Markdown file killed every route**: `src/content/tutorials/index.ts` threw at module
   scope, which React never renders. It now logs and degrades, and `tools/check-content.mjs` (wired
   into CI) fails the build for the same condition. This was the same failure class as the original
   blank-site report — worth reading before debugging a "routing bug".

## Known limits, stated plainly

- `npm run smoke -- --live <url>` runs a real browser pass but needs the optional `playwright`
  package (`npm i -D playwright && npx playwright install chromium`); without it, smoke does the
  static bundle checks only. CI runs the static mode.
- Figures are PNG because they came out of the .docx unchanged (1.9 MB total). WebP/AVIF would cut
  that by ~70% and is a one-loop `magick` job — deliberately not done, so the images on the site
  are byte-identical to the manuscript's.
- The two MP4s (43 MB + 9.5 MB) are committed directly to git. That is fine for GitHub's 100 MB
  file limit, but it is a permanent weight on the repository; `README.md` lists the escape hatches
  (Releases, R2, LFS) and the player already explains itself if bytes go missing.
- Video search results highlight text hits, not spoken words: there are no `.vtt` transcripts in the
  repo yet. Drop one in `public/media/subtitles/` and set `captions` on the entry to get captions
  and transcript search.

## Enhancement pass — contextual workbook and Orbit Relay lab (2026-12-20)

The following checks were run for the enhancement package:

| Check | Result |
| --- | --- |
| `npm run content` including new Part 8 and `/simulator` route validation | PASS — 0 errors, 0 warnings |
| Node syntax checks for `tools/check-content.mjs` and `tools/smoke.mjs` | PASS |
| TypeScript/JSX transpile syntax for `Simulator.tsx`, `Reader.tsx`, `ChapterPage.tsx`, `App.tsx` | PASS |
| Full `npm ci` + `tsc -b` + Vite production build | NOT VERIFIED — package installation timed out in this execution environment and the pre-existing `node_modules` tree is incomplete |

The previous verification results above describe the earlier repository build, not this enhancement pass. Before deploying this revision, run `npm ci && npm run check` on a machine with normal npm registry access, then confirm `#/read/the-orbit-way/chapter-1`, `#/chapter/1` and `#/simulator?chapter=1` in a browser.
