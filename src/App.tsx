import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom"
import { useEffect } from "react"
import { Orbit } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { useWorkbook } from "@/lib/workbook-store"
import Home from "@/pages/Home"
import Library from "@/pages/Library"
import Work from "@/pages/Work"
import Reader from "@/pages/Reader"
import Book from "@/pages/Book"
import ChapterPage from "@/pages/ChapterPage"
import WorkbookPage from "@/pages/WorkbookPage"
import Reference from "@/pages/Reference"
import Simulator from "@/pages/Simulator"

const nav = [
  { to: "/library", label: "Library" },
  { to: "/read/the-orbit-way", label: "Read the book" },
  { to: "/book", label: "Study" },
  { to: "/workbook", label: "Workbook" },
  { to: "/reference", label: "Reference" },
]

// Long labels are cramped on a phone: short form for the compact bar.
const navShort: Record<string, string> = {
  "/library": "Library",
  "/read/the-orbit-way": "Read",
  "/book": "Study",
  "/workbook": "Drill",
  "/reference": "Cheat",
}

export default function App() {
  const { overall } = useWorkbook()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Orbit className="size-5 text-primary" /> The Orbit Way
          </Link>
          <nav aria-label="Main" className="flex min-w-0 gap-1 overflow-x-auto">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                aria-label={n.label}
                title={n.label}
                className={({ isActive }) =>
                  cn(buttonVariants({ variant: isActive ? "secondary" : "ghost", size: "sm" }), "shrink-0")
                }
              >
                <span className="hidden md:inline" aria-hidden>{n.label}</span>
                <span className="md:hidden" aria-hidden>{navShort[n.to]}</span>
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden w-40 items-center gap-2 sm:flex">
            <Progress value={overall} />
            <span className="text-xs text-muted-foreground tabular-nums">{overall}%</span>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:workId" element={<Work />} />
          <Route path="/read/:workId" element={<Reader />} />
          <Route path="/read/:workId/:sectionId" element={<Reader />} />
          <Route path="/book" element={<Book />} />
          <Route path="/chapter/:n" element={<ChapterPage />} />
          <Route path="/workbook" element={<WorkbookPage />} />
          <Route path="/reference" element={<Reference />} />
          <Route path="/simulator" element={<Simulator />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Separator />
      <footer className="mx-auto w-full max-w-5xl px-4 py-6 text-xs text-muted-foreground">
        <em>The Orbit Way</em> (Draft Edition) by Sean Wong — book, workbook, videos and the build
        tutorial in one place. Your answers and reading position are stored only in this browser.
        <span className="mt-1 block">
          <Link to="/library" className="hover:text-foreground">Library</Link> ·{" "}
          <Link to="/read/build-this-site/part-01" className="hover:text-foreground">How this site was built</Link> ·{" "}
          <a href="documents/The_Orbit_Way.docx" download className="hover:text-foreground">Manuscript (.docx)</a> ·{" "}
          <a href="https://github.com/seanwhs/The-Orbit-Way" className="hover:text-foreground">Source</a>
        </span>
      </footer>
    </div>
  )
}
