import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { genieGates, glossary, novaGates, principles, riskTiers, roadmap, zones } from "@/data/reference"

export default function Reference() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Quick reference</h1>
      <Tabs defaultValue="tiers">
        <TabsList>
          <TabsTrigger value="tiers">Risk tiers</TabsTrigger>
          <TabsTrigger value="zones">Zones</TabsTrigger>
          <TabsTrigger value="gates">Gates</TabsTrigger>
          <TabsTrigger value="principles">Principles</TabsTrigger>
          <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
          <TabsTrigger value="glossary">Glossary</TabsTrigger>
        </TabsList>

        <TabsContent value="tiers" className="pt-4">
          <Table>
            <TableHeader><TableRow><TableHead>Tier</TableHead><TableHead>Examples</TableHead><TableHead>Human approval?</TableHead></TableRow></TableHeader>
            <TableBody>{riskTiers.map((r) => (
              <TableRow key={r.tier}><TableCell><Badge>{r.tier}</Badge></TableCell><TableCell>{r.examples}</TableCell><TableCell>{r.approval}</TableCell></TableRow>
            ))}</TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="zones" className="pt-4">
          <Table>
            <TableHeader><TableRow><TableHead>Zone</TableHead><TableHead>Store</TableHead><TableHead>Default readers</TableHead><TableHead>Default writers</TableHead></TableRow></TableHeader>
            <TableBody>{zones.map((z) => (
              <TableRow key={z.zone}><TableCell className="font-medium">{z.zone}</TableCell><TableCell>{z.store}</TableCell><TableCell>{z.readers}</TableCell><TableCell>{z.writers}</TableCell></TableRow>
            ))}</TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="gates" className="space-y-6 pt-4">
          <Table>
            <TableHeader><TableRow><TableHead>NOVA gate</TableHead><TableHead>Core evidence</TableHead><TableHead>Approver</TableHead></TableRow></TableHeader>
            <TableBody>{novaGates.map((g) => (
              <TableRow key={g.gate}><TableCell className="font-medium">{g.gate}</TableCell><TableCell>{g.evidence}</TableCell><TableCell>{g.approver}</TableCell></TableRow>
            ))}</TableBody>
          </Table>
          <Card>
            <CardHeader><CardTitle>GENIE's seven release gates</CardTitle><CardDescription>All SENTINEL-enforced; none can be skipped.</CardDescription></CardHeader>
            <CardContent className="flex flex-wrap gap-2">{genieGates.map((g, i) => <Badge key={g} variant="outline">{i + 1}. {g}</Badge>)}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="principles" className="pt-4">
          <Table>
            <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Principle</TableHead><TableHead>What it forbids / requires</TableHead></TableRow></TableHeader>
            <TableBody>{principles.map(([p, d], i) => (
              <TableRow key={p}><TableCell>{i + 1}</TableCell><TableCell className="font-medium">{p}</TableCell><TableCell>{d}</TableCell></TableRow>
            ))}</TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="roadmap" className="pt-4">
          <Table>
            <TableHeader><TableRow><TableHead>Phase</TableHead><TableHead>Goal</TableHead><TableHead>Exit gate</TableHead></TableRow></TableHeader>
            <TableBody>{roadmap.map((r) => (
              <TableRow key={r.phase}><TableCell className="font-medium">{r.phase}</TableCell><TableCell>{r.goal}</TableCell><TableCell>{r.exit}</TableCell></TableRow>
            ))}</TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="glossary" className="pt-4">
          <ScrollArea className="h-[28rem] rounded-md border">
            <Table>
              <TableHeader><TableRow><TableHead>Term</TableHead><TableHead>Definition</TableHead></TableRow></TableHeader>
              <TableBody>{glossary.map(([t, d]) => (
                <TableRow key={t}><TableCell className="font-medium">{t}</TableCell><TableCell>{d}</TableCell></TableRow>
              ))}</TableBody>
            </Table>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  )
}
