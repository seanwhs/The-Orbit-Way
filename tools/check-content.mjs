#!/usr/bin/env node
/**
 * Content validator — run it before you build, and in CI.
 *
 *     npm run content
 *
 * A static site has no server to catch a bad deploy, and one broken content reference can take
 * out every route (the registry is evaluated eagerly, before React mounts). This is the guard.
 *
 * Exit 0 = clean (warnings allowed). Exit 1 = a page would be wrong or blank.
 */
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const SRC = join(ROOT, "src");
const errors = [];
const warns = [];
const bad = (m) => errors.push(m);
const warn = (m) => warns.push(m);
const read = (p) => readFileSync(p, "utf8");
const sizes = new Map();

/* ------------------------------------------------------- registry (from source) */

const registry = read(join(SRC, "content", "registry.ts"));
const imported = [...registry.matchAll(/^import\s+(?:\{([^}]+)\}|(\w+))\s+from\s+"\.\/([\w/]+)"/gm)].map(
  (m) => (m[1] || m[2]).split(",")[0].trim()
);
const spread = registry.slice(registry.indexOf("export const works"), registry.indexOf("export const KIND_LABEL"));
const idsFromSource = new Map(); // workId -> kind, parsed out of the content modules

function moduleTexts(name) {
  const direct = join(SRC, "content", name + ".ts");
  return existsSync(direct) ? [read(direct)] : [];
}
for (const mod of ["videos", "comics", "documents"]) {
  for (const text of moduleTexts(mod)) {
    for (const m of text.matchAll(/id:\s*"([^"]+)",\s*\n\s*kind:\s*"(\w+)"/g)) idsFromSource.set(m[1], m[2]);
  }
}
idsFromSource.set("the-orbit-way", "book");
for (const t of moduleTexts("tutorials/index").concat([read(join(SRC, "content", "tutorials", "index.ts"))])) {
  if (t.includes('id: "build-this-site"')) {
    for (const m of t.matchAll(/id:\s*"(part-\d+)"/g)) idsFromSource.set(m[1], "course-section");
  }
}

/* ------------------------------------------------------- books */

const booksDir = join(SRC, "content", "books");
const manuscriptIds = new Set(
  [...registry.matchAll(/from\s+"\.\/([\w/.-]+)"/g)].filter((m) => m[1].startsWith("books/")).map((m) => m[1].split("/").pop())
);
let bookCount = 0;
for (const f of existsSync(booksDir) ? readdirSync(booksDir).filter((x) => x.endsWith(".json")) : []) {
  const id = f.replace(/\.json$/, "");
  bookCount++;
  if (!manuscriptIds.has(id)) warn(`book JSON not imported by registry: src/content/books/${f}`);
  const raw = JSON.parse(read(join(booksDir, f)));
  if (!raw.title) bad(`${id}: missing title`);
  if (!Array.isArray(raw.sections) || !raw.sections.length) bad(`${id}: no sections`);
  const seen = new Set();
  const parts = new Set((raw.parts || []).map((p) => p.idx));
  let chars = 0;
  let figures = 0;
  for (const s of raw.sections || []) {
    if (!s.id || !s.title) bad(`${id}: section without id/title`);
    if (seen.has(s.id)) bad(`${id}: duplicate section id "${s.id}"`);
    seen.add(s.id);
    if (s.part != null && !parts.has(s.part)) bad(`${id}/${s.id}: part ${s.part} is not in parts[]`);
    for (const b of s.blocks || []) {
      chars += JSON.stringify(b).length;
      if (!["h2", "h3", "p", "ul", "ol", "table", "callout", "code", "figure", "quote"].includes(b.t))
        bad(`${id}/${s.id}: unknown block type "${b.t}"`);
      if (b.t === "ul" || b.t === "ol") {
        if (!Array.isArray(b.items)) bad(`${id}/${s.id}: ${b.t} without items[]`);
        else chars += b.items.join("").length;
      }
      if (b.t === "p" || b.t === "h2" || b.t === "h3") {
        if (typeof b.x !== "string" || !b.x.trim()) bad(`${id}/${s.id}: empty ${b.t}`);
        chars += (b.x || "").length;
      }
      if (b.t === "code" && !(b.x || "").trim()) bad(`${id}/${s.id}: empty code block`);
      if (b.t === "callout") {
        if (!Array.isArray(b.body)) bad(`${id}/${s.id}: callout without body[]`);
        else chars += b.body.join("").length;
      }
      if (b.t === "table") {
        if (!Array.isArray(b.rows)) bad(`${id}/${s.id}: table without rows[]`);
        else {
          chars += b.rows.flat().join("").length;
          const width = (b.header || [])[0] === "" ? b.rows[0].length : b.header.length;
          if (b.header.length && b.rows.some((r) => r.length !== width))
            warn(`${id}/${s.id}: table row with ${r0(b.rows)} cells vs ${width} header cells`);
        }
      }
      if (b.t === "figure") {
        figures++;
        const p = join(PUB, "media", "books", id, b.src);
        if (!existsSync(p)) bad(`${id}/${s.id}: figure file missing: public/media/books/${id}/${b.src}`);
        sizes.set(p, (sizes.get(p) || 0) + 1);
      }
    }
  }
  console.log(
    `OK  book      ${id.padEnd(22)} ${String(raw.sections.length).padStart(3)} sections · ${chars.toLocaleString().padStart(9)} chars · ${figures} figures`
  );
}

