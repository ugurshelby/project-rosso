# Operations

## Current installation

`ugurshelby/project-rosso` is the single monorepo (`web/`, `worker/`, `.github/workflows/`). Vercel connects to `ugurshelby/project-rosso` and deploys from `web`. The personal profile sets `NEXT_PUBLIC_ROSSO_INSTANCE=personal` at build and runtime. The canonical origin is `https://www.project-rosso.site`. Match it in Vercel, Spotify and Supabase callback settings, and the Supabase Vault `app_url`.

## Automated maintenance, monthly backups and GitHub health alarms

All recurring work is driven by Supabase `pg_cron` (`web/supabase/kurulum/cron.sql`) — never GitHub `schedule` triggers, which pause after 60 idle days.

- **Monthly encrypted DB backup (`rosso-db-yedek-cron`, `0 4 1 * *`):** Runs on the 1st of every month at 04:00 UTC via `invoke_db_yedek()`, triggering `.github/workflows/db-yedek.yml` (`repository_dispatch: db_yedek`). Encrypted `.sql.gz.gpg` dumps are stored as GitHub Actions artifacts for 90 days (last 3 monthly snapshots) and recorded in `pipeline_runs` (`db_yedek`).
- **Hourly health watch & token expiration reminders (`rosso-saglik-cron`, `20 * * * *`):** Runs `saglik_kontrolu()` every hour. Checks Spotify sync freshness, cron HTTP responses, `pg_cron` failures, mood runs, stuck ZIP jobs, monthly backup freshness (33-day threshold), automatic playlists, user queues, and `public.token_hatirlaticilar` expiry dates.
- **GitHub issue & email notifications (`.github/workflows/saglik-alarm.yml`):** Any detected failure or upcoming token/domain/subscription expiration dispatches `saglik_alarm` to `ugurshelby/project-rosso`, opening or commenting on a `saglik`-labeled issue mentioning `@ugurshelby` (which sends an immediate GitHub email notification). When the issue resolves, `saglik_duzeldi` automatically closes it.
- **Dispatch channel:** Uses Supabase Vault (`saglik_github_token` + `saglik_github_repo`) directly when configured, or falls back to `POST /api/cron/github-dispatch` authenticated with `CRON_SECRET` using Vercel's `WORKER_GITHUB_PAT` and `WORKER_GITHUB_REPO`.

## Required secrets

- **GitHub Actions (`ugurshelby/project-rosso`):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `YEDEK_PAROLA`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `LAST_FM_API_KEY`.
- **Supabase Vault:** `app_url`, `cron_secret`, `saglik_github_repo` (`ugurshelby/project-rosso`), optional `saglik_github_token`.
- **Vercel (`project-rosso`):** `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `WORKER_SHARED_SECRET`, `TOKEN_ENCRYPTION_KEY`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `WORKER_GITHUB_PAT`, `WORKER_GITHUB_REPO`.
