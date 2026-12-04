# AGENTS.md

Talk to the owner in Turkish, direct, no jargon, addressed as "Efendim". Report: what was done → result (with the measurement) → the one next step.

## Project
Rosso: a personal Spotify music-memory web app (taste, recap, journey, playlists, history) running on `https://www.project-rosso.site` for the owner plus up to 4 invited friends (`MAX_DAVET = 4`). Single monorepo: `ugurshelby/project-rosso` (`web/`, `worker/`, `.github/workflows/`, `docs/`).
Stack: Next.js 16 · React 19 · TypeScript strict · Tailwind v4 · Supabase (Postgres, Auth, pg_cron) · Python worker on on-demand GitHub Actions · Vercel (Hobby, `muhmmtmsn-3170/project-rosso`, Root Directory `web`). No dev database: every applied SQL update hits production.

## Commands
Run from `web/` or `worker/`.
- web typecheck: `npm run type-check`
- web lint: `npx eslint <files>` / `npm run lint`
- web test: `npx vitest run <files>` / `npm run test`
- web build: `npm run build`
- worker test: `python -m pytest -q`
- CI: `.github/workflows/tests.yml` runs web (`type-check`, `lint`, `test`, `build`), worker (`pytest`), and `semgrep` security scan on `master`.

## Product rules
- Spotify only. Forbidden: social, follow, messaging, discover, public profiles, admin panel, native mobile app, AI, GCP/Vertex, YouTube Music, Apple Music.
- Self-host clean: no owner-specific hardcoded constants; personal mode controlled via `NEXT_PUBLIC_ROSSO_INSTANCE=personal`.
- Immortal: all unattended jobs run from Supabase `pg_cron` (never GitHub `schedule`), record `pipeline_runs`, and are monitored by `saglik_kontrolu()` → GitHub Issue + email alarm (`.github/workflows/saglik-alarm.yml`).
- Monthly encrypted DB backups run on the 1st of every month (`0 4 1 * *`, `db-yedek.yml`, 90-day retention).
- Token/domain/subscription expiry dates live in `public.token_hatirlaticilar` (managed in Settings by owner) and trigger GitHub Issue + email alerts before expiry.

## Database
- Forward-only SQL under `web/supabase/kurulum/`; keep `schema.sql` and `cron.sql` in sync.
- New functions: `REVOKE ALL ... FROM PUBLIC, anon, authenticated`, then explicit `GRANT`; always `SET search_path`. Never weaken RLS.
- Never claim the live database changed unless you observed the apply output.

## Security and code quality (non-negotiable)
- Fail closed: missing/malformed secrets return 500 with a logged config error; never fall back across trust boundaries (`CRON_SECRET` only for cron routes via `requireCronSecret`).
- Cookies via `NextRequest`/`NextResponse` and `@supabase/ssr`; never parse raw `cookie` headers.
- Compare secrets with `timingSafeEqualString` (web) / `hmac.compare_digest` (worker).
- Validate boundaries with Zod (`validateJsonBody`) / Pydantic; no unvalidated `as T` on request data.
- No empty `catch {}` / silent failures; log with context (`systemLog` / `logger`).
- Never print, open or commit secret values (`.env*`, tokens, keys).

## Git & Deploy
- Push to `master` only with owner approval. Run `npm run type-check`, `eslint`, tests and `npm run build` locally before pushing.
- One concern per commit; no `--no-verify`; never force-push or amend pushed commits.