/* ------------------------------------------------------- tutorials */

const tutDir = join(SRC, "content", "tutorials");
const tutIndex = read(join(tutDir, "index.ts"));
const listed = [...tutIndex.matchAll(/file:\s*"([^"]+\.md)"/g)].map((m) => m[1]);
const onDisk = readdirSync(tutDir).filter((f) => f.endsWith(".md"));
for (const f of listed) {
  const p = join(tutDir, f);
  if (!existsSync(p)) {
    bad(`tutorial part listed in FILES but missing: ${f}`);
    continue;
  }
  const text = read(p);
  if (!/^# /m.test(text)) bad(`${f}: no "# " title — the reader falls back to the filename`);
  const fences = (text.match(/^```/gm) || []).length;
  if (fences % 2) bad(`${f}: unbalanced code fence (${fences} \`\`\` markers)`);
  const cal = (text.match(/^:{2,}\s*$/gm) || []).length + (text.match(/^:{2,}\S/gm) || []).length;
  if (cal % 2) warn(`${f}: unbalanced callout markers (${cal})`);
  const L = text.split("\n");
  L.forEach((line, k) => {
    const isRow = /^\|/.test(line);
    const prevRow = /^\|/.test(L[k - 1] || "");
    if (isRow && !prevRow) {
      const sep = /^\|[\s:|-]+\|?\s*$/.test(L[k + 1] || "");
      if (!sep) bad(`${f}: table starting line ${k + 1} has no | --- | separator row after the header`);
    }
  });
}
for (const f of onDisk.filter((x) => !listed.includes(x))) warn(`tutorial file not registered in FILES: ${f}`);
if (listed.length)
  console.log(`OK  course    build-this-site      ${String(listed.length).padStart(3)} parts · ${onDisk.length} files on disk`);

/* ------------------------------------------------------- media + documents */

const titles = [];
for (const [id, kind] of idsFromSource) {
  if (kind === "course-section" || kind === "book") continue;
  const text = moduleTexts(kind === "video" ? "videos" : kind === "comic" ? "comics" : "documents").join("");
  const re = new RegExp(`id:\\s*"${id}",[\\s\\S]{0,600}?file:\\s*"([^"]+)"|id:\\s*"${id}",[\\s\\S]{0,600}?href:\\s*"([^"]+)"|id:\\s*"${id}",[\\s\\S]{0,900}?image:\\s*"([^"]+)"`);
  const m = text.match(re);
  if (!m) {
    warn(`${kind} ${id}: could not find a file reference to check`);
    continue;
  }
  const rel = m[1] || m[2] || m[3];
  const abs = join(PUB, rel.replace(/^\.?\//, ""));
  if (!existsSync(abs)) {
    warn(`${kind} ${id}: ${abs.includes("/media/") ? "media file not in the repo" : "file missing"}: public/${rel}`);
    continue;
  }
  const mb = statSync(abs).size / 1048576;
  if (mb > 95) bad(`${kind} ${id}: ${rel} is ${mb.toFixed(1)} MB — GitHub rejects files over 100 MB`);
  else if (mb > 50) warn(`${kind} ${id}: ${rel} is ${mb.toFixed(1)} MB — consider a Release asset or R2 (see MEDIA.md)`);
}

/* ------------------------------------------------------- covers + documents referenced by the registry */
const contentFiles = readdirSync(join(SRC, "content"))
  .filter((f) => /\.(ts|json)$/.test(f))
  .flatMap((f) => {
    const p = join(SRC, "content", f);
    return statSync(p).isDirectory() ? readdirSync(p).filter((x) => x.endsWith(".ts")).map((x) => join(p, x)) : [p];
  });
for (const f of contentFiles) {
  const t = read(f);
  for (const m of t.matchAll(/cover:\s*"([^"]+)"/g)) {
    if (!existsSync(join(PUB, m[1].replace(/^\.?\//, "")))) bad(`${relative(ROOT, f)}: cover missing: public/${m[1]}`);
  }
  for (const m of t.matchAll(/href:\s*"(documents\/[^"]+)"/g)) {
    if (!existsSync(join(PUB, m[1]))) bad(`${relative(ROOT, f)}: document missing: public/${m[1]}`);
  }
}

/* ------------------------------------------------------- internal routes used in TSX */

const ROUTES = ["/", "/library", "/book", "/workbook", "/reference", "/study", "/simulator"];
const tsx = readdirSync(join(SRC, "pages"))
  .filter((f) => /\.(tsx|ts)$/.test(f))
  .map((f) => [join(SRC, "pages", f), read(join(SRC, "pages", f))])
  .concat([
    [join(SRC, "App.tsx"), read(join(SRC, "App.tsx"))],
    [join(SRC, "ui", "work-card.tsx"), read(join(SRC, "ui", "work-card.tsx"))],
  ]);
for (const [file, text] of tsx) {
  for (const m of text.matchAll(/(?:to|href)=\{"?"(\/[a-z0-9\-/_]*)"?/g)) {
    const target = m[1];
    if (target.startsWith("/read/") || target.startsWith("/library/") || target.startsWith("/chapter/")) {
      const seg = target.split("/")[2];
      if (target.startsWith("/library/") && !idsFromSource.has(seg) && !manuscriptIds.has(seg) && seg !== "")
        bad(`${relative(ROOT, file)}: links to /library/${seg}, which is not registered`);
      continue;
    }
    if (!ROUTES.includes(target) && !target.startsWith("/documents/") && !target.startsWith("/media/"))
      bad(`${relative(ROOT, file)}: link to "${target}" has no route`);
  }
}

/* ------------------------------------------------------- study data vs manuscript */

const study = JSON.parse(read(join(SRC, "data", "book.json")));
const orbit = JSON.parse(read(join(booksDir, "the-orbit-way.json")));
if (study.parts.length !== orbit.parts.length)
  bad(`parts differ: data/book.json has ${study.parts.length}, manuscript has ${orbit.parts.length}`);
else if (JSON.stringify(study.parts) !== JSON.stringify(orbit.parts.map((p) => p.title)))
  warn(`part titles differ between the workbook and the manuscript (they are joined by index)`);
for (const c of study.chapters) {
  const s = orbit.sections.find((x) => x.n === c.n);
  if (!s) bad(`study chapter ${c.n} has no manuscript section`);
  else if (s.title !== c.title) titles.push(c.n);
  if (!["front", "chapter", "back"].includes(s.kind)) bad(`section ${s.id} has kind "${s.kind}"`);
}
if (titles.length)
  console.log(`OK  chapters ${titles.length} of ${study.chapters.length} use a longer title in the manuscript than in the workbook (reader shows the manuscript wording)`);

/* ------------------------------------------------------- housekeeping */

const pkg = JSON.parse(read(join(ROOT, "package.json")));
if (!pkg.overrides?.react) warn("package.json: no react override — nested deps may install a second React");
if (!existsSync(join(ROOT, "package-lock.json"))) warn("package-lock.json is missing; CI cannot use npm ci");
if (!existsSync(join(PUB, ".nojekyll"))) bad("public/.nojekyll is missing; Pages will run Jekyll over the build");
if (!existsSync(join(PUB, "404.html"))) warn("public/404.html is missing; deep links outside the hash will 404");
const wf = read(join(ROOT, ".github", "workflows", "deploy.yml"));
if (!/path:\s*dist/.test(wf)) bad("deploy workflow does not publish dist/");
if (!/npm ci/.test(wf)) warn("deploy workflow uses npm install; prefer npm ci with the lockfile");
if (/\/home\/|C:\\Users/.test(registry + read(join(SRC, "lib", "book.ts")))) bad("absolute local path found in source");

/* ------------------------------------------------------- report */

const biggest = [...sizes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
if (biggest.length) console.log(`    most-referenced figures: ${biggest.map(([p, n]) => `${relative(PUB, p)}×${n}`).join(", ")}`);
for (const w of warns) console.log("WARN " + w);
for (const e of errors) console.log("FAIL " + e);
console.log(`\n${errors.length} error(s), ${warns.length} warning(s)`);
process.exit(errors.length ? 1 : 0);

function r0(rows) {
  return rows.length ? rows[rows.length - 1].length : 0;
}
