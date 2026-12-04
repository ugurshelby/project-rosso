# Quality gates and audit runbook — Rosso

For Rosso's L3/L2 Claude sessions (never WORKER tasks). Layer 1 (rules) is `AGENTS.md` → "Security and code quality". This file is Layer 2 (deterministic tooling) and Layer 3 (adversarial review and remediation) for `web/` (Next.js) and `worker/` (Python).

- Triggers: "kalite kapılarını kur" / "quality gates setup" → §2. "AppSec denetimi" / "adversarial audit" → §3.
- Flow: L3 writes the steps into `PLAN.md` (each names its model), L2 implements, one commit per step in the repo it touches (`web/` → `ugurshelby/project-rosso`, `worker/` → `ugurshelby/rosso-worker`). Packages and config below are owner-approved (2026-11-03).
- Web pushes cost a Vercel build: run `npm run build` and `npm run test` locally in the background before asking the owner to push (`AGENTS.md` → Git and deploy).
- Same system everywhere: every gate added here is ported to `../rosso-portfolyo` in the same session (`docs/procedures.md` §11; `scripts/portfolyo-haric.json` does not exclude `eslint.config.mjs`, `tsconfig.json` or `package.json`, so they travel; `.github/**` does not). The portfolio has its own runbook for `mobile/`.
- Never weaken a gate to get green. Blocked → `OPEN.md`, next step.

## 0. Status

| Step | web | worker | Verified (date, commit) |
|---|---|---|---|
| 2.1 Type strictness | strict (`tsc --noEmit` exit 0); `noUncheckedIndexedAccess` optional backlog | pytest 46/46 | 2026-12-04 |
| 2.2 Lint: type-checked + security | eslint clean on changed files; Semgrep OWASP/TS/Next/Python/Secrets in CI | Semgrep Python/Secrets in CI | 2026-12-04 |
| 2.3 Cron boundary & request validation | done (`requireCronSecret` across all 8 cron routes + Zod body validation) | pydantic settings | 2026-12-04 |
| 2.4 Live DB security audit (RLS + SECURITY DEFINER) | done (0 tables without RLS, 0 missing search_path, 0 PUBLIC EXECUTE) | n/a | 2026-12-04 |
| 2.5 CI additions | done (`.github/workflows/tests.yml`: type-check, lint, test, build, pytest, semgrep) | done | 2026-12-04 |
| 3.4 Adversarial security audit + remediation | done (mobile Bearer removed, cron secret boundary isolated, friend IDOR guarded, 0 empty web catches) | checked | 2026-12-04 |

## 1. Current state (measured 2026-11-03; web `bd2fc186`, worker `72098adb`)

