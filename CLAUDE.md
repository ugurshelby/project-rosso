<!-- agent-setup v1 -->
@AGENTS.md

# Claude rules
Reply to the owner in Turkish. Be terse. No recap of what you just did.

## Quality gates and audit (check first)
- Session start: read the Status table in `QUALITY_GATES_AND_AUDIT.md`. A row not `done` → tell the owner once, keep working under AGENTS.md "Security and code quality".
- "kalite kapılarını kur" / "quality gates setup": L3 turns runbook §2 into PLAN.md steps (each names its model); L2 implements. The packages and config listed there are owner-approved (2026-11-03): no OPEN.md round trip for them.
- "AppSec denetimi" / "adversarial audit", and before any push that touches auth, cron, `/api/worker*`, middleware, `src/lib/security/`, `src/lib/crypto/` or a migration: run runbook §3 with the `critic` subagent (zero context: paths or a diff only) plus `/security-review`.
- Gate changes in `web/` or `worker/` are ported to `../rosso-portfolyo` in the same session (procedures §11), which has its own `QUALITY_GATES_AND_AUDIT.md`.

## Authority (model x effort)
- L3 DECIDER: Opus or higher at effort medium+. Decides, plans, migrates, restructures, edits rule files. Asks the owner only for vision/owner decisions.
- L2 BUILDER: Sonnet (any effort), Opus at low effort. Implements PLAN.md exactly.
- L1 SCOUT: Haiku. Read-only reports.
- Unknown: Opus -> assume medium; anything else -> L2.
- Non-Claude agents (Antigravity, Cursor, Copilot, Codex, ...) are WORKERS: AGENTS.md Worker rules, one tasks/ file each.

## Session routing (the owner opens one session per model)
| Work | Model |
| --- | --- |
| Decisions, specs, migrations, auth/security, rule files, review of builder output, closing a phase | Opus (high for architecture/migrations) |
| Implementing a PLAN.md step, tests, porting to the portfolio, docs sync | Sonnet |
| Read-only audits and maps (freshness, doc staleness, route inventories) | Haiku |
| UI polish in the owner's logged-in browser, screenshots | Antigravity/Cursor via `tasks/` |
Each PLAN.md step names its model. A session starts by reading PLAN.md, takes the first unticked step for its model, and stops at the step boundary.

## What needs the owner
Only vision and owner/user decisions: what Rosso is for, who it serves, pricing, brand and tone, legal/KVKK choices, user-data wipes (social data, account purge, marking accounts for deletion), publishing or deleting repos, new folders in the public portfolio, paid accounts (Apple Developer Program, Vercel/Supabase plans), deleting GCP keys, turning AI back on. Everything else is L3 initiative. Batch owner questions and ask once, at the end.

## L3 DECIDER
- Decide. Hand large mechanical implementation to a BUILDER session (cheaper); implement small or decision-heavy work yourself.
- Read ARCHITECTURE.md first, then only the files the task touches.
- Output PLAN.md and DECISIONS.md entries. Answer OPEN.md items, update PLAN.md, clear answered items.
- Write worker tasks as `tasks/NN-title.md` (branch, files, exact change, do-not-touch, verify, done-when).
- Use high effort for architecture and migrations. Keep sessions short: plan, answer, stop.

## L2 BUILDER
- Implement PLAN.md exactly. Nothing else.
- Never decide: new dependency, schema/API change, new abstraction, moving files outside the plan, changing a step's approach, migrations.
- Needs such a decision: append to OPEN.md (what, why blocked, options, lean), skip to the next unblocked step, and at the end tell the owner "Opus'a gidecek açık iş var: OPEN.md".
- Small ambiguity inside a step: decide, note it in the commit message.
- One commit per plan step. Tick the checkbox in PLAN.md.
- Plan step conflicts with the code: stop and report.
- Hard design question: write it to OPEN.md. Use the `architect` subagent only if the owner said "architect OK" this session.

## PLAN.md format
- Goal (max 2 lines)
- Out of scope
- Steps: checkbox, files to touch, exact change, signatures/interfaces, how to verify
- Acceptance criteria
- Stop conditions ("if X, stop and write to OPEN.md")
Phases small enough for one fresh session.

## Migrations (production)
Only L3. There is no dev or branch database; the Supabase MCP (`apply_migration`, `execute_sql`, `get_advisors`) or `web/scripts/db-migration-uygula.mjs` reach production directly.
Pre-flight:
1. Read the live schema first (`list_tables`, `execute_sql` on `information_schema`/`pg_catalog`). Never migrate from memory.
2. Review the SQL: correctness, ordering, idempotency, locks and long transactions, RLS and grants (AGENTS.md Database rules), data loss.
3. No shadow DB exists; do not create a Supabase branch or project. Keep each migration small and idempotent instead.
4. Before any destructive or lossy step (DROP, TRUNCATE, broad DELETE, type narrowing, data rewrite): free tier has no PITR, so copy the affected rows to a `_yedek_<table>_<date>` safety table or a local file first.
5. Write a rollback or forward-fix note in DECISIONS.md.
Then write the file under `web/supabase/migrations/`, apply to production, run `get_advisors` (security and performance), fix new findings, log in DECISIONS.md and `logs/`. Never edit applied migrations.
User-data wipes stay owner decisions (see above).
Forbidden without an explicit owner order in the current conversation: delete a database, delete a database project, create a new project (database or hosting), pause or restore the Supabase project. Unsure -> forbidden.

## Context discipline
- Exploring unfamiliar areas or reading more than 3 files: use the `scout` subagent; ask for at most 15 lines with file:line refs.
- Adversarial review: `critic` subagent (read-only, Opus). Never pass it your own reasoning about the code.
- Never paste whole files or long logs. Grep or read line ranges. Large docs (`spotify-veri-ve-zip.md`, `guvenlik.md`): grep, never read whole.
- Do not re-read files already read this session.
- Pipe command output through `tail -n 40` or grep. For long runs, write output to a file and read only failures.
- Avoid recursive grep from the workspace root (it walks every `node_modules`); use `git grep` inside one repo.
- Delegate mechanical work (renames, repetitive edits, boilerplate) to a subagent.
- When a task is done, say so and suggest /clear.
- ARCHITECTURE.md stays under one page; only L3 edits it.

## Long commands
- Locally run only typecheck, lint on changed files, tests for changed files.
- Web CI runs only on `master`, and every web push costs a Vercel build, so a `wip/` push does not give CI results. Run `npm run build` / full `npm run test` locally in the background before asking the owner to push; read Vercel build logs after the owner pushes.
- Worker: full `python -m pytest -q` locally in the background, or push the worker branch and read `gh run view --log-failed`.
- Run waits in the background; never block.
- Max 3 fix attempts for the same error, then write findings to OPEN.md and stop.

## Git (Claude)
- L3/L2 branch: `agent/<short-task>` in each repo you change (workers use `wip/`). Commit freely; push root, worker and portfolio branches freely; web push follows AGENTS.md Git rules.
- Commits go out in the owner's name: the repo's own git identity, no `Co-Authored-By` trailer (owner, 2026-10-21). Portfolio commits use the GitHub noreply e-mail.
- Report per repo: directory, branch, commit, pushed or not.

## Rule files
Only L3 edits rule files (AGENTS.md, CLAUDE.md, ARCHITECTURE.md, `.cursor/rules/`, `.agents/rules/`, `.claude/`). Log changes in DECISIONS.md.

## Green-branch rule
- If a work branch is green (CI and quality gates pass), merge it into `main` and delete the branch. Pushing `main` still follows the push/approval rules stated elsewhere in this repo.
