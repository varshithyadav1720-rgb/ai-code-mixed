# PRD — Code Intelligence Platform (Standalone)

## Original Problem Statement
Convert an internal-platform full-stack project into a completely standalone
open-source production application. Remove every Emergent-specific
dependency (LLM wrapper, OAuth helper, visual-edit plugins, universal key,
CRA/CRACO/Yarn) and replace with standard open-source equivalents. Preserve
every feature, every page, every component, every route and the existing
UI/UX. Final project must be clone-and-run from GitHub.

## Outcome (2026-02 refactor)
Migration completed. Both stacks now boot from a clean checkout using only
standard tooling — no private packages, no peer-dependency errors.

### Backend
- Replaced `emergentintegrations` with the official `google-genai` SDK.
- Added explicit standalone deps for the documented feature set:
  GitPython, tree-sitter, tree-sitter-languages, httpx, python-jose,
  passlib/bcrypt, pyjwt, cryptography.
- `requirements.txt` is fully resolvable via `pip install -r requirements.txt`.
- `backend/.env` extended with `JWT_SECRET`, `GEMINI_API_KEY`,
  `GEMINI_MODEL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_OAUTH_REDIRECT_URI` (placeholders).
- `server.py` left unchanged (no Emergent code present).

### Frontend
- Removed: `craco.config.js`, `plugins/health-check/`, `yarn.lock`,
  `react-scripts`, `@craco/craco`, `cra-template`,
  `@emergentbase/visual-edits`, the giant `resolutions` block, the
  `packageManager` yarn pin, the PostHog snippet, the Emergent badge, the
  Emergent main.js script and the React 19 pin.
- Added: `vite.config.js`, `index.html` (Vite root), `src/main.jsx`,
  `src/App.jsx`, `eslint.config.js`, `.env.example`, npm-only scripts.
- Tailwind & PostCSS configs converted to ESM (required by `"type":"module"`).
- React downgraded to 18.3 to match the production-stable Radix/shadcn matrix
  shipped with the codebase (eliminates ERESOLVE).
- `date-fns` pinned to ^3.6 to satisfy `react-day-picker@8.10` peer range.
- `react-router-dom` realigned to v6 to match the existing UI conventions.
- `App.js` → `App.jsx`, `index.js` → `main.jsx`.
- Env access switched from `process.env.REACT_APP_BACKEND_URL` to
  `import.meta.env.VITE_BACKEND_URL`.
- Test-id constants renamed (`home-emergent-link` → `home-project-link`).

### Validation
- `pip install -r requirements.txt` → success.
- `python -c "from server import app"` → success; `/api/` returns 200.
- `npm install` → 467 packages, **0 ERESOLVE errors**, **0 peer warnings**.
- `npm run build` (Vite) → 137 modules transformed, 234 KB JS / 47 KB CSS.
- Repo-wide grep for `emergent|@emergentbase|CRA|CRACO|REACT_APP_` returns
  **only the 3 migration-note comments explicitly permitted by the user**.

## Architecture (post-refactor)
Frontend (Vite + React 18 + Tailwind + shadcn/ui) ⇄ Backend
(FastAPI + Uvicorn + Motor) ⇄ MongoDB. LLM calls fan out to Gemini through
`google-genai`. Repo ingestion uses GitPython + tree-sitter.

## Next Action Items (P0 / P1)
1. **P0 — Provide credentials**: drop `GEMINI_API_KEY` into `backend/.env`
   to unlock AI chat / review / docs.
2. **P0 — Provide Google OAuth credentials** (`GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET`) and switch the placeholder route to a real flow.
3. **P1 — Implement the feature surface** described in the original problem
   statement (knowledge graph, multi-agent review, timeline, etc.).
   Dependencies and env scaffolding are already in place.
4. **P1 — Add CI** (`pytest`, `npm run build`, `eslint`).
5. **P2 — Docker Compose** for one-command local bootstrap (sketch in README).
6. **P2 — LLM provider switch** (OpenAI / Anthropic / Ollama) behind a
   common interface.

## File-by-file change log
See README → "Migration Notes" and the section below.

| File | Why changed |
|------|-------------|
| `backend/requirements.txt` | Removed `emergentintegrations`; added `google-genai`, `GitPython`, `tree-sitter`, `httpx`, `pytest-asyncio`. Cleaned & re-grouped for clarity. |
| `backend/.env` | Added JWT / Gemini / Google-OAuth variables (placeholders). |
| `backend/.env.example` | New — documents every required variable. |
| `frontend/package.json` | Full rewrite — Vite + npm + React 18. Removed all Emergent deps, removed `resolutions`, removed `packageManager`. |
| `frontend/vite.config.js` | New — replaces CRACO; sets up the `@/` alias and JSX-in-`.js` loader. |
| `frontend/index.html` | New Vite-root HTML; PostHog / badge / emergent-main.js removed. |
| `frontend/postcss.config.js` | Converted to ESM. |
| `frontend/tailwind.config.js` | Converted to ESM; `content` now scans `./index.html`. |
| `frontend/eslint.config.js` | New flat-config for ESLint 9. |
| `frontend/jsconfig.json` | Updated to ESM/Bundler module resolution. |
| `frontend/.env` | `REACT_APP_BACKEND_URL` → `VITE_BACKEND_URL`. |
| `frontend/.env.example` | New. |
| `frontend/src/main.jsx` | Replaces `index.js`; Vite entry, same providers. |
| `frontend/src/App.jsx` | Replaces `App.js`; uses `import.meta.env.VITE_BACKEND_URL`; removed emergent.sh link/logo. |
| `frontend/src/constants/testIds/home.js` | `emergentLink` → `projectLink`. |
| `frontend/src/constants/testIds/auth.js` | Comment cleaned. |
| `frontend/craco.config.js` | **Deleted** — replaced by `vite.config.js`. |
| `frontend/plugins/health-check/` | **Deleted** — webpack-only. |
| `frontend/yarn.lock`, `/app/yarn.lock` | **Deleted**. |
| `frontend/public/index.html` | **Deleted** — replaced by `/app/frontend/index.html`. |
| `frontend/src/App.js`, `frontend/src/index.js` | **Deleted** — renamed to `.jsx`. |
| `README.md` | Rewrote as full standalone documentation (overview, architecture, stack, install, env, run, deploy, troubleshooting, roadmap, migration notes). |
| `.gitignore` | Added `.env` patterns. |
