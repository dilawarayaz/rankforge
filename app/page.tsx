"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { NodeT, EdgeT, iterate, initialRank, converge, surferWalk, inDegree } from "../lib/pagerank";

const PRESETS: Record<string, { nodes: NodeT[]; edges: EdgeT[]; blurb: string }> = {
  web: {
    blurb: "A mini web: a news site, a blog, a shop, docs and a forum linking to each other.",
    nodes: [
      { id: "news", label: "News", x: 50, y: 14 }, { id: "blog", label: "Blog", x: 16, y: 38 },
      { id: "shop", label: "Shop", x: 84, y: 38 }, { id: "docs", label: "Docs", x: 30, y: 78 },
      { id: "forum", label: "Forum", x: 70, y: 78 }, { id: "wiki", label: "Wiki", x: 50, y: 52 },
    ],
    edges: [
      { from: "blog", to: "news" }, { from: "blog", to: "wiki" }, { from: "news", to: "wiki" },
      { from: "shop", to: "news" }, { from: "forum", to: "docs" }, { from: "forum", to: "wiki" },
      { from: "docs", to: "wiki" }, { from: "docs", to: "forum" }, { from: "wiki", to: "docs" },
      { from: "news", to: "shop" },
    ],
  },
  social: {
    blurb: "Followers as links: who is actually influential, not just loud?",
    nodes: [
      { id: "ana", label: "Ana", x: 50, y: 14 }, { id: "ben", label: "Ben", x: 15, y: 45 },
      { id: "cy", label: "Cy", x: 85, y: 45 }, { id: "dee", label: "Dee", x: 32, y: 82 },
      { id: "eli", label: "Eli", x: 68, y: 82 },
    ],
    edges: [
      { from: "ben", to: "ana" }, { from: "cy", to: "ana" }, { from: "dee", to: "ana" },
      { from: "ana", to: "cy" }, { from: "eli", to: "cy" }, { from: "dee", to: "ben" },
      { from: "eli", to: "dee" }, { from: "ben", to: "dee" },
    ],
  },
  papers: {
    blurb: "Research citations: a paper cited by important papers outranks one cited by obscure ones.",
    nodes: [
      { id: "p2024", label: "Paper '24", x: 18, y: 20 }, { id: "p2023", label: "Paper '23", x: 82, y: 20 },
      { id: "p2020", label: "Paper '20", x: 50, y: 48 }, { id: "p2015", label: "Paper '15", x: 28, y: 82 },
      { id: "p2010", label: "Paper '10", x: 72, y: 82 },
    ],
    edges: [
      { from: "p2024", to: "p2020" }, { from: "p2024", to: "p2015" }, { from: "p2023", to: "p2020" },
      { from: "p2020", to: "p2015" }, { from: "p2020", to: "p2010" }, { from: "p2015", to: "p2010" },
    ],
  },
  trap: {
    blurb: "The link trap: two pages linking only to each other hoard rank — damping is what saves the surfer.",
    nodes: [
      { id: "home", label: "Home", x: 50, y: 14 }, { id: "about", label: "About", x: 16, y: 50 },
      { id: "trap1", label: "Trap A", x: 70, y: 62 }, { id: "trap2", label: "Trap B", x: 88, y: 30 },
      { id: "dead", label: "Dead end", x: 32, y: 85 },
    ],
    edges: [
      { from: "home", to: "about" }, { from: "home", to: "trap1" }, { from: "about", to: "home" },
      { from: "about", to: "dead" }, { from: "trap1", to: "trap2" }, { from: "trap2", to: "trap1" },
    ],
  },
};

const COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#22d3ee", "#f472b6", "#a3e635", "#facc15", "#818cf8"];

