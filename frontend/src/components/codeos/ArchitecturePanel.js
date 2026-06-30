import { useEffect, useMemo, useState } from "react";
import ReactFlow, { Background, Controls, MiniMap, useNodesState, useEdgesState } from "reactflow";
import "reactflow/dist/style.css";
import { api } from "../../lib/api";
import KGNodeView from "./KGNodeView";
import { Loader2, AlertTriangle, Search, GitFork, Layers, Package, Network, Skull, Zap, X } from "lucide-react";

const nodeTypes = { kg: KGNodeView };
const VIEWS = [
  { k: "call", label: "Call Graph", icon: GitFork },
  { k: "dependency", label: "Dependency", icon: Network },
  { k: "package", label: "Package", icon: Package },
  { k: "service", label: "Service", icon: Layers },
];

function layoutForce(nodes, edges) {
  // Simple deterministic layout: group by type ring
  const types = {};
  nodes.forEach((n) => { (types[n.type] ||= []).push(n); });
  const groups = Object.keys(types);
  const pos = {};
  groups.forEach((g, gi) => {
    const r = (gi + 1) * 260;
    const arr = types[g];
    arr.forEach((n, i) => {
      const a = (i / Math.max(arr.length, 1)) * Math.PI * 2 + gi * 0.4;
      pos[n.id] = { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  });
  return nodes.map((n) => ({
    id: n.id, type: "kg", position: pos[n.id] || { x: 0, y: 0 },
    data: { id: n.id, type: n.type, label: n.name, file: n.file_path, highlight: n.metadata?.is_root },
  }));
}

function buildEdges(edges) {
  return edges.map((e) => ({
    id: e.id, source: e.source_id, target: e.target_id, label: e.type,
    labelStyle: { fill: "rgba(255,255,255,0.5)", fontSize: 9, fontFamily: "JetBrains Mono" },
    labelBgPadding: [2, 2], labelBgStyle: { fill: "#0A0A0A" },
    style: { stroke: e.metadata?.in_cycle ? "#FF3B30" : "rgba(255,255,255,0.18)", strokeWidth: e.metadata?.in_cycle ? 2 : 1.2 },
  }));
}

export default function ArchitecturePanel({ repoId, repoReady }) {
  const [view, setView] = useState("call");
  const [data, setData] = useState({ nodes: [], edges: [] });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [cycles, setCycles] = useState(null);
  const [deadCode, setDeadCode] = useState(null);
  const [impact, setImpact] = useState(null);
  const [flow, setFlow] = useState(null);
  const [side, setSide] = useState("cycles"); // cycles | dead | impact | flow

  const load = async (v) => {
    setLoading(true);
    try {
      const r = await api.get(`/repos/${repoId}/architecture/graph?view=${v}&limit=200`);
      setData(r.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { if (repoReady) load(view); /* eslint-disable-next-line */ }, [view, repoReady]);

  useEffect(() => {
    if (!repoReady) return;
    api.get(`/repos/${repoId}/architecture/cycles`).then((r) => setCycles(r.data));
    api.get(`/repos/${repoId}/architecture/dead-code`).then((r) => setDeadCode(r.data));
    // eslint-disable-next-line
  }, [repoReady, repoId]);

  // Annotate edges in cycle
  const annotated = useMemo(() => {
    const inCycle = new Set();
    (cycles?.cycles || []).forEach((c) => c.nodes.forEach((n) => inCycle.add(n.id)));
    return {
      nodes: data.nodes,
      edges: data.edges.map((e) => ({ ...e, metadata: { ...(e.metadata || {}), in_cycle: inCycle.has(e.source_id) && inCycle.has(e.target_id) } })),
    };
  }, [data, cycles]);

  // Search filter
  const filtered = useMemo(() => {
    if (!search.trim()) return annotated;
    const q = search.toLowerCase();
    const keep = annotated.nodes.filter((n) => (n.name || "").toLowerCase().includes(q) || (n.file_path || "").toLowerCase().includes(q));
    const ids = new Set(keep.map((n) => n.id));
    return { nodes: keep, edges: annotated.edges.filter((e) => ids.has(e.source_id) && ids.has(e.target_id)) };
  }, [annotated, search]);

  const flowNodes = useMemo(() => layoutForce(filtered.nodes, filtered.edges), [filtered]);
  const flowEdges = useMemo(() => buildEdges(filtered.edges), [filtered]);
  const [n, setN, onNodesChange] = useNodesState(flowNodes);
  const [e, setE, onEdgesChange] = useEdgesState(flowEdges);
  useEffect(() => { setN(flowNodes); setE(flowEdges); }, [flowNodes, flowEdges, setN, setE]);

  const onNodeClick = async (_, node) => {
    const realId = node.id;
    setSelected({ id: realId, label: node.data.label, file: node.data.file, type: node.data.type });
    setSide("impact");
    setImpact(null); setFlow(null);
    try {
      const r = await api.get(`/repos/${repoId}/architecture/impact/${realId}?depth=3`);
      setImpact(r.data);
    } catch {}
  };

  const traceFlow = async () => {
    if (!selected) return;
    setSide("flow"); setFlow(null);
    const r = await api.get(`/repos/${repoId}/architecture/flow/${selected.id}?depth=3`);
    setFlow(r.data);
    setData(r.data);  // replace graph view with the flow
  };

  return (
    <div className="space-y-3" data-testid="arch-panel">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex border border-white/10 rounded-sm overflow-hidden" data-testid="arch-view-toggle">
          {VIEWS.map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.k}
                data-testid={`arch-view-${v.k}`}
                onClick={() => setView(v.k)}
                className={`px-3 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${view === v.k ? "bg-[#00E5FF] text-black" : "bg-[#121212] text-white/60 hover:text-white"}`}
              >
                <Icon size={12} /> {v.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5 bg-[#0A0A0A] border border-white/10 rounded-sm px-2 py-1.5 flex-1 max-w-xs">
          <Search size={12} className="text-white/40" />
          <input
            data-testid="arch-search"
            value={search}
            onChange={(ev) => setSearch(ev.target.value)}
            placeholder="Filter nodes…"
            className="bg-transparent text-xs mono outline-none flex-1 text-white placeholder:text-white/30"
          />
        </div>
        <div className="text-[10px] mono text-white/40 ml-auto">{filtered.nodes.length} nodes · {filtered.edges.length} edges</div>
      </div>

      <div className="grid grid-cols-12 gap-3">
        {/* Graph */}
        <div className="col-span-12 lg:col-span-8 bg-[#0A0A0A] border border-white/10 rounded-sm dot-grid h-[560px] relative" data-testid="arch-graph">
          {loading && <div className="absolute inset-0 flex items-center justify-center text-white/40 z-10 bg-black/50"><Loader2 size={16} className="animate-spin mr-2" /> Loading…</div>}
          <ReactFlow nodes={n} edges={e} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onNodeClick={onNodeClick} fitView minZoom={0.1} proOptions={{ hideAttribution: true }}>
            <Background color="rgba(255,255,255,0.05)" gap={20} />
            <Controls className="!bg-[#121212] !border-white/10 [&>button]:!bg-[#121212] [&>button]:!border-white/10 [&>button]:!text-white" />
            <MiniMap maskColor="rgba(0,0,0,0.7)" style={{ background: "#0A0A0A", border: "1px solid rgba(255,255,255,0.1)" }} />
          </ReactFlow>
          {/* Legend */}
          <div className="absolute bottom-3 left-3 bg-[#121212]/95 border border-white/10 rounded-sm p-2 text-[10px] mono flex flex-wrap gap-3" data-testid="arch-legend">
            {[
              { l: "file", c: "#D500F9" }, { l: "class", c: "#2979FF" },
              { l: "function/method", c: "#FF9100" }, { l: "package", c: "#00E676" },
            ].map((x) => (
              <span key={x.l} className="flex items-center gap-1 text-white/60"><span className="w-2 h-2 rounded-full" style={{ background: x.c }} />{x.l}</span>
            ))}
            <span className="flex items-center gap-1 text-[#FF3B30]"><span className="w-2 h-2 rounded-full bg-[#FF3B30]" />cycle</span>
          </div>
        </div>

        {/* Right side intelligence panel */}
        <div className="col-span-12 lg:col-span-4 bg-[#121212] border border-white/10 rounded-sm flex flex-col h-[560px]" data-testid="arch-side">
          <div className="flex border-b border-white/10 text-[10px] mono uppercase tracking-[0.16em]">
            {[
              { k: "cycles", label: "Cycles", icon: AlertTriangle },
              { k: "dead", label: "Dead", icon: Skull },
              { k: "impact", label: "Impact", icon: Zap },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button key={t.k} data-testid={`arch-side-${t.k}`} onClick={() => setSide(t.k)}
                  className={`flex-1 px-2 py-2 flex items-center justify-center gap-1.5 ${side === t.k ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>
                  <Icon size={11} /> {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-auto p-3 text-xs">
            {side === "cycles" && (
              <div data-testid="arch-cycles">
                {!cycles ? <div className="text-white/40 flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />Analyzing…</div> :
                cycles.count === 0 ? <div className="text-[#34C759]">No circular dependencies detected 🎉</div> :
                <>
                  <div className="text-white/80 mb-2">{cycles.count} cycle{cycles.count > 1 ? "s" : ""} detected. Cycles are problematic because they couple modules into an inseparable unit — they break clean layering and make code hard to test, deploy, or refactor independently.</div>
                  {cycles.cycles.slice(0, 10).map((c, i) => (
                    <div key={i} className="border border-[#FF3B30]/30 bg-[#FF3B30]/5 rounded-sm p-2 mb-2" data-testid={`cycle-${i}`}>
                      <div className="text-[10px] mono text-[#FF3B30] uppercase tracking-[0.16em] mb-1">Cycle · {c.size} files</div>
                      {c.nodes.map((n) => <div key={n.id} className="mono text-white/70 truncate text-[11px]">{n.file_path}</div>)}
                    </div>
                  ))}
                </>}
              </div>
            )}
            {side === "dead" && (
              <div data-testid="arch-deadcode">
                {!deadCode ? <div className="text-white/40 flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />Analyzing…</div> :
                deadCode.count === 0 ? <div className="text-[#34C759]">No likely dead code detected.</div> :
                <>
                  <div className="text-white/60 mb-2">{deadCode.count} possibly-unused symbols. Static-analysis heuristic — verify before deleting.</div>
                  {deadCode.items.slice(0, 30).map((d, i) => (
                    <div key={i} className="border border-white/10 rounded-sm p-2 mb-1.5 hover:border-white/30" data-testid={`dead-${i}`}>
                      <div className="flex items-center justify-between">
                        <div className="text-white/90 truncate mono text-[11px]">{d.node.qualified_name}</div>
                        <span className="text-[10px] mono text-[#FFB300]">{Math.round(d.confidence * 100)}%</span>
                      </div>
                      <div className="text-[10px] text-white/40 truncate">{d.node.file_path}:{d.node.start_line}</div>
                    </div>
                  ))}
                </>}
              </div>
            )}
            {side === "impact" && (
              <div data-testid="arch-impact">
                {!selected ? <div className="text-white/40">Click a node in the graph to see impact analysis.</div> :
                !impact ? <div className="text-white/40 flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />Analyzing…</div> :
                <>
                  <div className="flex items-start justify-between mb-2">
                    <div className="min-w-0">
                      <div className="text-[10px] mono text-white/40 uppercase tracking-[0.16em]">Selected</div>
                      <div className="text-sm mono text-white truncate" title={selected.label}>{selected.label}</div>
                      <div className="text-[10px] text-white/40 truncate">{selected.file}</div>
                    </div>
                    <button onClick={() => { setSelected(null); setImpact(null); }} className="text-white/40 hover:text-white"><X size={14} /></button>
                  </div>
                  <button data-testid="arch-trace-flow" onClick={traceFlow} className="w-full bg-[#00E5FF] hover:bg-[#00B8CC] text-black text-xs py-1.5 rounded-sm mb-3 flex items-center justify-center gap-1.5"><Zap size={11} /> Trace execution flow</button>
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {[["callers", impact.summary.callers, "#FF9100"], ["callees", impact.summary.callees, "#2979FF"], ["deps", impact.summary.dependents, "#D500F9"]].map(([l, v, c]) => (
                      <div key={l} className="border border-white/10 rounded-sm p-2 text-center">
                        <div className="text-lg font-semibold" style={{ color: c, fontFamily: "Chivo" }}>{v}</div>
                        <div className="text-[9px] mono uppercase tracking-[0.14em] text-white/40">{l}</div>
                      </div>
                    ))}
                  </div>
                  {["callers", "callees", "dependents"].map((k) => (
                    impact[k]?.length > 0 && (
                      <div key={k} className="mb-2">
                        <div className="text-[10px] mono uppercase tracking-[0.16em] text-white/40 mb-1">{k}</div>
                        {impact[k].slice(0, 8).map((n) => (
                          <div key={n.id} className="text-[11px] mono text-white/70 truncate" title={n.qualified_name}>· {n.qualified_name}</div>
                        ))}
                      </div>
                    )
                  ))}
                </>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
