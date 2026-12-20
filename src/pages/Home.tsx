import { Link, useNavigate } from "react-router-dom"
import { ArrowRight, BookOpen, FileCheck2, UserCheck, Sparkles, PlayCircle, Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useWorkbook } from "@/lib/workbook-store"
import { cast } from "@/data/reference"
import { works, getWork } from "@/content/registry"
import { isWritten } from "@/content/types"
import { WorkCard } from "@/ui/work-card"
import { useLibrary, continuePoint, workProgress } from "@/lib/library-store"

const thesis = [
  { icon: Sparkles, title: "Assistants propose", text: "They research, draft, gather evidence and suggest next actions — but never execute consequential changes." },
  { icon: UserCheck, title: "Humans approve", text: "Every R2+ action needs a named human, bound to object, action, environment, version and parameters." },
  { icon: FileCheck2, title: "A ledger records", text: "A hash-chained, signed, append-only ledger captures each decision so it cannot be quietly rewritten." },
]

export default function Home() {
  const { overall } = useWorkbook()
  const lib = useLibrary()
  const nav = useNavigate()
  const resume = continuePoint(works, lib)
  const book = getWork("the-orbit-way")!
  const tutorial = getWork("build-this-site")!
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <Badge variant="secondary">Draft Edition · Agentic AI</Badge>
        <h1 className="text-4xl font-bold tracking-tight">The Orbit Way — Companion Workbook</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Building agentic AI systems where assistants propose, humans approve, and a ledger can't be quietly rewritten.
          Work through 25 chapters using the book's four-question framework: what, why, when, how.
        </p>
        <div className="flex flex-wrap gap-2">
          {resume ? (
            <Button onClick={() => nav("/read/" + resume.work.id + "/" + (resume.section?.id || ""))}>
              Continue {resume.work.title} · {workProgress(resume.work as never, lib)}%
            </Button>
          ) : (
            <Button asChild>
              <Link to="/read/the-orbit-way/chapter-1">Read chapter 1 <ArrowRight /></Link>
            </Button>
          )}
          <Button asChild variant="outline"><Link to="/library"><BookOpen /> Browse the library</Link></Button>
          <Button asChild variant="ghost"><Link to="/library/the-orbit-way-film"><PlayCircle /> Watch the film</Link></Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {thesis.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="size-5 text-primary" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Your progress</CardTitle>
          <CardDescription>
            {book.kind === "book" ? `${book.parts?.length} parts · ${book.sections.length} sections · ${workProgress(book, lib)}% read` : ""}
          </CardDescription>
          <CardDescription>Saved in this browser only.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Progress value={overall} /> <span className="tabular-nums text-sm">{overall}%</span>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-2xl font-semibold">In the library</h2>
          <Link to="/library" className="text-sm text-primary hover:underline">See all {works.length} works</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {works.slice(0, 4).map((w, i) => (
            <WorkCard key={w.id} w={w} className="animate-fade-up" stagger={i + 1} />
          ))}
        </div>
        <Card className="border-primary/25 bg-primary/5">
          <CardHeader className="flex-row items-center gap-3">
            <Wrench className="size-5 shrink-0 text-primary" />
            <div>
              <CardTitle>Want to build a site like this one?</CardTitle>
              <CardDescription>
                {isWritten(tutorial) ? tutorial.sections.length : 0} parts, from <code className="font-mono text-xs text-foreground/80">npm create vite</code> to a live
                GitHub Pages URL: content pipeline, reader UI, workbook storage, and the deploy
                workflow — including the trap list for blank pages.
              </CardDescription>
            </div>
            <Button asChild variant="outline" className="ml-auto shrink-0">
              <Link to="/library/build-this-site">Read the series</Link>
            </Button>
          </CardHeader>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">The cast: 4 + 1 + 1 + 4</h2>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Module</TableHead><TableHead>Real-world role</TableHead><TableHead>What it does</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {cast.map(([m, r, d]) => (
              <TableRow key={m}><TableCell className="font-medium">{m}</TableCell><TableCell>{r}</TableCell><TableCell>{d}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  )
}
