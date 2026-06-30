import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Loader2, GitCommit, Flame, Users, TrendingUp } from "lucide-react";

const TABS = [
  { k: "commits", label: "Commits", icon: GitCommit },
  { k: "hotspots", label: "Hotspots", icon: Flame },
  { k: "contributors", label: "Contributors", icon: Users },
  { k: "complexity", label: "Complexity", icon: TrendingUp },
];

export default function TimelinePanel({ repoId }) {
  const [tab, setTab] = useState("commits");
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (data[tab]) return;
    setLoading(true);
    const url = tab === "commits" ? `/repos/${repoId}/timeline/commits?limit=200`
      : tab === "hotspots" ? `/repos/${repoId}/timeline/hotspots?limit=80`
      : tab === "contributors" ? `/repos/${repoId}/timeline/contributors`
      : `/repos/${repoId}/timeline/complexity?buckets=20`;
    api.get(url)
      .then((r) => setData((d) => ({ ...d, [tab]: r.data })))
      .catch(() => setData((d) => ({ ...d, [tab]: { error: true } })))
      .finally(() => setLoading(false));
  }, [tab, repoId, data]);

  const filter = (list, fields) => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((x) => fields.some((f) => String(x[f] || "").toLowerCase().includes(q)));
  };

  return (
    <div className="space-y-3" data-testid="timeline-panel">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex border border-white/10 rounded-sm overflow-hidden" data-testid="timeline-tabs">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.k} data-testid={`timeline-tab-${t.k}`} onClick={() => setTab(t.k)} className={`px-3 py-1.5 text-xs flex items-center gap-1.5 ${tab === t.k ? "bg-[#00E5FF] text-black" : "bg-[#121212] text-white/60 hover:text-white"}`}>
                <Icon size={12} /> {t.label}
              </button>
            );
          })}
        </div>
        <input data-testid="timeline-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="bg-[#0A0A0A] border border-white/10 rounded-sm text-xs mono px-2 py-1.5 text-white flex-1 max-w-xs outline-none focus:border-[#00E5FF]" />
      </div>

      {loading && <div className="text-white/40 text-sm flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Loading…</div>}

      {!loading && tab === "commits" && data.commits && (
        data.commits.available === false ? <div className="text-white/40 text-sm bg-[#121212] border border-white/10 rounded-sm p-5" data-testid="timeline-unavailable">Git history not available for this repository (uploaded as ZIP without .git).</div> :
        <div className="bg-[#121212] border border-white/10 rounded-sm" data-testid="timeline-commits">
          <div className="px-4 py-2 border-b border-white/10 flex justify-between text-[10px] mono uppercase tracking-[0.18em] text-white/40"><span>{filter(data.commits.commits, ["sha", "author", "message"]).length} commits</span></div>
          <ul className="divide-y divide-white/10 max-h-[520px] overflow-auto">
            {filter(data.commits.commits, ["sha", "author", "message"]).map((c) => (
              <li key={c.sha} className="px-4 py-2.5 hover:bg-white/[0.02]" data-testid={`commit-${c.sha}`}>
                <div className="flex items-start gap-3">
                  <span className="mono text-[#00E5FF] text-[10px] mt-0.5">{c.sha}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white truncate">{c.message}</div>
                    <div className="text-[10px] mono text-white/40 mt-0.5">{c.author} · {new Date(c.date).toLocaleString()}</div>
                  </div>
                  <div className="text-[10px] mono whitespace-nowrap"><span className="text-[#34C759]">+{c.insertions}</span> <span className="text-[#FF3B30]">-{c.deletions}</span></div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && tab === "hotspots" && data.hotspots && !data.hotspots.error && (
        <div className="bg-[#121212] border border-white/10 rounded-sm" data-testid="timeline-hotspots">
          <div className="px-4 py-2 border-b border-white/10 text-[10px] mono uppercase tracking-[0.18em] text-white/40">High-churn files (likely refactor candidates)</div>
          <ul className="divide-y divide-white/10 max-h-[520px] overflow-auto">
            {filter(data.hotspots.items, ["path"]).map((h, i) => {
              const max = data.hotspots.items[0]?.changes || 1;
              return (
                <li key={h.path} className="px-4 py-2" data-testid={`hotspot-${i}`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="mono truncate text-white/80">{h.path}</span>
                    <span className="text-[10px] mono text-white/40 ml-3">{h.changes} changes · {h.authors} authors</span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-sm overflow-hidden mt-1.5"><div className="h-full bg-gradient-to-r from-[#FFB300] to-[#FF3B30]" style={{ width: `${(h.changes / max) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!loading && tab === "contributors" && data.contributors && (
        <div className="bg-[#121212] border border-white/10 rounded-sm" data-testid="timeline-contributors">
          <ul className="divide-y divide-white/10 max-h-[520px] overflow-auto">
            {filter(data.contributors.items, ["author", "email"]).map((c) => (
              <li key={c.author} className="px-4 py-2.5 flex items-center gap-3">
                <div className="w-7 h-7 rounded-sm bg-white/10 text-[10px] flex items-center justify-center mono">{c.author.slice(0, 2).toUpperCase()}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white truncate">{c.author}</div>
                  <div className="text-[10px] mono text-white/40 truncate">{c.email}</div>
                </div>
                <div className="text-[10px] mono whitespace-nowrap">{c.commits} commits · <span className="text-[#34C759]">+{c.insertions}</span> <span className="text-[#FF3B30]">-{c.deletions}</span></div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && tab === "complexity" && data.complexity && !data.complexity.error && (
        <div className="bg-[#121212] border border-white/10 rounded-sm p-4" data-testid="timeline-complexity">
          <div className="text-[10px] mono uppercase tracking-[0.18em] text-white/40 mb-3">Code churn over time (insertions + deletions per period)</div>
          <div className="flex items-end gap-1 h-48">
            {(data.complexity.trend || []).map((b, i, arr) => {
              const max = Math.max(...arr.map((x) => x.churn), 1);
              return (
                <div key={i} className="flex-1 group relative" data-testid={`complexity-bucket-${i}`}>
                  <div className="bg-[#00E5FF] hover:bg-[#00B8CC] transition-colors rounded-t-sm" style={{ height: `${(b.churn / max) * 100}%` }} />
                  <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black border border-white/10 rounded-sm px-2 py-1 text-[10px] mono whitespace-nowrap z-10">
                    {new Date(b.from).toLocaleDateString()} · {b.commits} commits · {b.churn} churn
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
