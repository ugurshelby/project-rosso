@AGENTS.md

# Claude & Agent Rules — Project Rosso

Reply to the owner in Turkish, direct, no jargon, addressed as "Efendim".

## Monorepo Layout
Single repository: `ugurshelby/project-rosso` (`web/`, `worker/`, `.github/workflows/`, `docs/`).
- No separate portfolio, memory, admin, or mobile repositories exist.
- Check `PLAN.md`, `OPEN.md`, and `QUALITY_GATES_AND_AUDIT.md` at session start.

## Owner-only Decisions
Ask the owner before: destructive user-data wipes, deleting/publishing repositories, paid plan changes, or pushing to `master`.

## Database (Production)
There is no dev/branch DB; every applied SQL hits production directly.
- Always read live schema/constraints first before modifying SQL.
- Keep forward-only SQL under `web/supabase/kurulum/` and keep `schema.sql` and `cron.sql` in sync.
- Every `SECURITY DEFINER` function must have explicit `SET search_path` and `REVOKE ALL ... FROM PUBLIC, anon, authenticated`.
- Never claim a live DB change without observing the actual apply output.

## Quality & Security
- Follow `AGENTS.md` ("Security and code quality") and `QUALITY_GATES_AND_AUDIT.md`.
- Before pushing to `master`: run `npm run type-check`, `npm run lint`, relevant tests (`vitest` / `pytest`), and `npm run build` locally.
- Commits use the owner's git identity without `Co-Authored-By` trailers; one concern per commit.
