# Part 8 — Contextual Workbooks and Interactive 3D Learning Labs

**Status:** The reader, chapter workbook and GitHub Pages deployment are already in place. This part adds contextual learning actions and a small React-powered 3D simulation. Next: run the complete quality checks and publish the updated repository.

## What we are adding

A reader should not have to leave a chapter, find the workbook index, and search for the matching exercise. The chapter footer now provides **Open Chapter N workbook**, which uses the chapter number already attached to the manuscript section. A second action launches **Orbit Relay**, a lightweight 3D perspective simulation linked to the same chapter.

The simulation is written as a React page and uses the browser Canvas 2D API to draw a perspective-projected 3D scene. This avoids adding a heavyweight 3D engine to a static GitHub Pages site. React owns mission state (pause, collected beacons and reset); a requestAnimationFrame loop draws the scene. The scene is a learning simulation, not a physics-accurate orbital model.

## Step 1 — Add the contextual chapter actions

**The Target:** `src/pages/Reader.tsx` and `src/pages/ChapterPage.tsx`.

**The Concept:** The manuscript section has a stable numeric `n`. The existing `studyRoute` maps that number to `/chapter/:n`, the workbook route. We reuse this mapping rather than maintaining a second chapter-to-workbook lookup table. The simulator receives the same number as a query parameter.

**The Implementation:** In the reader footer, render the workbook action when `studyRoute` exists. For chapters in `the-orbit-way`, render a simulator link using `/simulator?chapter=${section.n}`. The chapter study page also exposes the simulator action. This keeps the workbook and game one click away from either reading or study mode.

```tsx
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
```

**The Verification:** Open `#/read/the-orbit-way/chapter-1`. Confirm both actions appear near the end of the chapter. Choose the workbook action and confirm the URL is `#/chapter/1`. Return and launch the simulation; confirm it receives Chapter 1 in its heading and return link.

## Step 2 — Build the React simulation

**The Target:** `src/pages/Simulator.tsx` and `src/pages/simulator.css`.

**The Concept:** A 3D renderer transforms world coordinates `(x, y, z)` into screen coordinates. Objects farther away appear smaller; this is perspective projection. We draw a star field, depth rings, glowing signal beacons and a probe. Keyboard input changes the probe's position while the animation loop advances its depth. A beacon is collected when the probe reaches its position within a small tolerance.

**The Implementation:** The complete component is `src/pages/Simulator.tsx`. It uses only React, the already-installed Lucide icons and native browser APIs; no additional npm package is required. Controls are WASD or arrow keys; Space provides a speed boost. The on-screen direction pad supports touch and pointer input. Pause and Reset are explicit mission controls. The `prefers-reduced-motion` preference is respected by the site-wide motion rules; the user can pause the simulation at any time.

The scene deliberately uses an educational arcade model rather than claiming to simulate real orbital mechanics. That keeps the exercise understandable, portable and fast enough for static hosting.

**The Verification:** Run `npm run dev`, open `http://localhost:5173/#/simulator?chapter=1`, and move with WASD or arrow keys. Collect the three cyan signal beacons, pause/resume, and reset. Try a narrow mobile viewport and the on-screen controls. The mission status should reach `3/3` after all beacons are collected.

## Step 3 — Register the route

**The Target:** `src/App.tsx`.

**The Concept:** React Router maps a URL to a page component. Since this project uses `HashRouter`, the simulator URL is stored after `#`; GitHub Pages does not need server-side route rewrites.

**The Implementation:** Import `Simulator` and add:

```tsx
<Route path="/simulator" element={<Simulator />} />
```

**The Verification:** Visit `http://localhost:5173/#/simulator`. Refresh the page. The route should still load because the URL fragment is handled in the browser.

## Step 4 — Extend the chapter study page

**The Target:** `src/pages/ChapterPage.tsx`.

**The Concept:** Learning activities work best when the reader can move between explanation, practice and a simulation without hunting through navigation. The chapter study page therefore links back to the full text and forward to the same chapter's simulation.

**The Implementation:** The chapter heading displays a `Launch 3D simulation` action targeting `/simulator?chapter=${c.n}`. The existing workbook tabs, notes, quiz and local progress model are unchanged.

**The Verification:** Open `#/chapter/1`; click `Launch 3D simulation`; use the back-to-chapter link to return. Confirm the workbook answers remain present.

## Additional learning improvements

- **No duplicate chapter mapping:** workbook and simulation actions derive from the existing chapter number.
- **Mission progress feedback:** three beacon indicators and a completion message provide a clear goal.
- **Pause and reset:** learners can stop to reflect or restart without reloading the site.
- **Touch support:** on-screen controls make the lab usable on phones and tablets.
- **Static-hosting compatibility:** no API, server, database, secrets or runtime network calls are required.
- **Graceful architecture:** the simulation is an isolated page; a rendering failure does not change the manuscript, workbook store or reading-progress store.

## Production checks and publishing

From the repository root:

```bash
npm ci
npm run content
npm run build
npm run smoke
```

Then commit and push the changes:

```bash
git add src/App.tsx src/pages/Reader.tsx src/pages/ChapterPage.tsx src/pages/Simulator.tsx src/pages/simulator.css src/content/tutorials
git commit -m "Add contextual workbook links and 3D learning lab"
git push origin main
```

The existing `.github/workflows/deploy.yml` builds the site and deploys `dist/` to GitHub Pages. No new GitHub secret is needed. Keep source code, tutorial Markdown and small assets in Git. For large video files, continue using the repository's existing media guidance (Git LFS or externally hosted media where appropriate).

## Deep Dive & Reference

| Concern | Implementation | Why it fits this project |
|---|---|---|
| Chapter/workbook link | `studyRoute(section.n)` | Existing single source of truth |
| Simulator URL | `/simulator?chapter=N` | Shareable and refresh-safe with HashRouter |
| React state | `useState` | Mission status and controls stay declarative |
| Drawing | Canvas 2D + perspective projection | No additional 3D dependency or server |
| Animation | `requestAnimationFrame` | Browser-managed animation cadence |
| Input | Keyboard events and pointer controls | Desktop and touch support |
| Persistence | None for the game | The short exercise is replayable; workbook answers remain in their existing local store |
| Hosting | GitHub Pages Actions | Fully static deployment |

**Limitations:** The game is a perspective-projected 3D-style educational simulation, not a full WebGL scene or scientifically accurate orbital simulator. It does not transmit or save gameplay data. If future lessons need meshes, lighting, collision physics or large interactive worlds, evaluate Three.js or React Three Fiber as a separate dependency and document its bundle-size and accessibility trade-offs.
