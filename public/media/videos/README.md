# Video files

Two MP4s live here (50 MB total) and are served by GitHub Pages like any other asset:

| File | Video | Size |
| --- | --- | --- |
| `the-orbit-way.mp4` | The Orbit Way — the film | 43 MB |
| `how-the-5-tuple-stops-rogue-ai.mp4` | How the 5-Tuple Stops Rogue AI | 9.5 MB |

Nothing else needs to change when you replace or add one: `src/content/videos.ts` points at the
filename, and `/library/<id>` picks up the poster, duration and chapters from the same entry.

For more or bigger video, move the files out of git and point `file:` at an absolute URL —
see the "Large media" section of the root README. Keep the same poster/entry shape and the player does not care where bytes come from.