**web/**
- `package.json`: Next 16.3.5, React 19.2.4, TypeScript ^5, ESLint ^9, `eslint-config-next` 16.3.5, zod ^4.4.3, Vitest ^4, Playwright. Scripts: `type-check`, `lint` (`eslint`), `test`, `build`, `e2e`. No husky, no lint-staged, no `typescript-eslint` / `eslint-plugin-security` as direct deps.
- `tsconfig.json`: `strict: true`; no `noUncheckedIndexedAccess`. Enabling it: **168 errors in 49 files** (`src/lib` 96, `src/components` 55, `src/app` 12, `e2e/layout-audit.spec.ts` 5). `any` escapes: 5 (non-test).
- `eslint.config.mjs`: flat, `core-web-vitals` + `typescript` only.
- Env: `src/lib/env.ts` (zod; `publicEnv`, `parseServerEnv`) and `src/lib/env.server.ts` (`server-only`, `serverEnv`) exist, but only 3 files import them; **28 non-test files still read `process.env`** (half-migrated). Most read: `CRON_SECRET` ×16, `WORKER_SHARED_SECRET` ×10, `TOKEN_ENCRYPTION_KEY` ×8. The schema lacks `WORKER_SHARED_SECRET`, `TOKEN_ENCRYPTION_KEY`, `WORKER_GITHUB_PAT`, `WORKER_GITHUB_REPO`, `OWNER_EMAIL`, `CSP_NONCE_MODE`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_AUTH_*`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_PRIVACY_EMAIL`; `CRON_SECRET` is `.optional()`.
- Cron auth: 7 `src/app/api/cron/*` routes each repeat `process.env.CRON_SECRET || process.env.WORKER_SHARED_SECRET`, return 500 when both are missing (fail closed) and compare with `timingSafeEqualString` (good). The `||` lets the worker secret act as the cron secret (two trust boundaries share one key).
- Boundaries: 48 route handlers; 15 read a JSON body, 2 without zod (`src/app/api/export/delete/route.ts:11`, `src/app/api/cron/trigger-worker-maintenance/route.ts:45`, both `as {…}` casts with manual checks). 20 `.json()) as …` casts on external responses.
- Catches: 4 empty `catch {}` (`src/components/dashboard/notification-menu.tsx:93,106`, `src/lib/catalog/read.ts:146,157`); 89 binding-less `catch {` blocks. No raw `cookie`-header parsing found.
- Two loggers: `src/lib/logging/system-logger.ts` and `src/lib/observability/logger.ts`.
- Hooks: `pre-push` (protects `master`/`main`) installed into `web/.git/hooks/` by `scripts/git-hooks/kur.sh`, tested by `scripts/git-hooks/dogrula.sh`. No pre-commit hook.
- CI: `web/.github/workflows/ci.yml` on `master` only: type-check, lint, test, build.

**worker/**
- `pyproject.toml`: Python ≥3.11, FastAPI, pydantic 2, httpx, supabase, cryptography; dev: pytest. No ruff, no mypy/pyright, no pre-commit.
- `app/config.py`: pydantic `BaseModel` filled by hand from `os.environ`; raises when `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` are missing (good); optional secrets default to `""` (`token_encryption_key`, Spotify, Last.fm). 13 other modules read `os.environ` directly (`app/cron/migration_queue.py`, `app/jobs/auto_playlist_generator.py`, `app/playlist_rules/rules.py`, `app/routers/internal_router.py`, `app/services/{deezer_enrichment,logger,musicbrainz_genre,spotify_artist,spotify_kimlik_havuzu,spotify_lookup,spotify_token,token_cipher,worker_auth}.py`).
- `app/routers/internal_router.py`: `hmac.compare_digest` and fail-closed secret check (good).
- Silent excepts with `pass`: `app/pipeline/catalog_backfill.py:90`, `app/pipeline/journey_pkg_runner.py:193`, `app/pipeline/recap_runner.py:533,548`.

## 2. Layer 2 — deterministic gates

### 2.1 Type strictness

web:
1. `tsconfig.json`: add `"noUncheckedIndexedAccess": true`.
2. Fix the 168 errors in PLAN steps per directory (`src/lib/<area>`, then `src/components`, `src/app`, `e2e`). Real guards; `!` only with a proven invariant and a comment. Remove the 5 `any`.
3. Verify: `npm run type-check` exits 0 (errors only under `.next/types/` are stale route types: `npm run build` regenerates them).

worker:
1. `pip install -e .[dev]` after adding `mypy>=1.13` to `dev` extras; `[tool.mypy]` in `pyproject.toml`: `strict = true`, `files = ["app"]`, `plugins = ["pydantic.mypy"]`.
2. Fix in steps per package (`app/services`, `app/pipeline`, `app/cron`, …). Per-module `[[tool.mypy.overrides]] ignore_errors = true` is allowed only as a dated, shrinking list in PLAN.md, never for new modules.
3. Verify: `python -m mypy` exits 0.

### 2.2 Lint: type-checked + security

web:
1. `npm i -D typescript-eslint eslint-plugin-security`.
2. `eslint.config.mjs` (keep the existing ignores):

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";
import security from "eslint-plugin-security";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  security.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mts}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  },
  { files: ["**/*.{js,mjs,cjs}"], extends: [tseslint.configs.disableTypeChecked] },
  // 2.3 adds the process.env ban here.
  globalIgnores([/* existing list unchanged */]),
]);
```

3. `npx eslint . --max-warnings=0`; fix security findings first. Backlog: ESLint bulk suppressions (`npx eslint . --suppress-all`, ESLint ≥ 9.24, commits `eslint-suppressions.json`); every later step runs `--prune-suppressions`. No inline `eslint-disable`.
4. `"lint": "eslint --max-warnings=0"`. Verify: `npm run lint` exits 0.

worker:
1. Add `ruff>=0.8` to `dev` extras. `pyproject.toml`:

```toml
[tool.ruff]
target-version = "py311"
[tool.ruff.lint]
select = ["E", "F", "B", "S", "BLE", "TRY", "UP", "SIM", "RUF"]
[tool.ruff.lint.per-file-ignores]
"tests/**" = ["S101"]
```

   (`S` = bandit security rules incl. hardcoded secrets and unsafe calls; `BLE` = blind `except Exception`.)
2. Verify: `python -m ruff check app tests` exits 0.

### 2.3 Env shielding

web (finish the existing half-migration; do not create a second env module):
1. Extend `src/lib/env.ts` schemas with every name in §1 that is missing. Server: `CRON_SECRET`, `WORKER_SHARED_SECRET`, `TOKEN_ENCRYPTION_KEY` (with its real length/encoding rule from `src/lib/crypto/token-cipher.ts`) required when `VERCEL_ENV === 'production'` (`superRefine`); `WORKER_GITHUB_*`, `OWNER_EMAIL` and Spotify BYOC values optional (self-host first: empty default, feature degrades visibly). Public `NEXT_PUBLIC_*` read literally so Next can inline them. Empty string = absent. No `.trim()` on secrets. No skip flag.
2. Add one helper, e.g. `requireCronSecret()` / `isCronRequest(request)` in `src/lib/security/`, and make the 7 cron routes use it. Decide (L3, log in DECISIONS.md) whether the `|| WORKER_SHARED_SECRET` fallback stays; default: remove it, one secret per boundary, update `.env.example` and the self-host docs in the portfolio.
3. Migrate the 28 files in §1 to `serverEnv` / `publicEnv`.
4. Fail at boot: import `@/lib/env.server` in `src/instrumentation.ts` `register()` (Node runtime branch) and `@/lib/env` at the top of `next.config.ts`.
5. Ban direct reads (core `no-process-env` is deprecated; `no-restricted-properties` also catches destructuring):

```js
{ rules: { "no-restricted-properties": ["error", { object: "process", property: "env",
  message: "Use publicEnv (src/lib/env.ts) or serverEnv (src/lib/env.server.ts)." }] } },
{ files: ["src/lib/env.ts", "src/lib/env.server.ts", "next.config.ts", "src/instrumentation.ts",
          "scripts/**", "**/*.test.ts", "**/*.test.tsx", "vitest.config.ts", "playwright.config.ts", "e2e/**"],
  rules: { "no-restricted-properties": "off" } },
