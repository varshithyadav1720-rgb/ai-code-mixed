import { useEffect, useMemo, useState } from "react";
import ReactFlow, { Background, Controls, MiniMap, useNodesState, useEdgesState } from "reactflow";
import "reactflow/dist/style.css";
import KGNodeView from "./KGNodeView";

const nodeTypes = { kg: KGNodeView };

// Simple radial layout: group by type, place around concentric circles
function layout(nodes, edges) {
  const types = {};
  nodes.forEach((n) => { (types[n.type] ||= []).push(n); });
  const groups = Object.keys(types);
  const positioned = {};
  const radiusStep = 280;
  const center = { x: 0, y: 0 };
  groups.forEach((g, gi) => {
    const r = (gi + 1) * radiusStep;
    const arr = types[g];
    arr.forEach((n, i) => {
      const a = (i / Math.max(arr.length, 1)) * Math.PI * 2;
      positioned[n.id] = { x: center.x + Math.cos(a) * r, y: center.y + Math.sin(a) * r };
    });
  });
  const flowNodes = nodes.map((n) => ({
    id: n.id,
    type: "kg",
    position: positioned[n.id] || { x: 0, y: 0 },
    data: { id: n.id, type: n.type, label: n.name, file: n.file_path },
  }));
  const flowEdges = edges.map((e) => ({
    id: e.id,
    source: e.source_id,
    target: e.target_id,
    label: e.type,
    labelStyle: { fill: "rgba(255,255,255,0.5)", fontSize: 9, fontFamily: "JetBrains Mono" },
    labelBgPadding: [2, 2],
    labelBgStyle: { fill: "#0A0A0A" },
    style: { stroke: "rgba(255,255,255,0.15)" },
  }));
  return { flowNodes, flowEdges };
}

export default function KnowledgeGraph({ nodes, edges }) {
  const { flowNodes, flowEdges } = useMemo(() => layout(nodes || [], edges || []), [nodes, edges]);
  const [n, setN, onNodesChange] = useNodesState(flowNodes);
  const [e, setE, onEdgesChange] = useEdgesState(flowEdges);
  useEffect(() => { setN(flowNodes); setE(flowEdges); }, [flowNodes, flowEdges, setN, setE]);

  return (
    <div className="w-full h-[600px] bg-[#0A0A0A] border border-white/10 rounded-sm dot-grid" data-testid="knowledge-graph">
      <ReactFlow
        nodes={n}
        edges={e}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.1}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="rgba(255,255,255,0.06)" gap={20} />
        <Controls className="!bg-[#121212] !border-white/10 [&>button]:!bg-[#121212] [&>button]:!border-white/10 [&>button]:!text-white" />
        <MiniMap
          nodeColor={(node) => ({ file: "#D500F9", class: "#2979FF", function: "#FF9100", method: "#FF9100" }[node.data?.type] || "#00E5FF")}
          maskColor="rgba(0,0,0,0.7)"
          style={{ background: "#0A0A0A", border: "1px solid rgba(255,255,255,0.1)" }}
        />
      </ReactFlow>
    </div>
  );
}
