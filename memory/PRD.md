# PRD — CodeOS AI (Standalone, Production-Ready)

## Original Problem Statement (final state)
Merge two states into a single repository:
1. The original **CodeOS AI** implementation (full clean-architecture
   backend with agents, services, KG, hybrid retrieval, multi-agent
   review, timeline/architecture/memory intelligence, AI docs, Gemini
   chat, JWT auth, etc.) — delivered via the user-supplied
   `code-ai-main.zip` artifact.
2. The previously-completed **standalone migration** (Vite + npm
   frontend, `google-genai` instead of `emergentintegrations`, removal
   of every Emergent runtime dependency, preview/build fixes).

The result must be production-ready, clone-and-run on any machine, and
preserve every feature from both states.

## Outcome (2026-02 merge)

**Backend** (`backend/`)
- `backend/server.py` re-exports `app.main:app` (CodeOS AI v0.1.0).
- `backend/app/` — full clean-architecture package preserved as-is:
  `agents/`, `api/routes/`, `core/{config,container,security,interfaces,models}`,
  `infrastructure/{mongodb,storage}`, `services/`, `llm/` (new shim),
  `main.py`.
- All 39 `/api` routes mount on startup (auth, repos, graph, chat,
  reviews, architecture, docs, memory, stats, timeline).
- Removed the only remaining Emergent runtime dependency in code by
  introducing `backend/app/llm/chat_compat.py` — a drop-in shim that
  speaks the same `LlmChat` / `UserMessage` API but is backed by
  `google-genai`. Four call sites updated: `agents/llm_runner.py`,
  `agents/manager.py`, `services/chat_service.py`,
  `services/docs_service.py`.
- `app/core/config.py` now reads `GEMINI_API_KEY` (canonical) and
  falls back to legacy `EMERGENT_LLM_KEY` for source compatibility;
  exposes `GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI`.
- `app/api/routes/auth.py` keeps the `/auth/google` route intact
  but returns **HTTP 501** with an explanatory detail until
  `GOOGLE_CLIENT_ID/SECRET` are populated. JWT email/password flow is
  fully wired and the recommended path.
- `requirements.txt` has zero private packages; installs in a fresh
  Python 3.11+ venv with `pip install -r requirements.txt`.

**Frontend** (`frontend/`)
- Every CodeOS page restored: `AuthPage`, `Dashboard`, `Repositories`,
  `RepoDetail`, `MemoryPage`. Every CodeOS panel restored:
  `ArchitecturePanel`, `ChatPanel`, `DocsPanel`, `KGNodeView`,
  `KnowledgeGraph`, `ReviewPanel`, `TimelinePanel`. Full `AppLayout`,
  zustand `store/auth`, axios `lib/api`, full shadcn `components/ui`
  library, hooks, constants/testIds.
