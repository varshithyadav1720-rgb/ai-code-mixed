import { Handle, Position } from "reactflow";

const COLORS = {
  file: "#D500F9",
  class: "#2979FF",
  function: "#FF9100",
  method: "#FF9100",
  variable: "#00E676",
};

export default function KGNodeView({ data }) {
  const color = COLORS[data.type] || "#00E5FF";
  return (
    <div
      data-testid={`kg-node-${data.id}`}
      className="bg-[#121212] border rounded-sm px-3 py-2 min-w-[140px] max-w-[220px] text-white text-xs shadow-lg transition-colors"
      style={{ borderColor: data.highlight ? "#00E5FF" : "rgba(255,255,255,0.15)", boxShadow: data.highlight ? "0 0 12px rgba(0,229,255,0.35)" : "none" }}
    >
      <Handle type="target" position={Position.Left} style={{ background: "rgba(255,255,255,0.2)" }} />
      <div className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
        <span className="text-[9px] mono uppercase tracking-[0.18em]" style={{ color }}>{data.type}</span>
      </div>
      <div className="mono text-[11px] mt-1 truncate" title={data.label}>{data.label}</div>
      {data.file && <div className="text-[10px] text-white/40 truncate mt-0.5">{data.file}</div>}
      <Handle type="source" position={Position.Right} style={{ background: "rgba(255,255,255,0.2)" }} />
    </div>
  );
}
