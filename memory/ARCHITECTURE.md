# CodeOS AI — High-Level & Low-Level Design

## HLD
```
┌────────────┐    ┌──────────────────────────────────────────┐    ┌────────────┐
│  Frontend  │◄──►│  FastAPI Backend (/api)                  │◄──►│  MongoDB   │
│ React+RFlow│    │  ┌─────────┐ ┌──────────┐ ┌────────────┐ │    │ (current   │
└────────────┘    │  │  API    │→│ Services │→│ Interfaces │ │    │  adapter)  │
                  │  └─────────┘ └──────────┘ └─────┬──────┘ │    └────────────┘
                  │                                  ▼        │
                  │  ┌──────────────────────────────────────┐ │    Future:
                  │  │ Adapters: MongoGraph, MongoVector,   │ │    Neo4j, Qdrant,
                  │  │  MongoMetadata, MongoCache, LocalFS  │ │    Redis, S3
                  │  └──────────────────────────────────────┘ │
                  └──────────────────────────────────────────┘
```

## Clean Architecture Layers
1. **API Layer** (`app/api/routes/`) — FastAPI routers, request/response DTOs, auth middleware. No business logic, no DB calls.
2. **Services Layer** (`app/services/`) — orchestrates use cases. Depends only on **interfaces**, never on adapters.
3. **Interfaces** (`app/core/interfaces/`) — abstract base classes:
   - `IGraphService` — node/edge CRUD, neighbors, paths
   - `IVectorStore` — upsert, query (k-NN), delete by namespace
   - `IMetadataRepository[T]` — generic CRUD for typed models
   - `ICacheService` — get/set/delete with TTL
   - `IStorageService` — put/get/delete blob
4. **Adapters** (`app/infrastructure/`) — concrete impls. Today: `mongodb/`, `storage/local_fs.py`. Tomorrow: `neo4j/`, `qdrant/`, `postgres/`, `redis/`, `s3/`.
5. **Domain Models** (`app/core/models/`) — pure Pydantic models. No DB concerns.

## Dependency Injection
`app/core/container.py` exposes `get_*()` factories. Routes use FastAPI `Depends(get_repo_service)` to receive services with adapters wired in. Swap adapters in one place.

## LLD — Repository Ingestion Pipeline
```
Upload (GitHub URL | ZIP)
   │
   ▼
StorageService.put(repo_blob)        ← isolated workspace per repo
   │
   ▼
ParserService.parse(repo_path)       ← tree-sitter walks all source files
   │   produces: List[ParsedFile { path, language, chunks[], symbols[], imports[] }]
   ▼
GraphBuilder.build(parsed_files)     ← creates nodes (file/class/function) and edges (CALLS/IMPORTS/EXTENDS)
   │
   ▼
IGraphService.upsert_nodes_edges()   ← MongoDB graph collections
   │
   ▼
EmbeddingService.embed(chunks)       ← TF-IDF (Phase1) → swap to Gemini Embeddings (Phase2)
   │
   ▼
IVectorStore.upsert(chunks)          ← MongoDB vectors collection
   │
   ▼
RepoStatus = READY
```

## Hybrid Retrieval (per chat turn)
1. `VectorStore.query(question, k=8)` → top semantic chunks
2. For each chunk's symbol, `GraphService.neighbors(symbol_id, depth=1)` → linked code
3. Merge + dedupe + rank → context window for Gemini

## API Surface (see API_SPEC.md)
Auth, Repos, Ingestion, Graph, Chat, Stats.

## Folder Structure
```
backend/app/
  api/routes/        auth.py  repos.py  chat.py  graph.py  stats.py
  core/
    interfaces/      graph.py  vector.py  metadata.py  cache.py  storage.py
    models/          user.py  repository.py  conversation.py  kg.py  code.py
    container.py     security.py  config.py
  services/          auth_service.py  repo_service.py  ingestion_service.py
                     parser_service.py  graph_builder.py  embedding_service.py
                     retrieval_service.py  chat_service.py
  infrastructure/
    mongodb/         metadata_repo.py  graph_service.py  vector_store.py  cache_service.py
    storage/         local_fs.py
  agents/            (Phase 2: architect, security, performance, ...)
  main.py
```