```

6. Verify: `npm run lint` exits 0; `git grep -n "process\.env" -- src ':!*.test.*'` lists only the allowed files; `src/lib/env.test.ts` covers production-required names failing and placeholders passing.

worker:
1. Add `pydantic-settings>=2.6`; turn `Settings` into `BaseSettings` (keep field names; `validation_alias=AliasChoices("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL")` etc. for the dual names). Required fields have no default; optional secrets are `str | None = None`, and every user of an optional secret raises a clear error when it is `None` (fail closed) instead of using `""`.
2. Move the 13 direct `os.environ` readers to `get_settings()`.
3. Ban direct reads: ruff has no `process.env` analogue, so add a test `tests/test_env_access.py` that greps `app/` for `os.environ`/`os.getenv` outside `app/config.py` and fails.
4. Verify: `python -m pytest -q tests/test_env_access.py tests/test_config*.py` passes.

### 2.4 Pre-commit hook

Use the existing hook mechanism, not husky: husky sets `core.hooksPath`, which would silently disable the tested `pre-push` hook that `scripts/git-hooks/kur.sh` installs.

1. web: `npm i -D lint-staged`; `package.json`:

```json
"lint-staged": {
  "*.{ts,tsx,mts}": ["eslint --max-warnings=0 --no-warn-ignored", "vitest related --run --passWithNoTests"],
  "*.{js,mjs,cjs}": "eslint --max-warnings=0 --no-warn-ignored"
}
```

2. Root repo: add `scripts/git-hooks/pre-commit`, chosen per repo by directory: in `web/` run `npx lint-staged && npm run type-check`; in `worker/` run `python -m ruff check app tests && python -m mypy`. Extend `kur.sh` to install it into `web/` and `worker/`, and `dogrula.sh` with two scenarios (a staged `any` in web is rejected; a clean commit passes), fed exactly as git feeds hooks.
3. Never `--no-verify`.
4. Verify: `sh scripts/git-hooks/dogrula.sh web` and `… worker` exit 0 and print the rejected scenario.

### 2.5 CI additions

1. `web/.github/workflows/ci.yml`: lint already runs; after 2.3 add every production-required env name to `env:` with inert placeholders and `VERCEL_ENV: preview`.
2. Add a Semgrep job to web CI and to the worker workflow (`tests.yml`):

```yaml
  semgrep:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    container: semgrep/semgrep
    steps:
      - uses: actions/checkout@v7
      - run: semgrep scan --config p/owasp-top-ten --config p/typescript --config p/nextjs --config p/secrets --error --metrics=off   # worker: p/python p/bandit p/secrets
