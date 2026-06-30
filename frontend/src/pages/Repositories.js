import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Trash2, GitBranch, Upload, FolderOpen, RefreshCw } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

const statusColor = {
  queued: "text-white/50",
  cloning: "text-[#FFB300]",
  parsing: "text-[#FFB300]",
  embedding: "text-[#FFB300]",
  ready: "text-[#34C759]",
  failed: "text-[#FF3B30]",
};

export default function Repositories() {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [url, setUrl] = useState("");
  const [branch, setBranch] = useState("");
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);

  const load = async () => {
    const r = await api.get("/repos");
    setRepos(r.data);
  };

  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  // Poll for in-progress
  useEffect(() => {
    const inProgress = repos.some((r) => !["ready", "failed"].includes(r.status));
    if (!inProgress) return;
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line
  }, [repos.map((r) => r.status).join(",")]);

  const addGithub = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setBusy(true);
    try {
      await api.post("/repos/github", { url: url.trim(), branch: branch.trim() || null });
      toast.success("Repository queued for ingestion");
      setUrl(""); setBranch("");
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Failed to add repository");
    } finally { setBusy(false); }
  };

  const uploadZip = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("name", file.name.replace(/\.zip$/i, ""));
      await api.post("/repos/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("ZIP uploaded — ingestion started");
      setFile(null);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Upload failed");
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this repository and all its graph/vector data?")) return;
    await api.delete(`/repos/${id}`);
    toast.success("Repository deleted");
    await load();
  };

  const reingest = async (id) => {
    await api.post(`/repos/${id}/reingest`);
    toast.success("Reingestion started");
    await load();
  };

  return (
    <div className="p-6 md:p-8 space-y-6" data-testid="repos-root">
      <div>
        <div className="text-[10px] uppercase tracking-[0.2em] mono text-white/40">// repositories</div>
        <h1 className="text-3xl font-semibold tracking-tighter mt-1" style={{ fontFamily: "Chivo" }}>Repositories</h1>
        <p className="text-sm text-white/50 mt-2">Connect a GitHub repo or upload a ZIP. Each one is parsed with tree-sitter, indexed into a knowledge graph, and made queryable.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={addGithub} className="bg-[#121212] border border-white/10 rounded-sm p-5" data-testid="add-github-form">
          <div className="flex items-center gap-2 mb-3">
            <FaGithub size={18} className="text-white/70" />
            <h2 className="text-sm font-medium tracking-tight" style={{ fontFamily: "Chivo" }}>Add from GitHub</h2>
          </div>
          <div className="space-y-3">
            <div>
              <Label className="text-[10px] uppercase tracking-[0.18em] mono text-white/50">Repository URL</Label>
              <Input
                data-testid="github-url-input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/owner/repo.git"
                className="bg-[#0A0A0A] border-white/10 mono text-xs rounded-sm focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] mt-1"
              />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-[0.18em] mono text-white/50">Branch (optional)</Label>
              <Input
                data-testid="github-branch-input"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="bg-[#0A0A0A] border-white/10 mono text-xs rounded-sm focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] mt-1"
              />
            </div>
            <Button data-testid="add-github-button" type="submit" disabled={busy} className="bg-[#00E5FF] hover:bg-[#00B8CC] text-black rounded-sm">
              {busy ? <Loader2 size={14} className="animate-spin" /> : "Clone & ingest"}
            </Button>
          </div>
        </form>

        <div className="bg-[#121212] border border-white/10 rounded-sm p-5" data-testid="upload-zip-card">
          <div className="flex items-center gap-2 mb-3">
            <Upload size={16} className="text-white/70" />
            <h2 className="text-sm font-medium tracking-tight" style={{ fontFamily: "Chivo" }}>Upload ZIP</h2>
          </div>
          <label className="block border-2 border-dashed border-white/10 hover:border-white/30 transition-colors rounded-sm p-6 text-center cursor-pointer">
            <input
              data-testid="zip-file-input"
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <FolderOpen size={22} className="mx-auto text-white/40 mb-2" />
            <div className="text-xs text-white/60">{file ? file.name : "Click or drop a .zip up to 200 MB"}</div>
          </label>
          <Button data-testid="upload-zip-button" onClick={uploadZip} disabled={!file || busy} className="bg-[#00E5FF] hover:bg-[#00B8CC] text-black rounded-sm mt-3">
            {busy ? <Loader2 size={14} className="animate-spin" /> : "Upload & ingest"}
          </Button>
        </div>
      </div>

      <div className="bg-[#121212] border border-white/10 rounded-sm" data-testid="repos-list">
        <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-sm font-medium tracking-tight" style={{ fontFamily: "Chivo" }}>Your repositories</h2>
          <span className="text-[10px] mono text-white/40 uppercase tracking-[0.18em]">{repos.length} total</span>
        </div>
        {loading ? (
          <div className="p-6 text-white/40 text-sm flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Loading…</div>
        ) : repos.length === 0 ? (
          <div className="p-10 text-center text-white/40 text-sm">No repositories yet. Add one above to get started.</div>
        ) : (
          <ul className="divide-y divide-white/10">
            {repos.map((r) => (
              <li key={r.id} className="px-5 py-4 hover:bg-white/[0.02] transition-colors" data-testid={`repo-item-${r.id}`}>
                <div className="flex items-start gap-4">
                  <div className="w-9 h-9 rounded-sm bg-white/5 flex items-center justify-center mt-0.5">
                    {r.source === "github" ? <FaGithub size={16} className="text-white/70" /> : <FolderOpen size={16} className="text-white/70" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <Link to={`/repositories/${r.id}`} data-testid={`repo-open-${r.id}`} className="text-white font-medium text-sm hover:text-[#00E5FF] transition-colors truncate">{r.name}</Link>
                      <span className={`text-[10px] uppercase tracking-[0.18em] mono ${statusColor[r.status] || "text-white/50"}`}>{r.status}</span>
                      {r.branch && <span className="text-[10px] mono text-white/40 flex items-center gap-1"><GitBranch size={10} />{r.branch}</span>}
                    </div>
                    {r.source_url && <div className="text-[11px] mono text-white/40 mt-0.5 truncate">{r.source_url}</div>}
                    {r.status !== "ready" && r.status !== "failed" && (
                      <div className="mt-2 h-1 bg-white/5 rounded-sm overflow-hidden">
                        <div className="h-full bg-[#00E5FF] transition-all" style={{ width: `${r.progress || 0}%` }} />
                      </div>
                    )}
                    {r.message && <div className="text-[11px] text-white/40 mt-1">{r.message}</div>}
                    {r.status === "ready" && (
                      <div className="flex flex-wrap gap-3 mt-2 text-[11px] mono text-white/50">
                        <span>{r.stats?.files || 0} files</span>
                        <span>{r.stats?.loc || 0} loc</span>
                        <span>{r.stats?.nodes || 0} nodes</span>
                        <span>{r.stats?.edges || 0} edges</span>
                        <span>{r.stats?.chunks || 0} chunks</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button data-testid={`repo-reingest-${r.id}`} onClick={() => reingest(r.id)} title="Reingest" className="p-2 hover:bg-white/5 rounded-sm text-white/50 hover:text-white transition-colors"><RefreshCw size={14} /></button>
                    <button data-testid={`repo-delete-${r.id}`} onClick={() => remove(r.id)} title="Delete" className="p-2 hover:bg-white/5 rounded-sm text-white/50 hover:text-[#FF3B30] transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
