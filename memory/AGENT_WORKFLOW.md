# CodeOS AI — Knowledge Graph Schema, AI Pipeline & Agent Workflow

## KG Schema
- **Node labels**: `File`, `Class`, `Interface`, `Function`, `Method`, `Variable`, `Import`, `Package`, `Service`, `Controller`, `Repository`, `Model`, `Endpoint`, `Table`
- **Edge types**: `CONTAINS`, `IMPORTS`, `CALLS`, `EXTENDS`, `IMPLEMENTS`, `USES`, `DEPENDS_ON`, `RETURNS`, `READS`, `WRITES`, `CREATES`
- Phase-1 supported subset (Python / JS / TS via tree-sitter):
  `File`, `Class`, `Function`, `Method`, `Import`
  edges: `CONTAINS`, `IMPORTS`, `CALLS`, `EXTENDS`

## AI Pipeline (Hybrid GraphRAG)
1. **Query encoder** — TF-IDF (Phase-1) → Gemini embeddings (Phase-2)
2. **Vector search** — top-K=8 chunks from `code_chunks`
3. **Graph expansion** — for every chunk's `node_id`, fetch 1-hop neighbors via `IGraphService.neighbors()`
4. **Context assembly** — dedupe nodes, build `CONTEXT` block (file path + snippet + symbol meta)
5. **Prompt** — system prompt: "You are CodeOS AI. Answer strictly from the provided code context. If unsure, say so." + user question + context
6. **LLM** — Gemini 2.5 Pro via `emergentintegrations`
7. **Response** — persisted in `messages` with `context_nodes` for citations

## Agent Workflow (Phase-2, planned)
LangGraph DAG:
```
       ┌─► Architect  ─┐
Manager├─► Security   ─┤
       ├─► Performance├─► Aggregator ─► Final Report
       ├─► Testing    ─┤
       ├─► Documentation ┘
       └─► Refactor   ─┘
```
Each agent receives the same `RepoContext` (graph + chunks) and emits a `Finding[]` with severity/category/file/line/recommendation. Manager merges by category and computes overall score.