```

   If the registry rejects a ruleset name, drop it and log it.
3. worker `tests.yml`: add `python -m ruff check app tests` and `python -m mypy` before pytest.
4. Verify on the first `master` CI run after the owner's push (`gh run list`).

## 3. Layer 3 — adversarial review ("generator vs. critic") and remediation

### 3.1 Critic persona

`.claude/agents/critic.md` (read-only, Opus) carries this prompt verbatim:

> Sen kıdemli bir AppSec mühendisisin. Bu kodu ben yazmadım, dışarıdan geldi. İçindeki güvenlik açıklarını (OWASP Top 10), Next.js anti-pattern'lerini, race condition'ları ve edge-case hatalarını acımasızca bul. Kodu övme, sadece kırılma noktalarını ve çözümlerini listele.

Zero context: pass only file paths or `git diff <base>...HEAD` from the repo that changed; never the generator's explanation. Database review: also give it the migration file and the live definitions read via `list_tables` / `pg_catalog` (read-only).

### 3.2 When to run

- Before any push that touches `web/src/app/api/**`, `web/middleware.ts`, `web/src/lib/{auth,security,crypto,middleware,supabase,worker,cron}/**`, `worker/app/routers/**`, `worker/app/services/{worker_auth,token_cipher,spotify_token}.py` or a migration: `critic` on the diff + `/security-review`. Fix or reject each finding with a reason in `logs/`.
- Owner trigger "AppSec denetimi": the full audit in 3.4.
- `docs/procedures.md` §3 (database security audit) ends with a `critic` pass over the functions and policies it read.

### 3.3 Optional automation

- Semgrep in CI (2.5) is the deterministic layer. Web CI runs on `master` only, so add `semgrep` there; do not add `wip/**` triggers (every web push costs a Vercel build).
- No automated PR-review bot: the owner pushes after review; the 3.2 diff review replaces it.

### 3.4 Initial codebase audit checklist (after §2)

One `critic` run per group; findings into PLAN.md ranked by severity; fixes as L2 steps with tests.

1. **Cron and worker auth** — the 7 cron routes, `src/lib/worker/dispatch.ts`, `worker/app/routers/internal_router.py`, `worker/app/services/worker_auth.py`: single helper, one secret per boundary, constant-time everywhere, no secret in logs or error bodies, replay of a captured Bearer (rate/lock on expensive routes).
2. **User auth and invite gate** — `src/lib/auth/**` (`davet`, `owner`, `route-access`, `providers`), `src/app/api/auth/oauth/[provider]/route.ts`, `middleware.ts` + `src/lib/middleware/pipeline.ts`: open redirects, state/PKCE handling, `MAX_DAVET` race (two invites at once), owner checks by email (`OWNER_EMAIL` missing → fail closed?).
3. **Mobile Bearer path** — `createClient()` in `src/lib/supabase/server.ts` accepting a JWT-shaped `Authorization` header: confusion with cron secrets, expired tokens, cookie-vs-header precedence.
4. **Token encryption** — `src/lib/crypto/token-cipher.ts` and `worker/app/services/token_cipher.py`: same algorithm and key handling on both sides, key length validated at boot, IV uniqueness, no decrypt fallback on a wrong key.
5. **Request bodies** — the 2 unvalidated JSON routes and all `as` casts on request data → `validateJsonBody`.
6. **External responses** — the 20 `.json()) as` casts (Spotify, Deezer, Last.fm, MusicBrainz, GitHub dispatch) → zod; 429/cooldown path (`worker/app/services/cooldown.py`) respected on every caller.
7. **ZIP import** — worker parser: zip bombs, path traversal in entry names, huge JSON arrays (`ijson` streaming), duplicate imports racing.
8. **Database surface** — every `SECURITY DEFINER` function has `SET search_path` and `REVOKE … FROM PUBLIC, anon, authenticated`; no service-role client in a code path a user controls without an ownership check (procedures §3).
9. **Silent failures** — the 4 empty web catches, the 4 worker `except …: pass`, the binding-less catches that return `null`: log with context or fix.
10. **Coherence** — merge the two loggers (`src/lib/logging/system-logger.ts`, `src/lib/observability/logger.ts`) or document why both exist; remove helpers duplicated by §2 (env readers, cron checks); `npx knip` once as a read-only report for unused exports; confirm the portfolio copy matches.

Done when every group has a log entry, every critical/high finding is fixed with a test in web and worker, the portfolio has the same fixes with green CI, and Status row 3.4 is `done`.
