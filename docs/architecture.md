# Architecture

`web/` serves the Next.js 16 application. Supabase owns authentication (cookie-based via `@supabase/ssr`), row access policies, listening history, summaries, token expiry reminders, and the schedules in [cron.sql](../web/supabase/kurulum/cron.sql).

[Data](../web/src/app/%28dashboard%29/data/page.tsx) queues a validated Spotify export. GitHub Actions calls the [Python import entry point](../worker/app/pipeline/export_runner.py). The importer inserts and reconciles listens in Postgres. The web scheduler reads those listens through the ranking function in [schema.sql](../web/supabase/kurulum/schema.sql) and verifies the ordered Spotify playlist. [Recovery tests](../web/src/lib/services/auto-playlist-generator.test.ts) cover concurrent runs and interrupted writes.

Monthly encrypted database backups (`0 4 1 * *`) and hourly health + token expiry checks (`saglik_kontrolu`) are driven by `pg_cron` and notify the owner through GitHub Actions ([db-yedek.yml](../.github/workflows/db-yedek.yml), [saglik-alarm.yml](../.github/workflows/saglik-alarm.yml)).

Phone use is the responsive web app with [PWA manifest and icons](../web/src/app/manifest.ts) — there is no native mobile app. [CI](../.github/workflows/tests.yml) runs web checks (`type-check`, `lint`, `test`, `build`), worker `pytest`, and Semgrep security scanning. [Operations](operations.md) describes deployment and secrets.
