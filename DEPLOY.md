# Deploying ISL Performance Compiler

Three pieces: **Neon** (Postgres) → **Render** (backend API) → **Vercel** (frontend).
Do them in that order — the backend needs the DB URL, the frontend needs the API URL.
All three run on free tiers.

## 0 · GitHub — push the code (Render + Vercel deploy from it)

The repo must be on GitHub first. With the GitHub CLI (fastest):

```
gh auth login                 # one-time browser login
gh repo create isl-performance-compiler --source=. --private --push
```

Or manually: create an empty repo on github.com, then:

```
git remote add origin https://github.com/<you>/isl-performance-compiler.git
git push -u origin main
```

`.gitignore` already excludes `node_modules`, `.env`, and `dist` — only source is pushed.

```
┌──────────┐      DATABASE_URL      ┌──────────┐    VITE_API_URL   ┌──────────┐
│  Neon    │◄──────────────────────│  Render  │◄─────────────────│  Vercel  │
│ Postgres │   (server/ · Node)     │   API    │   (app/ · Vite)   │ frontend │
└──────────┘                        └──────────┘                   └──────────┘
```

## 1 · Neon — Postgres (free)

1. Create a project at [neon.tech](https://neon.tech) → a database.
2. Copy the **pooled connection string** (looks like
   `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`).
3. That's it — the backend auto-enables TLS when the URL contains `neon.tech` / `sslmode=require`,
   creates its tables on first boot, and seeds itself.

## 2 · Render — backend API (free)

**Option A — Blueprint (uses `render.yaml`):** Render → **New → Blueprint** → pick this repo.
Then set the two secret env vars in the dashboard:
- `DATABASE_URL` = your Neon string from step 1
- `CORS_ORIGIN` = your Vercel URL (fill in after step 3, or use `*` temporarily)

**Option B — manual Web Service:**
- Root Directory: `server`
- Build: `npm install` · Start: `npm start` · Health check path: `/health`
- Env: `DB=postgres`, `DATABASE_URL=<neon>`, `CORS_ORIGIN=<vercel url>`

Render gives you a URL like `https://isl-compiler-api.onrender.com`. Verify:
`curl https://isl-compiler-api.onrender.com/health` → `{"ok":true,"storage":"postgres",...}`

## 3 · Vercel — frontend (free)

1. Vercel → **Add New → Project** → import this repo.
2. **Root Directory: `app`** (Vercel auto-detects Vite; `app/vercel.json` handles the rest).
3. Add one env var: `VITE_API_URL = https://isl-compiler-api.onrender.com` (your Render URL).
4. Deploy. Then go back to Render and set `CORS_ORIGIN` to your Vercel URL, and redeploy the API.

## 4 · Compiler Copilot AI (optional) — free & self-hosted

The Copilot works out of the box on a **deterministic offline engine** (lexical retrieval +
grounded extractive answers) — no setup, no cost. To turn on the real **semantic + local-LLM**
Copilot, run **Ollama** on any free box and point the API at it. Render itself can't run Ollama
(no GPU / limited RAM), so use a separate machine:

- **Best free option:** an Oracle Cloud Always-Free **ARM** VM (up to 24 GB RAM) — enough for
  `llama3.1` + `nomic-embed-text` on CPU. A home VM/VMware box or Fly.io also work.
- On that box: `curl -fsSL https://ollama.com/install.sh | sh`, then
  `ollama pull llama3.1 && ollama pull nomic-embed-text && ollama serve`.
- **Secure it** (token/reverse-proxy or a private network) — don't expose Ollama openly.
- On **Render**, add env: `AI=ollama`, `OLLAMA_URL=https://<your-ollama-box>`. If it's ever
  unreachable, the API falls back to the deterministic engine automatically — nothing breaks.

## Notes
- **Cold starts:** Render's free tier sleeps after ~15 min idle — the first request wakes it (~30–50s).
  The frontend degrades gracefully to seeded data while the API is asleep, then goes "Live from API".
  To avoid it: a free uptime pinger (e.g. UptimeRobot) hitting `<render-url>/health` every ~10 min,
  or Render's $7 Starter plan (no sleep).
- **Region:** put Neon in the same region as Render (Render Oregon → Neon AWS `us-west-2`) to cut latency.
  Use Neon's **pooled** connection string (`...-pooler...`) — it suits Render's `pg.Pool`.
- **Secrets** live only in the Render/Vercel dashboards — never commit `.env`.
- **Local mirror of prod:** `cd server && npm run db:up && npm run dev:pg` runs the exact same
  Postgres path against a local Docker Postgres.