- Build stack migrated to **Vite 5 + React 18 + npm + JavaScript**.
  `vite.config.js` handles JSX in `.js` files (so the legacy CodeOS
  pages don't need renames). `main.jsx` + `App.jsx` are the only Vite
  entry points.
- `lib/api.js` reads `import.meta.env.VITE_BACKEND_URL` (was
  `process.env.REACT_APP_BACKEND_URL`).
- `AuthPage.js` Google button now shows a Sonner toast explaining the
  placeholder status; the old hard-coded redirect to
  `auth.emergentagent.com` has been removed.
- `index.html` is the Vite root; title is "CodeOS AI — Code
  Intelligence Platform"; no PostHog, no Emergent badge, no
  Emergent-main.js, no CRA template references.
- Added deps required by CodeOS pages: `react-icons`,
  `react-markdown`, `react-syntax-highlighter`, `reactflow`,
  `zustand`. Pinned `date-fns@3` to satisfy `react-day-picker@8`.
- `package.json` has zero CRA / CRACO / yarn / @emergentbase
  references; `npm install` produces a clean lockfile (610 packages,
  no ERESOLVE warnings).

**Preview / supervisor**
- Supervisor frontend program now runs `npm run dev`.
- `vite.config.js` honours `process.env.PORT` so the preview ingress
  (hard-coded to container port 3000) still hits the Vite dev server;
  standalone clones get Vite's default 5173 with `npm run dev`.
- `allowedHosts: true` so Vite 5 accepts the preview proxy host.

## Validation (post-merge)
| Command | Status |
|---|---|
| `pip install -r backend/requirements.txt` | ✅ succeeds (no private packages) |
| `uvicorn server:app --reload` (from `backend/`) | ✅ boots "CodeOS AI 0.1.0" with 39 `/api` routes |
| `python -m pytest backend/tests/test_codeos_api.py` | ✅ **15/15 passed** |
| `npm install` (from `frontend/`) | ✅ 610 packages, 0 ERESOLVE / 0 peer-dep errors |
| `npm run build` | ✅ 2117 modules transformed, ~680 KB JS / ~64 KB CSS |
| `npm run dev` | ✅ Vite 5.4.21 ready in ~200 ms (port 5173 standalone, 3000 in preview) |
| Preview URL (`/` + `/api/`) | ✅ HTTP 200, served by Vite + FastAPI |
| End-to-end browser flow (login → signup → /dashboard → /repositories → /memory) | ✅ verified by testing agent, 100% pass |
| Repo scan for `emergent` / `craco` / `react-scripts` / `@emergentbase` | ✅ only the explicitly-permitted migration docstrings remain |

## Architecture (post-merge)
```
┌─────────────────────────┐
│        Frontend         │  Vite 5 + React 18 + TanStack Query + Zustand
│  pages/ + components/   │  + Sonner + reactflow + tailwind + shadcn/ui
│  layouts/AppLayout      │
└────────────┬────────────┘
             │  axios (Bearer JWT from localStorage)
             ▼
┌─────────────────────────┐    ┌────────────────────────────┐
│        Backend          │    │   Google Gemini (cloud)    │
│      FastAPI app/       │◄──►│   via google-genai SDK     │
│  ┌─ api/routes/         │    └────────────────────────────┘
│  │   auth · repos       │
│  │   graph · chat       │
│  │   reviews · docs     │
│  │   architecture       │
│  │   memory · stats     │
│  │   timeline           │
│  ├─ services/           │
│  │   ingestion · parser │
│  │   graph_builder      │
│  │   embedding          │
│  │   retrieval · chat   │
│  │   review · docs      │
│  │   architecture       │
│  │   memory · timeline  │
│  ├─ agents/             │
│  │   base · llm_runner  │
│  │   manager · special. │
│  ├─ llm/                │
│  │   chat_compat (new)  │
│  ├─ core/               │
│  │   config · container │
│  │   security           │
│  │   interfaces/ + models/
│  └─ infrastructure/     │
│      mongodb/ +         │
│      storage/local_fs   │
└────────────┬────────────┘
             │ motor / GitPython / tree-sitter
             ▼
┌─────────────────────────┐
│       MongoDB           │
│ users · repositories    │
│ kg_nodes · kg_edges     │
│ chunks · conversations  │
│ messages · reviews      │
│ docs · memories         │
└─────────────────────────┘
```

## File-by-file change log (this merge)
| File | Reason |
|---|---|
| `backend/server.py` | Replaced minimal hello-world version with `from app.main import app  # noqa: F401`. |
| `backend/app/**` | Full CodeOS clean-architecture package copied in from the supplied zip. |
| `backend/app/llm/__init__.py` (new) | Re-exports the standalone LLM shim. |
| `backend/app/llm/chat_compat.py` (new) | `LlmChat`/`UserMessage` shim backed by `google-genai`. Replaces `emergentintegrations.llm.chat`. |
| `backend/app/core/config.py` | Reads `GEMINI_API_KEY` (canonical) + falls back to `EMERGENT_LLM_KEY`; added `GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI`. |
| `backend/app/agents/llm_runner.py` | Import switched from `emergentintegrations.llm.chat` → `..llm.chat_compat`. |
| `backend/app/agents/manager.py` | Same import switch. |
| `backend/app/services/chat_service.py` | Same import switch; module docstring updated. |
| `backend/app/services/docs_service.py` | Same import switch. |
| `backend/app/api/routes/auth.py` | `/auth/google` no longer calls `demobackend.emergentagent.com`; returns 501 with placeholder message until `GOOGLE_CLIENT_ID/SECRET` are configured. Signup/login/me unchanged. |
| `backend/.env` | `GEMINI_MODEL` aligned to `gemini-2.5-pro` to match the codebase default. |
| `backend/.env.example` | Same alignment. |
| `backend/requirements.txt` | Preserved from the prior migration (no `emergentintegrations`, ships `google-genai`, GitPython, tree-sitter, motor, etc.). |
| `backend/tests/test_codeos_api.py` (new, by testing agent) | 15 contract tests against the merged API. |
| `backend/tests/test_migration_smoke.py` (deleted) | Stale post-merge — the new `test_codeos_api.py` supersedes it. |
| `frontend/src/**` | Full CodeOS frontend copied in (pages, components, layouts, hooks, lib, store, constants). |
| `frontend/src/App.js` → `App.jsx` | Renamed for Vite. |
| `frontend/src/index.js` → `main.jsx` | Renamed for Vite. |
| `frontend/src/lib/api.js` | `process.env.REACT_APP_BACKEND_URL` → `import.meta.env.VITE_BACKEND_URL`. |
| `frontend/src/pages/AuthPage.js` | Removed `auth.emergentagent.com` redirect; Google button now triggers a Sonner toast explaining the placeholder status. |
| `frontend/src/constants/testIds/{home,auth}.js` | Removed legacy `home-emergent-link` testid and the `emergent(kebab-case-testid)` lint-rule comment. |
| `frontend/index.html` | Vite-root HTML; title set to "CodeOS AI — Code Intelligence Platform". |
| `frontend/package.json` | Added `react-icons`, `react-markdown`, `react-syntax-highlighter`, `reactflow`, `zustand` on top of the prior Vite/React-18/npm setup. |
| `frontend/vite.config.js` | (Unchanged from prior migration — JSX-in-`.js` loader, PORT env, allowedHosts.) |
| `/etc/supervisor/conf.d/supervisord.conf` | (Unchanged from prior migration — `npm run dev` on PORT=3000.) |

## Next Action Items (P0 / P1)
1. **P0** — Set a real `GEMINI_API_KEY` in `backend/.env` to unlock the
   LLM-dependent endpoints (chat, docs/generate, reviews/run, agents).
2. **P0** — Set a strong `JWT_SECRET` (the placeholder is fine for
   preview but must change before any non-preview deploy).
3. **P1** — Implement the standalone Google OAuth 2.0 token-exchange
   inside `backend/app/api/routes/auth.py` (`/auth/google`) once
   `GOOGLE_CLIENT_ID/SECRET` are provisioned.
4. **P2** — (Optional) Move FastAPI docs under `/api/docs` so Swagger
   is reachable through the preview ingress (currently local-only
   because the K8s ingress only forwards `/api/*`).
5. **P2** — Add CI: `pytest backend/tests/`, `npm run build`,
   `npm run lint`.
6. **P2** — Add a one-command `docker compose up` stack for Mongo +
   backend + frontend (sketch already in `README.md`).
