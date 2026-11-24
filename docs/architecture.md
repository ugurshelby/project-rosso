# Architecture

`web/` serves the Next.js application. Supabase owns authentication, row access policies, listening history, summaries and the schedules in [cron.sql](../web/supabase/kurulum/cron.sql).

[Data](../web/src/app/%28dashboard%29/data/page.tsx) queues a validated Spotify export. GitHub Actions calls the [Python import entry point](../worker/app/pipeline/export_runner.py). The importer inserts and reconciles listens in Postgres. The web scheduler reads those listens through the ranking function in [schema.sql](../web/supabase/kurulum/schema.sql) and verifies the ordered Spotify playlist. [Recovery tests](../web/src/lib/services/auto-playlist-generator.test.ts) cover concurrent runs and interrupted writes.

Phone use is the responsive web app with [PWA manifest and icons](../web/src/app/manifest.ts). [CI](../.github/workflows/tests.yml) runs a separate job in each of `web/` and `worker/`. [Operations](operations.md) describes dispatch and deployment.
