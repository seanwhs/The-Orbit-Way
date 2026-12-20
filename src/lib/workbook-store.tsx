import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { chapters } from "@/lib/book"

type State = {
  notes: Record<string, string>
  checks: Record<string, boolean>
  quiz: Record<number, number>
}
const KEY = "orbit-way-workbook-v1"
const empty: State = { notes: {}, checks: {}, quiz: {} }

type Ctx = {
  state: State
  setNote: (k: string, v: string) => void
  setCheck: (k: string, v: boolean) => void
  setQuiz: (n: number, i: number) => void
  reset: () => void
  chapterProgress: (n: number) => number
  overall: number
}
const WorkbookContext = createContext<Ctx | null>(null)

// Items per chapter: 4 four-question notes, 2 reflections, 1 apply, 1 quiz answered, 1 "I can explain" check.
export const itemKeys = (n: number) => ({
  notes: ["what", "why", "when", "how", "r0", "r1", "apply"].map((s) => `c${n}:${s}`),
  check: `c${n}:done`,
})

export function WorkbookProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => {
    try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") } } catch { return empty }
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  const setNote = useCallback((k: string, v: string) => setState((s) => ({ ...s, notes: { ...s.notes, [k]: v } })), [])
  const setCheck = useCallback((k: string, v: boolean) => setState((s) => ({ ...s, checks: { ...s.checks, [k]: v } })), [])
  const setQuiz = useCallback((n: number, i: number) => setState((s) => ({ ...s, quiz: { ...s.quiz, [n]: i } })), [])
  const reset = useCallback(() => setState(empty), [])

  const chapterProgress = useCallback((n: number) => {
    const { notes, check } = itemKeys(n)
    const done = notes.filter((k) => (state.notes[k] || "").trim().length > 0).length
      + (state.quiz[n] !== undefined ? 1 : 0) + (state.checks[check] ? 1 : 0)
    return Math.round((done / (notes.length + 2)) * 100)
  }, [state])

  const overall = useMemo(
    () => Math.round(chapters.reduce((a, c) => a + chapterProgress(c.n), 0) / chapters.length),
    [chapterProgress]
  )

  return (
    <WorkbookContext.Provider value={{ state, setNote, setCheck, setQuiz, reset, chapterProgress, overall }}>
      {children}
    </WorkbookContext.Provider>
  )
}

export function useWorkbook() {
  const ctx = useContext(WorkbookContext)
  if (!ctx) throw new Error("useWorkbook must be used inside WorkbookProvider")
  return ctx
}
