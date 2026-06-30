# CodeOS AI — Development Roadmap

## Phase 1 — Foundation (this iteration) ✅
- Clean-architecture backend with interfaces + Mongo adapters
- JWT auth + Emergent Google OAuth wiring
- Dashboard, repo list, stats
- Repo ingestion: GitHub URL clone + ZIP upload
- Tree-sitter parser (Python, JavaScript, TypeScript)
- Knowledge Graph build (File/Class/Function nodes; CONTAINS/IMPORTS/CALLS/EXTENDS)
- TF-IDF semantic + graph-neighbor hybrid retrieval
- AI chat with Gemini 2.5 Pro
- React Flow KG viewer

## Phase 2 — Depth
- Multi-Agent Code Review (LangGraph, 6 agents + manager)
- AI Documentation generator (README/API/Architecture/Module/Setup/Developer)
- Architecture Viewer (call graph, package graph, dependency graph)
- Streaming chat (SSE) + code blocks with syntax highlighting
- Engineering Memory: persisted findings, technical debt board

## Phase 3 — Scale & Productionize
- Swap adapters: Mongo → Neo4j (graph), Qdrant (vector), PostgreSQL (metadata), Redis (cache), MinIO (storage)
- Background workers (Celery/RQ) for long ingestion
- Timeline Intelligence (git log walker)
- Rate limiting, audit logging, RBAC

## Phase 4 — Polish
- Repo diff & PR review mode
- Slack/Linear integrations
- Public sharing of architecture reports
