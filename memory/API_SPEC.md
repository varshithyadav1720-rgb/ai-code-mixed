# CodeOS AI — API Specification (all under `/api`)

## Auth
- `POST /api/auth/signup` `{email, password, name}` → `{token, user}`
- `POST /api/auth/login` `{email, password}` → `{token, user}`
- `POST /api/auth/google` `{session_id}` → `{token, user}`  (Emergent Google Auth)
- `GET  /api/auth/me` → `{user}` (Bearer)

## Repositories
- `GET  /api/repos` → `[Repository]`
- `POST /api/repos/github` `{url, branch?}` → `Repository` (clones + queues ingestion)
- `POST /api/repos/upload` (multipart `file`) → `Repository` (unzips + queues ingestion)
- `GET  /api/repos/{id}` → `Repository`
- `DELETE /api/repos/{id}` → `{ok}`
- `GET  /api/repos/{id}/status` → `{status, progress, message}`
- `POST /api/repos/{id}/reingest` → `{ok}`

## Graph
- `GET /api/repos/{id}/graph?limit=200&type=file|function|class` → `{nodes[], edges[]}`
- `GET /api/repos/{id}/graph/node/{node_id}` → `{node, neighbors[], edges[]}`
- `GET /api/repos/{id}/files` → `[{path, language, loc}]`

## Chat
- `POST /api/repos/{id}/chat` `{message, conversation_id?}` → `{conversation_id, message, context[]}`
- `GET  /api/repos/{id}/conversations` → `[Conversation]`
- `GET  /api/conversations/{id}` → `Conversation` (with messages)

## Stats
- `GET /api/stats` → `{repos_count, files_indexed, nodes, edges, llm_calls, recent_activity[]}`

## Error envelope
```json
{ "detail": "Human-readable error", "code": "OPTIONAL_MACHINE_CODE" }
```

## Auth scheme
`Authorization: Bearer <JWT>` on every non-auth route.
