#!/usr/bin/env node
/**
 * Post-build checks for the static bundle.
 *
 *     npm run smoke            # bundle integrity (no browser needed)
 *     npm run smoke -- --live http://localhost:8099/The-Orbit-Way/   # what CI/deploy verified
 *
 * Static mode answers: does dist exist, does index.html reference only files that were shipped,
 * is every public asset reachable, and how heavy is it. Browser mode (Playwright, optional) clicks
 * every nav path and asserts the page actually rendered — that is the one check a static site
 * cannot make at build time.
 */
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const fails = [];
const notes = [];
const fail = (m) => fails.push(m);

if (!existsSync(join(DIST, "index.html"))) {
  console.error("FAIL dist/index.html missing — run `npm run build` first");
  process.exit(1);
}

const html = readFileSync(join(DIST, "index.html"), "utf8");

/* index.html -> every referenced asset must exist, relative to the document */
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
for (const r of refs) {
  if (/^(https?:|data:|mailto:|#)/.test(r)) continue;
  const p = join(DIST, r.replace(/^\.?\//, ""));
  if (!existsSync(p)) fail(`index.html references ${r} which is not in dist/`);
  if (r.startsWith("/")) fail(`index.html uses an absolute path (${r}); it breaks under /repo-name/. Keep vite base "./"`);
}
if (!/\.\//.test(refs.join(" "))) notes.push("no relative asset URLs found in index.html — is base still \"./\"?");

/* content JSON names its assets; assert the built bundle can reach them */
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    statSync(p).isDirectory() ? walk(p) : files.push(p);
  }
})(DIST);
const rel = files.map((f) => relative(DIST, f).split("\\").join("/"));
const bytes = files.reduce((a, f) => a + statSync(f).size, 0);

const contentDir = join(ROOT, "src", "content");
const declared = [];
for (const dir of ["books"]) {
  const d = join(contentDir, dir);
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d).filter((x) => x.endsWith(".json"))) {
    const raw = JSON.parse(readFileSync(join(d, f), "utf8"));
    const id = raw.id || f.replace(/\.json$/, "");
    for (const s of raw.sections || [])
      for (const b of s.blocks || []) if (b.t === "figure") declared.push(`media/books/${id}/${b.src}`);
  }
}
for (const t of ["videos.ts", "comics.ts", "documents.ts"]) {
  const p = join(contentDir, t);
  if (!existsSync(p)) continue;
  const s = readFileSync(p, "utf8");
  for (const m of s.matchAll(/(?:file|poster|href|image):\s*"([^"]+\.(?:mp4|webm|webp|png|jpg|docx|pdf))"/g)) declared.push(m[1]);
  for (const m of s.matchAll(/cover:\s*"([^"]+\.(?:webp|png|jpg|svg))"/g)) declared.push(m[1]);
}
for (const d of declared) {
  const f = d.replace(/^\.?\//, "");
  if (!rel.includes(f) && !rel.includes("The-Orbit-Way/" + f)) fail(`public asset referenced by content but absent from dist/: ${f}`);
}

/* pages that must exist */
for (const must of ["404.html", ".nojekyll"]) {
  if (!existsSync(join(DIST, must))) fail(`dist/${must} missing (public/${must} should have produced it)`);
}

/* optional: real browser, real clicks */
const live = process.argv.slice(2).find((a) => a.startsWith("--live="))?.split("=")[1] ||
  (process.argv.includes("--live") ? process.argv[process.argv.indexOf("--live") + 1] : null);
if (live) {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    notes.push("playwright not installed — skipping the browser pass (npm i -D playwright && npx playwright install chromium)");
  }
  if (chromium) {
    const routes = [
      "/", "/library", "/library/the-orbit-way", "/library/build-this-site",
      "/library/the-orbit-way-film", "/library/the-orbit-incident", "/library/the-orbit-way-docx",
      "/read/the-orbit-way/chapter-1", "/read/the-orbit-way/chapter-8", "/read/the-orbit-way/glossary",
      "/read/build-this-site/part-06", "/book", "/chapter/7", "/workbook", "/reference", "/simulator?chapter=1", "/no-such-page",
    ];
    const browser = await chromium.launch();
    const page = await browser.newPage();
    const consoleErrors = [];
    const http404 = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 160)));
    page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message.slice(0, 160)));
    page.on("response", (r) => r.status() >= 400 && http404.push(`${r.status()} ${r.url().split("/").slice(-2).join("/")}`));
    for (const r of routes) {
      await page.goto(live.replace(/\/$/, "") + "/#" + r, { waitUntil: "load" });
      await page.waitForTimeout(450);
      const main = await page.locator("main").first().textContent().catch(() => "");
      if (!main || main.trim().length < 40) fail(`route ${r} rendered ${main ? main.trim().length : 0} characters`);
            // force lazy images to load, then assert they resolved
      const imgs = await page.evaluate(async () => {
        document.querySelectorAll("main img[loading]").forEach((i) => (i.loading = "eager"));
        window.scrollTo(0, document.body.scrollHeight);
        await Promise.all(
          Array.from(document.querySelectorAll("main img")).map(
            (i) => i.decode().catch(() => null)
          )
        );
        return Array.from(document.querySelectorAll("main img")).filter((i) => !i.naturalWidth).map((i) => i.getAttribute("src"));
      });
      if (imgs.length) fail(`route ${r}: ${imgs.length} broken image(s), e.g. ${imgs[0]}`);
    }
    // click through the nav like a person would
    await page.goto(live.replace(/\/$/, "") + "/#/", { waitUntil: "load" });
    for (const label of ["Library", "Read the book", "Study", "Workbook", "Reference"]) {
      await page.getByRole("link", { name: label, exact: true }).first().click().catch(() => fail(`nav link "${label}" not clickable`));
      await page.waitForTimeout(300);
    }
    const h1 = await page.locator("main h1").first().textContent().catch(() => "");
    if (!h1) fail("after clicking Reference, no h1 rendered");
    await browser.close();
    if (consoleErrors.length) fail(`console errors: ${consoleErrors.slice(0, 3).join(" | ")}`);
    if (http404.length) fail(`404s during the browser pass: ${Array.from(new Set(http404)).slice(0, 5).join(", ")}`);
    notes.push(`browser pass: 16 routes + nav clicks, ${http404.length} bad responses`);
  }
}

for (const n of notes) console.log("note " + n);
console.log(`\ndist/: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB, ${rel.filter((r) => r.endsWith(".mp4")).length} videos, ${rel.filter((r) => /fig-\d+/.test(r)).length} figures`);
for (const f of fails) console.log("FAIL " + f);
console.log(fails.length ? `${fails.length} problem(s)` : "smoke: dist/ looks whole");
process.exit(fails.length ? 1 : 0);
