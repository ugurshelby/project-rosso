# Architecture

`web/` serves the Next.js application and exposes the HTTP routes used by the Expo client. Supabase owns authentication, row access policies, listening history, summaries and the schedules in [cron.sql](../web/supabase/kurulum/cron.sql).

[Data](../web/src/app/%28dashboard%29/data/page.tsx) queues a validated Spotify export. GitHub Actions calls the [Python import entry point](../worker/app/pipeline/export_runner.py). The importer inserts and reconciles listens in Postgres. The web scheduler reads those listens through the ranking function in [schema.sql](../web/supabase/kurulum/schema.sql) and verifies the ordered Spotify playlist. [Recovery tests](../web/src/lib/services/auto-playlist-generator.test.ts) cover concurrent runs and interrupted writes.

The [Expo client](../mobile/README.md) uses the same instance and API. [CI](../.github/workflows/tests.yml) runs a separate job in each component directory. [Operations](operations.md) describes dispatch and deployment.
