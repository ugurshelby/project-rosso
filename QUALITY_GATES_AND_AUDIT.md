# Quality Gates and Audit Runbook — Project Rosso

Layer 1 (non-negotiable coding rules) lives in `AGENTS.md` → "Security and code quality".
This file tracks Layer 2 (automated tooling & CI) and Layer 3 (adversarial security review) for the single monorepo `ugurshelby/project-rosso` (`web/` and `worker/`).

## 0. Status

| Step | web | worker | Verified (date) |
|---|---|---|---|
| 2.1 Type strictness | `strict: true`, `tsc --noEmit` exit 0 | Python 3.11+, pytest green | 2026-12-04 |
| 2.2 Lint & static security | `eslint` clean; Semgrep OWASP/TS/Next/Secrets in CI | Semgrep Python/Secrets in CI | 2026-12-04 |
| 2.3 Cron auth & request boundaries | `requireCronSecret` (fail-closed, `CRON_SECRET` only, constant-time) across all 8 cron routes + Zod body validation | `hmac.compare_digest` fail-closed + Pydantic | 2026-12-04 |
| 2.4 Live Postgres security audit | 0 tables without RLS, 0 `SECURITY DEFINER` missing `search_path`, 0 `PUBLIC EXECUTE` | n/a | 2026-12-04 |
| 2.5 CI pipeline | `.github/workflows/tests.yml`: `type-check`, `lint`, `test`, `build`, `semgrep` | `pytest`, `semgrep` | 2026-12-04 |
| 3.4 Adversarial security review | Cookie-only `@supabase/ssr` (mobile Bearer removed), friend IDOR/BOLA guarded, 0 empty web `catch {}` | ZIP guard & parser tests passing | 2026-12-04 |

## 1. Security Invariants (verified before every sensitive push)

1. **Cron & dispatch auth:** All `/api/cron/*` routes use `requireCronSecret` (`web/src/lib/security/cron-auth.ts`) — `CRON_SECRET` only, fail closed (500 when missing/malformed), `timingSafeEqualString`. Never share `WORKER_SHARED_SECRET` across the cron boundary.
2. **User auth & invite gate:** Cookie-only `@supabase/ssr` (`web/src/lib/supabase/server.ts`). Owner-only friend management and token expiry actions verify `requireAuth()` + `sahipMi(user.email)` + target membership in `izinli_eposta` (`sahip = false`).
3. **Token encryption:** AES-256-GCM via `web/src/lib/crypto/token-cipher.ts` and `worker/app/services/token_cipher.py`. Spotify Client Secrets and OAuth tokens are never returned to clients or KVKK data exports.
4. **Input boundaries:** Validate JSON payloads with Zod (`validateJsonBody`) and Pydantic. Reject invalid formats before hitting Postgres or Spotify APIs.
5. **Database surface:** Every `public` table has RLS enabled. Every `SECURITY DEFINER` function pins `SET search_path` and revokes `PUBLIC`, `anon`, and `authenticated` execute privileges.
6. **Observability:** No empty `catch {}`; errors log with operation context (`systemLog` / `logger`). Automated monitoring runs hourly via `saglik_kontrolu()` → GitHub Issue + email alarm.
