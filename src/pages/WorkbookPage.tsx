import { Link } from "react-router-dom"
import { Download, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { chapters, parts } from "@/lib/book"
import { buildMarkdown, download } from "@/lib/export-markdown"
import { useWorkbook } from "@/lib/workbook-store"

export default function WorkbookPage() {
  const { state, overall, chapterProgress, reset } = useWorkbook()
  const quizScore = chapters.filter((c) => state.quiz[c.n] === c.quiz.a).length
  const answered = Object.keys(state.quiz).length

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">My workbook</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader><CardDescription>Overall</CardDescription><CardTitle className="text-3xl">{overall}%</CardTitle></CardHeader><CardContent><Progress value={overall} /></CardContent></Card>
        <Card><CardHeader><CardDescription>Quiz score</CardDescription><CardTitle className="text-3xl">{quizScore} / {chapters.length}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">{answered} answered</CardContent></Card>
        <Card>
          <CardHeader><CardDescription>Export</CardDescription><CardTitle>Take it with you</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => download("orbit-way-workbook.md", buildMarkdown(state))}><Download /> Markdown</Button>
            <Button size="sm" variant="secondary" asChild><a href="./The_Orbit_Way_Companion_Workbook.docx" download>Printable .docx</a></Button>
            <Button size="sm" variant="outline" onClick={() => { if (confirm("Erase all workbook answers in this browser?")) reset() }}><RotateCcw /> Reset</Button>
          </CardContent>
        </Card>
      </div>

      <Table>
        <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Chapter</TableHead><TableHead>Part</TableHead><TableHead className="w-40">Progress</TableHead></TableRow></TableHeader>
        <TableBody>
          {chapters.map((c) => (
            <TableRow key={c.n}>
              <TableCell>{c.n}</TableCell>
              <TableCell><Link className="font-medium hover:underline" to={`/chapter/${c.n}`}>{c.title}</Link></TableCell>
              <TableCell className="text-muted-foreground">{parts[c.part]}</TableCell>
              <TableCell><Progress value={chapterProgress(c.n)} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
