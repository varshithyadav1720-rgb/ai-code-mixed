import { useEffect, useState } from "react";
import { api, API } from "../../lib/api";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { FileText, Loader2, Download, Copy, RefreshCw, Package } from "lucide-react";

export default function DocsPanel({ repoId, repoReady }) {
  const [types, setTypes] = useState([]);
  const [docs, setDocs] = useState({});
  const [active, setActive] = useState("readme");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/repos/${repoId}/docs/types`).then((r) => setTypes(r.data));
    api.get(`/repos/${repoId}/docs`).then((r) => {
      const map = {}; r.data.forEach((d) => { map[d.doc_type] = d; }); setDocs(map);
    });
  }, [repoId]);

  const generate = async (t) => {
    setBusy(true);
    try {
      const r = await api.post(`/repos/${repoId}/docs/generate`, { doc_type: t });
      setDocs((d) => ({ ...d, [t]: r.data })); toast.success(`Generated ${t}`);
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    setBusy(false);
  };

  const copy = () => { navigator.clipboard.writeText(docs[active]?.content || ""); toast.success("Copied"); };
  const dl = () => {
    const blob = new Blob([docs[active]?.content || ""], { type: "text/markdown" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${active}.md`; a.click();
  };
  const dlZip = async () => {
    const url = `${API}/repos/${repoId}/docs/export`;
    // `credentials: 'include'` sends the HttpOnly auth cookie set by the
    // backend on login — no need to read the JWT from JS-land.
    const r = await fetch(url, { credentials: "include" });
    const b = await r.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "docs.zip";
    a.click();
  };

  const current = docs[active];
  return (
    <div className="grid grid-cols-12 gap-3" data-testid="docs-panel">
      <div className="col-span-3 bg-[#121212] border border-white/10 rounded-sm">
        <div className="px-3 py-2 border-b border-white/10 text-[10px] mono uppercase tracking-[0.18em] text-white/50">Doc types</div>
        <div className="max-h-[560px] overflow-auto">
          {types.map((t) => (
            <button key={t.key} data-testid={`docs-type-${t.key}`} onClick={() => setActive(t.key)}
              className={`w-full text-left px-3 py-2 text-xs hover:bg-white/5 border-l-2 ${active === t.key ? "border-[#00E5FF] bg-white/5 text-white" : "border-transparent text-white/70"}`}>
              <div className="flex items-center gap-2"><FileText size={11} /><span className="capitalize">{t.key}</span>{docs[t.key] && <span className="ml-auto text-[9px] text-[#34C759]">●</span>}</div>
            </button>
          ))}
        </div>
        <button data-testid="docs-export-zip" onClick={dlZip} className="w-full p-2 text-[11px] mono text-[#00E5FF] hover:bg-white/5 border-t border-white/10 flex items-center justify-center gap-1"><Package size={11} /> Export ZIP</button>
      </div>
      <div className="col-span-9 bg-[#121212] border border-white/10 rounded-sm flex flex-col h-[600px]">
        <div className="px-4 py-2 border-b border-white/10 flex items-center gap-2">
          <span className="text-sm font-medium capitalize" style={{ fontFamily: "Chivo" }}>{active}</span>
          <span className="ml-auto flex gap-1.5">
            <button data-testid="docs-generate" disabled={!repoReady || busy} onClick={() => generate(active)} className="bg-[#00E5FF] hover:bg-[#00B8CC] disabled:opacity-50 text-black text-xs px-3 py-1 rounded-sm flex items-center gap-1">
              {busy ? <Loader2 size={11} className="animate-spin" /> : <RefreshCw size={11} />}{current ? "Regenerate" : "Generate"}
            </button>
            <button data-testid="docs-copy" disabled={!current} onClick={copy} className="border border-white/10 hover:border-white/30 disabled:opacity-50 text-white/70 text-xs px-2 py-1 rounded-sm flex items-center gap-1"><Copy size={11} /> Copy</button>
            <button data-testid="docs-download" disabled={!current} onClick={dl} className="border border-white/10 hover:border-white/30 disabled:opacity-50 text-white/70 text-xs px-2 py-1 rounded-sm flex items-center gap-1"><Download size={11} /> .md</button>
          </span>
        </div>
        <div className="flex-1 overflow-auto p-5 prose prose-invert prose-sm max-w-none" data-testid="docs-preview">
          {busy ? <div className="text-white/40 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Generating with Gemini 2.5 Pro…</div> :
           current ? <ReactMarkdown>{current.content}</ReactMarkdown> :
           <div className="text-white/40 text-sm">No documentation yet. Click <span className="text-[#00E5FF] mono">Generate</span>.</div>}
        </div>
      </div>
    </div>
  );
}
