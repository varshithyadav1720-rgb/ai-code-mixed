import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Loader2, Search, Brain, ChevronDown, Tag, X } from "lucide-react";
import { toast } from "sonner";

const SEV = { critical: "#FF3B30", high: "#FF9100", medium: "#FFB300", low: "#34C759", info: "#9CA3AF" };
const STATUS = { open: "#FFB300", in_progress: "#00E5FF", resolved: "#34C759", wont_fix: "#9CA3AF" };
const CATEGORIES = ["", "architecture", "security", "performance", "testing", "documentation", "refactoring", "tech_debt", "note"];

function Card({ m, onClick }) {
  return (
    <button onClick={onClick} data-testid={`memory-${m.id}`} className="text-left bg-[#121212] border border-white/10 hover:border-white/30 rounded-sm p-3 transition-colors">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-[9px] mono uppercase tracking-[0.16em] px-1.5 py-0.5 rounded-sm border" style={{ color: SEV[m.severity] || "#fff", borderColor: `${SEV[m.severity] || "#fff"}55` }}>{m.severity}</span>
        <span className="text-[9px] mono uppercase tracking-[0.16em] px-1.5 py-0.5 rounded-sm" style={{ color: STATUS[m.status], background: `${STATUS[m.status]}15` }}>{m.status.replace("_", " ")}</span>
        <span className="text-[9px] mono text-white/40 ml-auto">{m.category}</span>
      </div>
      <div className="text-sm text-white truncate" style={{ fontFamily: "Chivo" }}>{m.title}</div>
      {m.file_path && <div className="text-[10px] mono text-white/40 truncate mt-0.5">{m.file_path}</div>}
    </button>
  );
}

