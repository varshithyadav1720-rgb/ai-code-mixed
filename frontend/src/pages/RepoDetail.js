import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api";
import { Loader2, ArrowLeft, GitBranch, FileCode2, Network } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import KnowledgeGraph from "../components/codeos/KnowledgeGraph";
import ChatPanel from "../components/codeos/ChatPanel";
import ReviewPanel from "../components/codeos/ReviewPanel";
import ArchitecturePanel from "../components/codeos/ArchitecturePanel";
import TimelinePanel from "../components/codeos/TimelinePanel";
import DocsPanel from "../components/codeos/DocsPanel";

export default function RepoDetail() {
  const { id } = useParams();
  const [repo, setRepo] = useState(null);
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    const r = await api.get(`/repos/${id}`);
    setRepo(r.data);
    if (r.data.status === "ready") {
      const [g, f] = await Promise.all([
        api.get(`/repos/${id}/graph?limit=120`),
        api.get(`/repos/${id}/files`),
      ]);
      setGraph(g.data);
      setFiles(f.data);
    }
  };

  useEffect(() => { refresh().finally(() => setLoading(false)); /* eslint-disable-next-line */ }, [id]);

  // Poll while not ready
  useEffect(() => {
    if (!repo) return;
    if (["ready", "failed"].includes(repo.status)) return;
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line
  }, [repo?.status]);

  if (loading || !repo) {
    return <div className="p-10 flex items-center gap-2 text-white/40 text-sm"><Loader2 size={14} className="animate-spin" /> Loading repository…</div>;
  }

  const ready = repo.status === "ready";

  return (
    <div className="p-6 md:p-8 space-y-5" data-testid="repo-detail-root">
      <div>
        <Link to="/repositories" className="text-xs text-white/40 hover:text-white inline-flex items-center gap-1.5"><ArrowLeft size={12} /> All repositories</Link>
        <div className="flex flex-wrap items-end justify-between mt-2 gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] mono text-white/40">// {repo.source}</div>
            <h1 className="text-3xl font-semibold tracking-tighter mt-0.5" style={{ fontFamily: "Chivo" }} data-testid="repo-name">{repo.name}</h1>
            {repo.source_url && <div className="text-[11px] mono text-white/40 mt-1">{repo.source_url}</div>}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className={`mono uppercase tracking-[0.18em] text-[10px] px-2 py-1 rounded-sm border ${ready ? "border-[#34C759]/40 text-[#34C759]" : repo.status === "failed" ? "border-[#FF3B30]/40 text-[#FF3B30]" : "border-[#FFB300]/40 text-[#FFB300]"}`} data-testid="repo-status">{repo.status}</span>
            {repo.branch && <span className="mono text-white/40 flex items-center gap-1"><GitBranch size={11} />{repo.branch}</span>}
          </div>
        </div>
      </div>

      {!ready && (
        <div className="bg-[#121212] border border-white/10 rounded-sm p-5">
          <div className="text-xs text-white/60 mb-2 flex items-center gap-2"><Loader2 size={12} className="animate-spin text-[#00E5FF]" /> {repo.message || "Processing…"}</div>
          <div className="h-1.5 bg-white/5 rounded-sm overflow-hidden">
            <div className="h-full bg-[#00E5FF] transition-all" style={{ width: `${repo.progress || 0}%` }} />
          </div>
        </div>
      )}

      {ready && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { l: "Files", v: repo.stats.files, i: FileCode2 },
              { l: "LOC", v: repo.stats.loc, i: FileCode2 },
              { l: "Nodes", v: repo.stats.nodes, i: Network },
              { l: "Edges", v: repo.stats.edges, i: Network },
              { l: "Chunks", v: repo.stats.chunks, i: FileCode2 },
            ].map((s) => (
              <div key={s.l} className="bg-[#121212] border border-white/10 rounded-sm p-3" data-testid={`repo-stat-${s.l.toLowerCase()}`}>
                <div className="text-[10px] uppercase tracking-[0.18em] mono text-white/40 flex items-center gap-1.5"><s.i size={11} /> {s.l}</div>
                <div className="text-2xl font-semibold tracking-tighter mt-1" style={{ fontFamily: "Chivo" }}>{s.v}</div>
              </div>
            ))}
          </div>

          <Tabs defaultValue="chat" className="w-full">
            <TabsList className="bg-[#121212] border border-white/10 rounded-sm h-9 p-1">
              <TabsTrigger value="chat" data-testid="tab-chat" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">AI Chat</TabsTrigger>
              <TabsTrigger value="review" data-testid="tab-review" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">Code Review</TabsTrigger>
              <TabsTrigger value="arch" data-testid="tab-arch" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">Architecture</TabsTrigger>
              <TabsTrigger value="timeline" data-testid="tab-timeline" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">Timeline</TabsTrigger>
              <TabsTrigger value="docs" data-testid="tab-docs" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">Docs</TabsTrigger>
              <TabsTrigger value="graph" data-testid="tab-graph" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">Knowledge Graph</TabsTrigger>
              <TabsTrigger value="files" data-testid="tab-files" className="text-xs data-[state=active]:bg-white/10 data-[state=active]:text-white text-white/60 rounded-sm">Files</TabsTrigger>
            </TabsList>

            <TabsContent value="chat" className="mt-4">
              <ChatPanel repoId={repo.id} repoReady={ready} />
            </TabsContent>

            <TabsContent value="review" className="mt-4">
              <ReviewPanel repoId={repo.id} repoReady={ready} />
            </TabsContent>

            <TabsContent value="arch" className="mt-4">
              <ArchitecturePanel repoId={repo.id} repoReady={ready} />
            </TabsContent>

            <TabsContent value="timeline" className="mt-4">
              <TimelinePanel repoId={repo.id} />
            </TabsContent>

            <TabsContent value="docs" className="mt-4">
              <DocsPanel repoId={repo.id} repoReady={ready} />
            </TabsContent>

            <TabsContent value="graph" className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-[11px] mono">
                {[
                  { l: "file", c: "#D500F9" }, { l: "class", c: "#2979FF" },
                  { l: "function", c: "#FF9100" }, { l: "method", c: "#FF9100" },
                ].map((x) => (
                  <span key={x.l} className="flex items-center gap-1.5 text-white/60"><span className="w-2 h-2 rounded-full" style={{ background: x.c }} />{x.l}</span>
                ))}
                <span className="text-white/30">· showing top {graph.nodes.length} nodes</span>
              </div>
              <KnowledgeGraph nodes={graph.nodes} edges={graph.edges} />
            </TabsContent>

            <TabsContent value="files" className="mt-4">
              <div className="bg-[#121212] border border-white/10 rounded-sm" data-testid="files-list">
                <div className="px-4 py-2 border-b border-white/10 text-[10px] mono uppercase tracking-[0.18em] text-white/50 flex justify-between">
                  <span>Path</span><span>Lang · LOC</span>
                </div>
                <ul className="divide-y divide-white/10 max-h-[520px] overflow-auto">
                  {files.map((f, i) => (
                    <li key={i} className="px-4 py-2 text-xs mono flex justify-between text-white/70 hover:bg-white/[0.02]">
                      <span className="truncate">{f.path}</span>
                      <span className="text-white/40 shrink-0 ml-3">{f.language} · {f.loc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
