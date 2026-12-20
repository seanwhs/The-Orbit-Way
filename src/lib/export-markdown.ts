import { chapters, parts } from "@/lib/book"

type S = { notes: Record<string, string>; checks: Record<string, boolean>; quiz: Record<number, number> }

export function buildMarkdown(s: S) {
  const out: string[] = ["# The Orbit Way — My Companion Workbook", ""]
  let part = -1
  for (const c of chapters) {
    if (c.part !== part) { part = c.part; out.push(`## Part ${part + 1}: ${parts[part]}`, "") }
    const n = (k: string) => (s.notes[`c${c.n}:${k}`] || "_(blank)_")
    out.push(`### ${c.n}. ${c.title}`, "",
      `**What:** ${n("what")}`, "", `**Why:** ${n("why")}`, "", `**When:** ${n("when")}`, "", `**How:** ${n("how")}`, "",
      `**Reflect 1** — ${c.reflect[0]}`, n("r0"), "",
      `**Reflect 2** — ${c.reflect[1]}`, n("r1"), "",
      `**Apply** — ${c.apply}`, n("apply"), "",
      `**Quiz** — ${c.quiz.q} ${s.quiz[c.n] === undefined ? "(unanswered)" : `You chose: ${c.quiz.opts[s.quiz[c.n]]} ${s.quiz[c.n] === c.quiz.a ? "✔" : "✘"}`}`, "",
      `Can explain without notes: ${s.checks[`c${c.n}:done`] ? "yes" : "not yet"}`, "")
  }
  return out.join("\n")
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }))
  const a = document.createElement("a")
  a.href = url; a.download = name; a.click()
  URL.revokeObjectURL(url)
}
