# Rosso

Rosso is a private listening archive for Spotify. Import an extended streaming history ZIP, connect Spotify to collect recent plays, then revisit a month or year and save its most-played tracks as a playlist.

[Project website](https://www.project-rosso.site) · [Self-hosting guide](SELF-HOSTING.md) · [MIT license](LICENSE)

## A listen from import to playlist

A Spotify export captures years of history. The live API covers recent listening. Both can report the same play, and Spotify can assign different track IDs to the same recording. Rosso reconciles these sources in Postgres so importing an archive later does not double the listening totals.

| Follow the data | Implementation |
| --- | --- |
| An uploaded ZIP enters the import queue. GitHub Actions starts a Python worker on demand. | [Worker entry point](worker/app/pipeline/export_runner.py) · [ZIP validation tests](worker/tests/test_zip_guard.py) |
| Postgres stores plays and builds per-user summaries. The dashboard, Recap and Journey read those summaries. | [Database definitions](web/supabase/kurulum/schema.sql) · [Dashboard routes](web/src/app/%28dashboard%29) |
| Every six hours, the web job ranks plays in closed UTC months or the previous UTC year, saves the Spotify playlist ID, then checks the tracks and their order. | [Schedule](web/supabase/kurulum/cron.sql) · [Ranking SQL](web/supabase/kurulum/upgrade-top50.sql) · [Spotify writer](web/src/lib/services/auto-playlist-generator.ts) · [Recovery and concurrency tests](web/src/lib/services/auto-playlist-generator.test.ts) |

The web app and the Python worker share this repository. Each runs from its own directory. Supabase runs the clock. Short requests go to Next.js on Vercel. ZIP imports, catalogue maintenance and encrypted backups run as GitHub Actions jobs. On a phone, open the site and add it to the home screen; the web app ships a [manifest](web/src/app/manifest.ts) and PWA icons for that path. There is no separate native client in this repository.

## Running it

For a fresh installation, start with the [setup guide](SELF-HOSTING.md). Bring a Supabase project and your own Spotify developer app. Each install owns its credentials and listening history. The first account owns the instance and can invite up to four people.

For local development, install the web dependencies with `npm ci` in `web/`. With the web environment configured, `npm run dev` serves the app on port 3847. The owner's deployment uses the same source with its public identity enabled. [Existing installation guide](SELF-HOSTING.md#changing-the-deployment-source)

| Directory | Develop and verify |
| --- | --- |
| [web](web) | Next.js and TypeScript. Run `npm run type-check`, `npm test` and `npm run build` from this directory. |
| [worker](worker) | Python 3.11 or newer. Install with `python -m pip install -e ".[dev]"`, then run `python -m pytest -q`. |
| [.github/workflows](.github/workflows) | Checks for web and worker, plus the on-demand production jobs. |

The interface supports Turkish and English. [Project and maintainer](https://www.project-rosso.site/about) · [Contact](mailto:iletisim@project-rosso.site)
