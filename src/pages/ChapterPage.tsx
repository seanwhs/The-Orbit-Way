import { Link, useParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, BookText, CheckCircle2, Lightbulb, Orbit, XCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { chapters, getChapter, parts } from "@/lib/book"
import { useWorkbook } from "@/lib/workbook-store"

export default function ChapterPage() {
  const { n } = useParams()
  const num = Number(n)
  const c = getChapter(num)
  const { state, setNote, setCheck, setQuiz, chapterProgress } = useWorkbook()
  if (!c) return <p>Chapter not found.</p>

  const key = (s: string) => `c${c.n}:${s}`
  const note = (s: string, label: string, prompt: string) => (
    <div key={s} className="space-y-2">
      <Label htmlFor={key(s)}>{label}</Label>
      <p className="text-sm text-muted-foreground">{prompt}</p>
      <Textarea id={key(s)} value={state.notes[key(s)] || ""} onChange={(e) => setNote(key(s), e.target.value)} placeholder="Write in your own words…" />
    </div>
  )
  const picked = state.quiz[c.n]
  const prev = chapters.find((x) => x.n === c.n - 1)
  const next = chapters.find((x) => x.n === c.n + 1)

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="secondary">Part {c.part + 1} · {parts[c.part]}</Badge>
        <h1 className="text-3xl font-bold tracking-tight">{c.n}. {c.title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <Progress value={chapterProgress(c.n)} className="max-w-xs" />
          <span className="text-xs text-muted-foreground">{chapterProgress(c.n)}% of workbook done</span>
          <Button asChild size="sm" variant="outline">
            <Link to={`/read/the-orbit-way/chapter-${c.n}`}><BookText /> Read the full chapter</Link>
          </Button>
          <Button asChild size="sm" variant="secondary">
            <Link to={`/simulator?chapter=${c.n}`}><Orbit /> Launch 3D simulation</Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="read">
        <TabsList>
          <TabsTrigger value="read">Read</TabsTrigger>
          <TabsTrigger value="workbook">Workbook</TabsTrigger>
          <TabsTrigger value="quiz">Quiz</TabsTrigger>
        </TabsList>

        <TabsContent value="read" className="space-y-5 pt-4">
          <Accordion type="single" collapsible defaultValue="what">
            {(["what", "why", "when", "how"] as const).map((k) => (
              <AccordionItem key={k} value={k}>
                <AccordionTrigger className="capitalize">{k}</AccordionTrigger>
                <AccordionContent>{c.fq[k]}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <Alert>
            <Lightbulb />
            <AlertTitle>Key takeaway</AlertTitle>
            <AlertDescription>{c.takeaway}</AlertDescription>
          </Alert>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">Key terms:</span>
            {c.terms.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
          </div>
        </TabsContent>

        <TabsContent value="workbook" className="space-y-5 pt-4">
          <Card>
            <CardHeader>
              <CardTitle>Four-question notes</CardTitle>
              <CardDescription>Answer before you check the Read tab.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {note("what", "What is it?", "A plain-English definition and a mental model.")}
              {note("why", "Why does it matter?", "The problem it solves, and what happens if you get it wrong.")}
              {note("when", "When do you use it (and not)?", "Where it earns its cost and where it does not.")}
              {note("how", "How does it work?", "A short step-by-step walkthrough.")}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Reflect</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              {note("r0", "Reflection 1", c.reflect[0])}
              {note("r1", "Reflection 2", c.reflect[1])}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Apply it</CardTitle></CardHeader>
            <CardContent className="space-y-5">{note("apply", "Exercise", c.apply)}</CardContent>
          </Card>
          <div className="flex items-center gap-2">
            <Checkbox id={key("done")} checked={!!state.checks[key("done")]} onCheckedChange={(v) => setCheck(key("done"), v === true)} />
            <Label htmlFor={key("done")}>I can explain this chapter without my notes.</Label>
          </div>
        </TabsContent>

        <TabsContent value="quiz" className="space-y-4 pt-4">
          <Card>
            <CardHeader><CardTitle>{c.quiz.q}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {c.quiz.opts.map((o, i) => (
                <Button key={o} variant={picked === i ? "secondary" : "outline"} className="h-auto w-full justify-start whitespace-normal py-2 text-left" onClick={() => setQuiz(c.n, i)}>
                  {o}
                </Button>
              ))}
            </CardContent>
          </Card>
          {picked !== undefined && (
            <Alert variant={picked === c.quiz.a ? "default" : "destructive"}>
              {picked === c.quiz.a ? <CheckCircle2 /> : <XCircle />}
              <AlertTitle>{picked === c.quiz.a ? "Correct" : "Not quite"}</AlertTitle>
              <AlertDescription>{picked === c.quiz.a ? c.quiz.why : `Correct answer: ${c.quiz.opts[c.quiz.a]}. ${c.quiz.why}`}</AlertDescription>
            </Alert>
          )}
        </TabsContent>
      </Tabs>

      <div className="flex justify-between pt-4">
        {prev ? <Button asChild variant="outline"><Link to={`/chapter/${prev.n}`}><ArrowLeft /> {prev.n}. {prev.title}</Link></Button> : <span />}
        {next ? <Button asChild variant="outline"><Link to={`/chapter/${next.n}`}>{next.n}. {next.title} <ArrowRight /></Link></Button> : <span />}
      </div>
    </div>
  )
}
