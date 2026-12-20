import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUp, ArrowDown, ArrowRight, ArrowUpRight, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getChapter } from "@/lib/book";
import "./simulator.css";

type Point3 = { x: number; y: number; z: number };
const BEACONS: Point3[] = [
  { x: -105, y: -38, z: 360 }, { x: 95, y: 48, z: 570 }, { x: -25, y: 75, z: 790 },
];

/** A small perspective-projected 3D flight exercise. React owns state; Canvas draws the scene. */
export default function Simulator() {
  const [params] = useSearchParams();
  const chapterNo = Number(params.get("chapter") || 1);
  const chapter = getChapter(chapterNo);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [position, setPosition] = useState<Point3>({ x: 0, y: 0, z: 0 });
  const [collected, setCollected] = useState<number[]>([]);
  const [message, setMessage] = useState("Pilot the probe through the field and collect all three signal beacons.");
  const keys = useRef<Set<string>>(new Set());
  const progress = collected.length;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(e.key)) e.preventDefault();
      keys.current.add(e.key.toLowerCase());
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    let frame = 0; let last = 0; let tick = 0; let x = position.x; let y = position.y; let z = position.z;
    const resize = () => { const r = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); const observer = new ResizeObserver(resize); observer.observe(canvas);
    const draw = (now: number) => {
      const dt = Math.min((now - (last || now)) / 16.67, 2); last = now; tick += dt;
      if (!paused && progress < 3) {
        const k = keys.current; const speed = k.has(" ") ? 5 : 2.6;
        if (k.has("arrowleft") || k.has("a")) x += speed * dt;
        if (k.has("arrowright") || k.has("d")) x -= speed * dt;
        if (k.has("arrowup") || k.has("w")) y += speed * dt;
        if (k.has("arrowdown") || k.has("s")) y -= speed * dt;
        z += 1.15 * dt;
        x = Math.max(-210, Math.min(210, x)); y = Math.max(-130, Math.min(130, y));
      }
      const w = canvas.clientWidth, h = canvas.clientHeight, cx = w / 2, cy = h / 2;
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#071329"); bg.addColorStop(1, "#15133a"); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // Perspective star field: near stars drift faster, reinforcing depth.
      for (let i = 0; i < 95; i++) { const sx = (i * 97.3 % w); const sy = (i * 53.7 + tick * (i % 3 + 0.5)) % h; ctx.fillStyle = `rgba(210,225,255,${0.25 + (i % 5) * 0.12})`; ctx.fillRect(sx, sy, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1); }
      const project = (p: Point3) => { const depth = Math.max(70, p.z - z + 460); const scale = 420 / depth; return { x: cx + (p.x - x) * scale, y: cy - (p.y - y) * scale, r: Math.max(2, 18 * scale) }; };
      // Wireframe navigation rings create a visible 3D reference frame.
      for (let ring = 0; ring < 5; ring++) { const depth = 260 + ring * 180; const scale = 420 / depth; ctx.beginPath(); ctx.ellipse(cx - x * scale, cy + y * scale, 240 * scale, 115 * scale, 0, 0, Math.PI * 2); ctx.strokeStyle = `rgba(116,151,255,${0.12 + ring * 0.025})`; ctx.lineWidth = 1; ctx.stroke(); }
      BEACONS.forEach((b, i) => { if (collected.includes(i)) return; const p = project({ ...b, z: b.z }); if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) return; const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 3); glow.addColorStop(0, "rgba(96,235,255,.95)"); glow.addColorStop(1, "rgba(96,235,255,0)"); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#a5f3fc"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#dffbff"; ctx.font = "11px sans-serif"; ctx.fillText(`SIGNAL ${i + 1}`, p.x + 12, p.y - 10); });
      // Probe is drawn as a simple 3D-looking ship at the centre of the viewport.
      ctx.save(); ctx.translate(cx, cy + 5); ctx.fillStyle = "#f5f3ff"; ctx.strokeStyle = "#9aa9ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(16, 17); ctx.lineTo(0, 10); ctx.lineTo(-16, 17); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#67e8f9"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = "12px ui-monospace, monospace"; ctx.fillText(`X ${Math.round(x)}  Y ${Math.round(y)}  DIST ${Math.round(z)}`, 18, h - 18);
      if (!paused && progress < 3) { BEACONS.forEach((b, i) => { if (!collected.includes(i) && Math.abs(b.z - z) < 28 && Math.abs(b.x - x) < 38 && Math.abs(b.y - y) < 34) { setPosition({ x, y, z }); setCollected(old => old.includes(i) ? old : [...old, i]); setMessage(`Signal beacon ${i + 1} secured. Keep going!`); } }); }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [paused, progress, collected, position]);

  const reset = () => { setCollected([]); setPosition({ x: 0, y: 0, z: 0 }); setPaused(false); setMessage("New flight started. Collect all three signal beacons."); keys.current.clear(); };
  return <div className="mx-auto max-w-5xl space-y-6">
    <div className="flex flex-wrap items-center gap-2"><Button asChild variant="ghost" size="sm"><Link to={chapter ? `/read/the-orbit-way/chapter-${chapterNo}` : "/library"}><ArrowLeft /> Back to chapter</Link></Button><Badge variant="secondary">Interactive 3D lab</Badge></div>
    <div><h1 className="text-3xl font-bold tracking-tight">Orbit Relay: 3D Mission</h1><p className="mt-2 text-muted-foreground">A hands-on spatial simulation. Navigate a probe through a signal field and retrieve three beacons.</p>{chapter && <p className="mt-1 text-sm">Companion to Chapter {chapter.n}: <strong>{chapter.title}</strong></p>}</div>
    <Card className="overflow-hidden border-slate-800 bg-[#071329] text-white"><CardContent className="p-0"><canvas ref={canvasRef} className="orbit-canvas" aria-label="Three-dimensional perspective space simulation" /><div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3"><div><p className="text-sm font-medium">Signal beacons: {progress}/3</p><div className="mt-2 flex gap-1">{BEACONS.map((_, i) => <span key={i} className={`h-2 w-12 rounded-full ${collected.includes(i) ? "bg-cyan-300" : "bg-white/20"}`} />)}</div></div><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setPaused(v => !v)}>{paused ? <Play /> : <Pause />}{paused ? "Resume" : "Pause"}</Button><Button size="sm" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10" onClick={reset}><RotateCcw /> Reset</Button></div></div></CardContent></Card>
    <div className="grid gap-4 md:grid-cols-2"><Card><CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-5"/> Mission status</CardTitle><CardDescription>{progress === 3 ? "Mission complete — all signals recovered." : message}</CardDescription></CardHeader><CardContent className="text-sm text-muted-foreground">{progress === 3 ? "You have completed the navigation exercise. Reset to try a different flight path." : "Use the keyboard or on-screen controls to steer. Hold Space for a short speed boost."}</CardContent></Card><Card><CardHeader><CardTitle>Flight controls</CardTitle><CardDescription>Move in the 3D field</CardDescription></CardHeader><CardContent className="space-y-3"><div className="flex justify-center"><Button variant="outline" size="icon" onPointerDown={() => keys.current.add("arrowup")} onPointerUp={() => keys.current.delete("arrowup")} onPointerLeave={() => keys.current.delete("arrowup")}><ArrowUp /></Button></div><div className="flex justify-center gap-2"><Button variant="outline" size="icon" onPointerDown={() => keys.current.add("arrowleft")} onPointerUp={() => keys.current.delete("arrowleft")} onPointerLeave={() => keys.current.delete("arrowleft")}><ArrowLeft /></Button><Button variant="outline" size="icon" onPointerDown={() => keys.current.add("arrowdown")} onPointerUp={() => keys.current.delete("arrowdown")} onPointerLeave={() => keys.current.delete("arrowdown")}><ArrowDown /></Button><Button variant="outline" size="icon" onPointerDown={() => keys.current.add("arrowright")} onPointerUp={() => keys.current.delete("arrowright")} onPointerLeave={() => keys.current.delete("arrowright")}><ArrowRight /></Button></div><p className="text-xs text-muted-foreground">Keyboard: WASD or arrow keys · Space: boost. On touch screens, press and hold a direction.</p></CardContent></Card></div>
    {chapter && <div className="flex flex-wrap gap-2"><Button asChild><Link to={`/chapter/${chapterNo}`}>Open Chapter {chapterNo} workbook <ArrowUpRight /></Link></Button><Button asChild variant="outline"><Link to="/workbook">View full workbook</Link></Button></div>}
  </div>;
}