export default function Page() {
  const [preset, setPreset] = useState("web");
  const [nodes, setNodes] = useState<NodeT[]>(PRESETS.web.nodes);
  const [edges, setEdges] = useState<EdgeT[]>(PRESETS.web.edges);
  const [damping, setDamping] = useState(0.85);
  const [rank, setRank] = useState<Record<string, number>>(() => initialRank(PRESETS.web.nodes));
  const [iter, setIter] = useState(0);
  const [delta, setDelta] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [surfer, setSurfer] = useState<{ visits: Record<string, number>; steps: number } | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const final = useMemo(() => converge(nodes, edges, damping), [nodes, edges, damping]);
  const indeg = useMemo(() => inDegree(nodes, edges), [nodes, edges]);
  const sorted = [...nodes].sort((a, b) => (rank[b.id] || 0) - (rank[a.id] || 0));
  const maxRank = Math.max(0.0001, ...nodes.map(n => rank[n.id] || 0));
  const converged = delta !== null && delta < 1e-6;

  function reset(ns = nodes, es = edges) {
    setRank(initialRank(ns)); setIter(0); setDelta(null); setPlaying(false); setSurfer(null); setHistory([]);
    void es;
  }
  function loadPreset(key: string) {
    setPreset(key); setNodes(PRESETS[key].nodes); setEdges(PRESETS[key].edges); setSelected(null);
    reset(PRESETS[key].nodes, PRESETS[key].edges);
  }
  function step() {
    setRank(prev => {
      const next = iterate(nodes, edges, prev, damping);
      const d = nodes.reduce((s, n) => s + Math.abs((next[n.id] || 0) - (prev[n.id] || 0)), 0);
      setDelta(d); setHistory(h => [...h.slice(-39), d]);
      if (d < 1e-6) setPlaying(false);
      return next;
    });
    setIter(i => i + 1);
  }
  useEffect(() => {
    if (playing) { timer.current = setInterval(step, 650); }
    return () => { if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, nodes, edges, damping]);

  function clickNode(id: string) {
    if (!selected) { setSelected(id); return; }
    if (selected === id) { setSelected(null); return; }
    const exists = edges.some(e => e.from === selected && e.to === id);
    const es = exists ? edges.filter(e => !(e.from === selected && e.to === id)) : [...edges, { from: selected, to: id }];
    setEdges(es); setSelected(null); reset(nodes, es);
  }
  function addNode() {
    const label = newLabel.trim(); if (!label || nodes.length >= 10) return;
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + nodes.length;
    const angle = (nodes.length / 10) * Math.PI * 2;
    const ns = [...nodes, { id, label, x: 50 + 38 * Math.cos(angle), y: 50 + 38 * Math.sin(angle) }];
    setNodes(ns); setNewLabel(""); reset(ns, edges);
  }
  function removeNode(id: string) {
    if (nodes.length <= 2) return;
    const ns = nodes.filter(n => n.id !== id); const es = edges.filter(e => e.from !== id && e.to !== id);
    setNodes(ns); setEdges(es); setSelected(null); reset(ns, es);
  }
  function runSurfer(steps: number) {
    const { visits } = surferWalk(nodes, edges, damping, steps, 42 + steps);
    setSurfer({ visits, steps });
  }
  function copyReport() {
    const lines = sorted.map((n, i) => `${i + 1}. ${n.label} — PageRank ${((final.rank[n.id] || 0) * 100).toFixed(2)}% (${indeg[n.id]} incoming links)`);
    navigator.clipboard?.writeText(`RankForge report (damping ${damping})\n${lines.join("\n")}`);
  }

  const pos = (id: string) => nodes.find(n => n.id === id)!;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-400">How search ranking really works</p>
        <h1 className="mt-2 text-5xl font-extrabold">Rank<span className="text-sky-400">Forge</span></h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-300">A page is important if important pages link to it. Build a link graph, watch PageRank flow through it iteration by iteration, then race a random surfer against the maths.</p>
      </header>

      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {Object.keys(PRESETS).map(k => (
          <button key={k} onClick={() => loadPreset(k)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${preset === k ? "bg-sky-500 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>
            {k === "web" ? "🌐 Mini web" : k === "social" ? "👥 Social" : k === "papers" ? "📄 Citations" : "🕸️ Link trap"}
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-sm text-slate-400">{PRESETS[preset].blurb}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="rounded-3xl bg-slate-900/80 p-4 ring-1 ring-slate-800 lg:col-span-3">
          <div className="relative h-[420px] overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#16213d,#070b18)]">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#64748b" /></marker></defs>
              {edges.map((e, i) => { const a = pos(e.from), b = pos(e.to); if (!a || !b) return null;
                const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, shrink = 7;
                return <line key={i} x1={a.x} y1={a.y} x2={b.x - dx / len * shrink} y2={b.y - dy / len * shrink} stroke="#475569" strokeWidth="0.45" markerEnd="url(#arr)" />; })}
            </svg>
            {nodes.map((n, i) => {
              const size = 52 + ((rank[n.id] || 0) / maxRank) * 44;
              return (
                <button key={n.id} onClick={() => clickNode(n.id)} title="Click, then click another node to add/remove a link"
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-center shadow-lg transition-all duration-500 ${selected === n.id ? "ring-4 ring-white" : ""}`}
                  style={{ left: `${n.x}%`, top: `${n.y}%`, width: size, height: size, background: COLORS[i % COLORS.length], color: "#0f172a" }}>
                  <span className="px-1 text-[11px] font-extrabold leading-tight">{n.label}</span>
                  <span className="text-[11px] font-bold">{((rank[n.id] || 0) * 100).toFixed(1)}%</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-slate-400">{selected ? <>Linking from <b className="text-white">{pos(selected)?.label}</b> — click a target node to add/remove that link.</> : "Tip: click one node, then another, to add or remove a link. Node size = current PageRank."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={newLabel} onChange={e => setNewLabel(e.target.value)} onKeyDown={e => e.key === "Enter" && addNode()} placeholder="New page name…" className="rounded-xl bg-slate-800 px-3 py-2 text-sm outline-none ring-sky-500 focus:ring-2" />
            <button onClick={addNode} className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold hover:bg-slate-700">+ Add page</button>
            {selected && <button onClick={() => removeNode(selected)} className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold">Delete {pos(selected)?.label}</button>}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-2">
          <div className="rounded-3xl bg-slate-900/80 p-5 ring-1 ring-slate-800">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Power iterations</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${converged ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-300"}`}>{converged ? "✓ Converged" : `Iteration ${iter}`}</span>
            </div>
            <p className="mt-1 text-sm text-slate-400">Change last step: {delta === null ? "—" : delta.toExponential(2)} · exact answer needs {final.iterations} iterations</p>
            {history.length > 1 && (
              <svg viewBox="0 0 100 24" className="mt-2 h-10 w-full">
                <polyline fill="none" stroke="#38bdf8" strokeWidth="1.6" points={history.map((d, i) => `${(i / (history.length - 1)) * 100},${22 - Math.min(20, Math.max(0, (Math.log10(d + 1e-12) + 12) * 1.8))}`).join(" ")} />
              </svg>
            )}
            <div className="mt-3 flex gap-2">
              <button onClick={() => setPlaying(p => !p)} className="flex-1 rounded-xl bg-sky-500 py-2.5 font-bold text-white hover:bg-sky-400">{playing ? "⏸ Pause" : "▶ Animate"}</button>
              <button onClick={step} className="flex-1 rounded-xl bg-slate-800 py-2.5 font-semibold hover:bg-slate-700">Step once</button>
              <button onClick={() => reset()} className="flex-1 rounded-xl bg-slate-800 py-2.5 font-semibold hover:bg-slate-700">Reset</button>
            </div>
            <label className="mt-5 block text-sm font-semibold">Damping factor: {damping.toFixed(2)} <span className="font-normal text-slate-400">(chance the surfer follows a link instead of teleporting — Google used 0.85)</span></label>
            <input type="range" min={0.05} max={0.99} step={0.01} value={damping} onChange={e => { setDamping(parseFloat(e.target.value)); reset(); }} className="w-full accent-sky-400" />
          </div>

          <div className="rounded-3xl bg-slate-900/80 p-5 ring-1 ring-slate-800">
            <h2 className="font-bold">🏆 Ranking</h2>
            <div className="mt-3 space-y-2">
              {sorted.map((n, i) => (
                <div key={n.id}>
                  <div className="flex justify-between text-sm"><span>{i + 1}. {n.label} <span className="text-slate-500">· {indeg[n.id]} in-links</span></span><b>{((rank[n.id] || 0) * 100).toFixed(2)}%</b></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${((rank[n.id] || 0) / maxRank) * 100}%`, background: COLORS[nodes.indexOf(n) % COLORS.length] }} /></div>
                </div>
              ))}
            </div>
            <button onClick={copyReport} className="mt-4 w-full rounded-xl bg-slate-800 py-2 text-sm font-semibold hover:bg-slate-700">📋 Copy ranking report</button>
          </div>

          <div className="rounded-3xl bg-slate-900/80 p-5 ring-1 ring-slate-800">
            <h2 className="font-bold">🏄 Random surfer race</h2>
            <p className="mt-1 text-sm text-slate-400">Release a surfer who clicks random links (and sometimes teleports). Where they spend their time should match PageRank — that is the whole idea.</p>
            <div className="mt-3 flex gap-2">
              {[1000, 10000, 100000].map(s => <button key={s} onClick={() => runSurfer(s)} className="flex-1 rounded-xl bg-violet-600 py-2 text-sm font-bold hover:bg-violet-500">{s.toLocaleString()} steps</button>)}
            </div>
            {surfer && (
              <div className="mt-3 space-y-1.5 text-sm">
                {[...nodes].sort((a, b) => (surfer.visits[b.id] || 0) - (surfer.visits[a.id] || 0)).map(n => {
                  const share = (surfer.visits[n.id] || 0) / surfer.steps * 100; const pr = (final.rank[n.id] || 0) * 100;
                  return <div key={n.id} className="flex justify-between"><span>{n.label}</span><span>surfer <b className="text-violet-300">{share.toFixed(1)}%</b> · PageRank <b className="text-sky-300">{pr.toFixed(1)}%</b></span></div>;
                })}
                <p className="pt-1 text-xs text-slate-500">More steps → closer match. The maths is just the surfer, averaged forever.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {[["🔗 A link is a vote", "But not all votes are equal: a link from a high-rank page passes more rank, split between all its outgoing links."],
          ["🎲 Teleporting saves you", "With probability 1 − damping the surfer jumps anywhere. That stops rank getting trapped in loops or dead ends (try the Link trap preset at damping 0.99)."],
          ["🔁 Iterate to converge", "Start equal, repeatedly apply the rule, and the numbers settle — the same power-iteration idea behind search, recommendations and network science."]]
          .map(([t, b]) => <div key={t} className="rounded-3xl bg-slate-900/80 p-5 ring-1 ring-slate-800"><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-slate-400">{b}</p></div>)}
      </section>
      <footer className="mt-10 text-center text-sm text-slate-500">RankForge · Built with Next.js, TypeScript & Tailwind · Runs 100% in your browser — no data leaves your device.</footer>
    </main>
  );
}
