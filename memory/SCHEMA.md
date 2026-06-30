# CodeOS AI — Data Schema (MongoDB adapter, abstraction-friendly)

All models have UUID `id` (string), `created_at`, `updated_at` (ISO strings). Collections are flat — joins done at service layer to keep the metadata interface portable to PostgreSQL.

## users
`{ id, email, name, password_hash?, picture?, provider: "local"|"google", created_at, updated_at }`

## repositories
`{ id, user_id, name, source: "github"|"zip", source_url?, branch?, local_path,
   status: "queued"|"cloning"|"parsing"|"embedding"|"ready"|"failed",
   progress: 0..100, message?, language_breakdown: {py: 12, js: 5},
   stats: { files, loc, nodes, edges, chunks }, created_at, updated_at }`

## kg_nodes  (Graph adapter; logically a node table)
`{ id, repo_id, type: "file"|"class"|"function"|"method"|"variable"|"import",
   name, qualified_name, file_path, start_line, end_line, language,
   metadata: { docstring?, signature?, ... }, created_at }`

Indexes: `(repo_id, type)`, `(repo_id, qualified_name)`

## kg_edges
`{ id, repo_id, source_id, target_id,
   type: "CALLS"|"IMPORTS"|"EXTENDS"|"IMPLEMENTS"|"DEPENDS_ON"|"CONTAINS"|"USES",
   metadata?, created_at }`

Indexes: `(repo_id, source_id)`, `(repo_id, target_id)`, `(repo_id, type)`

## code_chunks  (Vector adapter)
`{ id, repo_id, node_id?, file_path, start_line, end_line, language,
   text, token_count, embedding: [float], created_at }`

In Phase-1 `embedding` is a TF-IDF sparse vector serialized as `{term: weight}` (we don't actually persist the dense form to keep size sane; ranking is done in-memory across chunks of the repo, which fits comfortably for typical repos). Phase-2 swap to Qdrant + Gemini embeddings.

## conversations
`{ id, repo_id, user_id, title, created_at, updated_at }`

## messages
`{ id, conversation_id, role: "user"|"assistant"|"system", content,
   context_nodes?: [node_id], created_at }`

## activity_events
`{ id, user_id, repo_id?, type, message, created_at }`
