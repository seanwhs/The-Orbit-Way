import { Link } from "react-router-dom"
import { BookText } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { chapters, parts } from "@/lib/book"
import { useWorkbook } from "@/lib/workbook-store"

/** The study view: every chapter with its four-question summary and workbook progress. */
export default function Book() {
  const { chapterProgress } = useWorkbook()
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-serif text-3xl font-bold tracking-tight">Study the book</h1>
        <p className="text-sm text-muted-foreground">
          Twenty-five chapters, six parts. Each row opens the workbook for that chapter; “Full text”
          opens the written chapter in the reader.
        </p>
      </div>
      <Accordion type="multiple" defaultValue={parts.map((_, i) => String(i))}>
        {parts.map((p, i) => (
          <AccordionItem key={p} value={String(i)}>
            <AccordionTrigger className="text-base">Part {i + 1} · {p}</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2">
                {chapters.filter((c) => c.part === i).map((c) => (
                  <li key={c.n} className="flex items-center gap-2 rounded-md border p-3 transition-colors hover:bg-accent">
                    <Badge variant="outline">{c.n}</Badge>
                    <Link to={`/chapter/${c.n}`} className="flex min-w-0 flex-1 flex-col no-underline">
                      <span className="truncate font-medium text-foreground">{c.title}</span>
                      <span className="truncate text-sm text-muted-foreground">{c.fq.what}</span>
                    </Link>
                    <Progress value={chapterProgress(c.n)} className="hidden w-20 sm:block" />
                    <Link
                      to={c.n ? `/read/the-orbit-way/chapter-${c.n}` : "/read/the-orbit-way"}
                      className="hidden shrink-0 items-center gap-1 rounded border border-primary/30 px-2 py-1 text-xs text-primary no-underline hover:bg-primary/10 sm:inline-flex"
                    >
                      <BookText className="size-3.5" /> Full text
                    </Link>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