export default function MemoryPage() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ repo_id: "", category: "", severity: "", status: "" });
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const url = search.trim() ? `/memory/search?q=${encodeURIComponent(search.trim())}` : `/memory?${params.toString()}`;
      const [r, s] = await Promise.all([
        api.get(url),
        api.get(`/memory/stats${filters.repo_id ? `?repo_id=${filters.repo_id}` : ""}`),
      ]);
      setItems(r.data); setStats(s.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { api.get("/repos").then((r) => setRepos(r.data)); }, []);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [JSON.stringify(filters)]);

  const update = async (mid, patch) => {
    await api.patch(`/memory/${mid}`, patch);
    toast.success("Updated");
    setSelected((s) => s && s.id === mid ? { ...s, ...patch } : s);
    load();
  };

  const remove = async (mid) => {
    if (!window.confirm("Delete this memory?")) return;
    await api.delete(`/memory/${mid}`);
    toast.success("Deleted"); setSelected(null); load();
  };

  return (
    <div className="p-6 md:p-8 space-y-5" data-testid="memory-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] mono text-white/40">// engineering memory</div>
          <h1 className="text-3xl font-semibold tracking-tighter mt-1 flex items-center gap-2" style={{ fontFamily: "Chivo" }}><Brain size={24} className="text-[#00E5FF]" /> Engineering Memory</h1>
          <p className="text-sm text-white/50 mt-1">Persistent knowledge across reviews — findings, debt, decisions, and your own notes.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            ["Total", stats.total, "#fff"],
            ["Open", stats.by_status?.open || 0, "#FFB300"],
            ["In progress", stats.by_status?.in_progress || 0, "#00E5FF"],
            ["Resolved", stats.by_status?.resolved || 0, "#34C759"],
            ["Critical+High", (stats.by_severity?.critical || 0) + (stats.by_severity?.high || 0), "#FF3B30"],
          ].map(([l, v, c]) => (
            <div key={l} className="bg-[#121212] border border-white/10 rounded-sm p-3" data-testid={`memory-stat-${l.toLowerCase().replace(/\W/g, "-")}`}>
              <div className="text-[10px] mono uppercase tracking-[0.18em] text-white/40">{l}</div>
              <div className="text-2xl font-semibold mt-1" style={{ color: c, fontFamily: "Chivo" }}>{v}</div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-[#121212] border border-white/10 rounded-sm p-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 bg-[#0A0A0A] border border-white/10 rounded-sm px-2 py-1.5 flex-1 min-w-[200px]">
          <Search size={12} className="text-white/40" />
          <input data-testid="memory-search" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Semantic search…" className="bg-transparent text-xs mono outline-none flex-1 text-white placeholder:text-white/30" />
        </div>
        <select data-testid="memory-filter-repo" value={filters.repo_id} onChange={(e) => setFilters({ ...filters, repo_id: e.target.value })} className="bg-[#0A0A0A] border border-white/10 rounded-sm text-xs mono px-2 py-1.5 text-white">
          <option value="">All repos</option>
          {repos.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        {[["category", CATEGORIES], ["severity", ["", "critical", "high", "medium", "low", "info"]], ["status", ["", "open", "in_progress", "resolved", "wont_fix"]]].map(([k, opts]) => (
          <select key={k} data-testid={`memory-filter-${k}`} value={filters[k]} onChange={(e) => setFilters({ ...filters, [k]: e.target.value })} className="bg-[#0A0A0A] border border-white/10 rounded-sm text-xs mono px-2 py-1.5 text-white">
            {opts.map((o) => <option key={o} value={o}>{o || `All ${k}`}</option>)}
          </select>
        ))}
      </div>

      {loading ? <div className="text-white/40 text-sm flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Loading…</div> :
       items.length === 0 ? <div className="text-white/40 text-sm bg-[#121212] border border-white/10 rounded-sm p-10 text-center" data-testid="memory-empty">No memories yet. Run a code review to auto-populate this board.</div> :
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="memory-grid">
         {items.map((m) => <Card key={m.id} m={m} onClick={() => setSelected(m)} />)}
       </div>}

      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-end" onClick={() => setSelected(null)} data-testid="memory-drawer">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#0A0A0A] border-l border-white/10 h-full overflow-auto p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[10px] mono uppercase tracking-[0.18em] text-white/40">{selected.category}</div>
                <h2 className="text-lg tracking-tight font-medium mt-1" style={{ fontFamily: "Chivo" }}>{selected.title}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="text-white/40 hover:text-white"><X size={16} /></button>
            </div>
            <p className="text-sm text-white/70 whitespace-pre-wrap leading-relaxed">{selected.description || "No description."}</p>
            {selected.file_path && <div className="text-[11px] mono text-white/50 mt-3">{selected.file_path}</div>}
            {selected.tags?.length > 0 && <div className="flex gap-1 flex-wrap mt-3">{selected.tags.map((t) => <span key={t} className="text-[10px] mono bg-white/5 px-1.5 py-0.5 rounded-sm text-white/60">{t}</span>)}</div>}
            <div className="mt-5 space-y-2">
              <div className="text-[10px] mono uppercase tracking-[0.18em] text-white/40">Status</div>
              <div className="flex flex-wrap gap-1.5">
                {["open", "in_progress", "resolved", "wont_fix"].map((s) => (
                  <button key={s} data-testid={`memory-status-${s}`} onClick={() => update(selected.id, { status: s })} className={`text-xs mono uppercase tracking-[0.16em] px-2 py-1 rounded-sm border ${selected.status === s ? "border-[#00E5FF] text-[#00E5FF]" : "border-white/10 text-white/60 hover:border-white/30"}`}>{s.replace("_", " ")}</button>
                ))}
              </div>
            </div>
            <button data-testid="memory-delete" onClick={() => remove(selected.id)} className="mt-6 text-xs text-[#FF3B30] hover:text-white border border-[#FF3B30]/40 hover:bg-[#FF3B30] px-3 py-1.5 rounded-sm">Delete memory</button>
          </div>
        </div>
      )}
    </div>
  );
}
