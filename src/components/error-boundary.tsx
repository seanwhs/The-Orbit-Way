import { Component, type ReactNode } from "react"
import { TriangleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-xl space-y-4 p-6">
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>Something went wrong on this page</AlertTitle>
          <AlertDescription>
            <pre className="whitespace-pre-wrap text-xs">{this.state.error.message}</pre>
          </AlertDescription>
        </Alert>
        <Button onClick={() => { window.location.hash = "#/"; window.location.reload() }}>Back to home</Button>
      </div>
    )
  }
}
