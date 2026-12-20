import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { HashRouter } from "react-router-dom"
import "./index.css"
import App from "./App"
import { ErrorBoundary } from "@/components/error-boundary"
import { WorkbookProvider } from "@/lib/workbook-store"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <WorkbookProvider>
          <App />
        </WorkbookProvider>
      </HashRouter>
    </ErrorBoundary>
  </StrictMode>
)
