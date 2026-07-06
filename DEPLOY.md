# Deploying ISL Performance Compiler

Three pieces: **Neon** (Postgres) → **Render** (backend API) → **Vercel** (frontend).
Do them in that order — the backend needs the DB URL, the frontend needs the API URL.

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

## Notes
- **Cold starts:** Render's free tier sleeps after inactivity — the first request wakes it (~30s).
  The frontend degrades gracefully to seeded data while the API is asleep, then goes "Live from API".
- **Secrets** live only in the Render/Vercel dashboards — never commit `.env`.
- **Local mirror of prod:** `cd server && npm run db:up && npm run dev:pg` runs the exact same
  Postgres path against a local Docker Postgres.
