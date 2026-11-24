# Self-hosting Rosso

This guide installs Rosso into an empty Supabase project. For an existing installation, keep the database and follow [Changing the deployment source](#changing-the-deployment-source).

| You need | Free tier is enough? |
|---|---|
| A **Supabase** account (database, auth, storage, scheduler) | Yes |
| A **Vercel** account (hosts the web app) | Yes (Hobby) |
| A **Spotify** account + a free **developer app** | Yes |
| **Node.js 22** on your computer (the version used in CI) | — |
| A **GitHub** account (only for the optional worker) | Yes |

---

## 1. Get the code

```bash
git clone https://github.com/ugurshelby/project-rosso.git
cd project-rosso/web
npm ci
```

(Prefer to fork first if you want your own copy on GitHub — recommended if you'll use the optional worker.)

## 2. Create the Supabase project

1. <https://supabase.com/dashboard> → **New project**. Pick a region close to you and a strong database password (save it).
2. Wait until the project is ready, then collect:
   - **Project URL** and **anon (publishable) key** — *Project Settings → API*
   - **service_role key** — same page (keep it secret; it never goes to the browser)
   - **Connection string** — click **Connect** at the top → **Session pooler** → copy the `postgresql://…` string and replace `[YOUR-PASSWORD]` with your database password.
3. Enable the email provider in Supabase Auth. Configure SMTP before inviting people. The default mail service restricts delivery to project team members. [Supabase email delivery](https://supabase.com/docs/guides/auth/auth-smtp)

## 3. Fill in `web/.env.local`

```bash
cp .env.example .env.local
```

Set at least these:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from step 2 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
| `DATABASE_URL` | the Session-pooler connection string (used **only** by the install script) |
| `NEXT_PUBLIC_APP_URL` | where the app will live, **no trailing slash**, e.g. `https://my-rosso.vercel.app` (choose the Vercel project name now: `https://<name>.vercel.app`) |
| `TOKEN_ENCRYPTION_KEY` | 32+ random characters (encrypts Spotify tokens): `openssl rand -hex 32` |
| `CRON_SECRET` | random string, 24+ chars — the scheduler and the app share it: `openssl rand -hex 32` |
| `WORKER_SHARED_SECRET` | another random string |

Everything else is optional (see comments in `.env.example`).

## 4. Install the database

```bash
npm run kur
```

This installs the schema (tables, RLS, functions, storage buckets and the sign-up gate), stores `app_url` and `cron_secret` in Supabase Vault, and schedules the background jobs with `pg_cron` (Spotify sync, recap refresh, mood playlists, catalog upkeep, log cleanup). It stops if it finds an existing Rosso tracks table. If an installation fails partway through, inspect the reported step before retrying.

> If the connection fails, make sure you used the **Session pooler** string, not "Direct connection" (IPv6-only). Some corporate networks block Postgres ports — try from home or a phone hotspot.

## 5. Deploy the app to Vercel

Import your repository into Vercel.

- **Root Directory:** `web`
- **Environment variables:** enter the same values as your `.env.local` (all of the table in step 3 except `DATABASE_URL`, which the app does not need).
- Use the project name you chose in step 3 so `NEXT_PUBLIC_APP_URL` is correct. If the URL differs, fix `NEXT_PUBLIC_APP_URL` in Vercel **and** re-run this in the SQL editor:

```sql
select vault.update_secret((select id from vault.secrets where name = 'app_url'), 'https://YOUR-REAL-URL');
```

## 6. Tell Supabase where your site lives

*Supabase → Authentication → URL Configuration*
- **Site URL:** your app URL
- **Redirect URLs:** add `https://YOUR-APP/api/auth/callback`

Use the final HTTPS origin that actually serves the site for Vercel's primary domain, `NEXT_PUBLIC_APP_URL`, Supabase's Site URL and the Vault `app_url`. Register the Spotify callback on that same origin. A redirect from the apex to `www` can drop the scheduler's authorization header.

In Supabase Auth's SMTP settings, enter the verified sender address, sender name, host, port, username and password supplied by your mail provider. Keep SMTP credentials in Supabase. Set `NEXT_PUBLIC_SUPPORT_EMAIL` to the address people can reply to. Set `NEXT_PUBLIC_PRIVACY_EMAIL` if privacy requests use a separate inbox. Confirm delivery with a password reset for an existing test account and follow the link back to your domain.

## 7. Create your account (you become the owner)

Open your site → **Register**. The very first account on a fresh install becomes the **owner**; after that sign-ups are closed for everyone except people you invite (Settings → *Invite a friend*).

## 8. Connect Spotify

You bring your own (free) Spotify developer app — Rosso never shares credentials between installs.

**Spotify's Development Mode rules (since February/March 2026):** the app owner's account needs **Spotify Premium** (if it lapses the app stops working until you resubscribe), one Development Mode app per developer, and **at most 5 authorized users** per app. Rosso fits inside this: you plus up to 4 invited friends (`MAX_DAVET = 4`). Some endpoints changed too: playlist contents are read from `/playlists/{id}/items`, the bulk `/v1/tracks?ids=` call is closed, and "is this playlist still in my library" uses `/me/library/contains`. Source: Spotify's [February 2026 migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide).

1. <https://developer.spotify.com/dashboard> → **Create app**. Redirect URI: `https://YOUR-APP/api/spotify/callback`. Select *Web API*.
2. In Rosso open **Data** (the setup wizard shows exactly this redirect URI), paste the **Client ID** and **Client Secret**, then connect.
3. In the Spotify dashboard → your app → **User Management**, add the email of *your own* Spotify account (Development Mode only lets listed users through).
4. If Spotify ever revokes access (you removed the app from your account, or rotated the Client Secret), Rosso marks the connection inactive and the bell menu says *Your Spotify connection dropped* with a link to **Data**; reconnect there.
5. Optional but recommended: request your **Extended streaming history** at <https://www.spotify.com/account/privacy/> and upload the ZIP on the **Data** page when it arrives (it can take a few days). That is what powers Journey and multi-year Recaps.

Within minutes the scheduler starts syncing your recent plays.

## 9. Optional extras

### Invite a friend
*Settings → Invite a friend* → add their email. Then add the same email in your Spotify dashboard → **User Management** (Spotify has no API for this step). Development Mode allows 5 users per app (you + 4 invites); your friends' data lives in *your* database, so only invite people you trust and tell them so.

### The worker (ZIP import + catalog upkeep + backups)
Heavy jobs run in **GitHub Actions**, on demand, so nothing runs 24/7.
1. Use your own copy of this repo (fork).
2. *Settings → Secrets and variables → Actions* → add: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LASTFM_API_KEY` (free at last.fm/api), `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`. For weekly encrypted DB backups also `SUPABASE_DB_URL` and `YEDEK_PAROLA` (a passphrase you keep in a password manager, *not* in Supabase). The weekly run is started by `pg_cron` (Sunday 04:00 UTC, `invoke_db_yedek()`), not by a GitHub schedule (GitHub stops schedules after 60 days without a push), so it needs the same two Vault secrets as the health alarm below (`saglik_github_token`, `saglik_github_repo`). Each run records `pipeline_runs.run_type = 'db_yedek'`; the health check alarms when the last backup failed or is older than 8 days.
3. Create a fine-grained GitHub token limited to your fork with **Contents: read/write** (used for `repository_dispatch`) and set in Vercel: `WORKER_GITHUB_PAT=<token>` and `WORKER_GITHUB_REPO=<you>/<fork>`.

Without the worker, live listening sync and everything except large ZIP imports and catalog cover/genre upkeep still work.

### On your phone
- **Any phone:** open your site and add it to the home screen (iPhone: Safari → Share → *Add to Home Screen*; Android: Chrome menu → *Install app*). It opens full screen like an app.
- **Android app (early, not yet tested on a device):** [`mobile/README.md`](mobile/README.md). Before the first build, add `rosso://**` in Supabase → Authentication → URL Configuration → Redirect URLs so confirmation and reset e-mails return to the app.

### Sign-in with Google/Spotify/Apple
Enable each optional sign-in provider in Supabase Auth after configuring its provider credentials. Use the Supabase callback URL shown in the provider settings. Allow your app origin with `/api/auth/callback` and, if using the native app, `rosso://auth-callback` in Supabase redirect URLs. Set `NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED=true` and the matching `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED`, `NEXT_PUBLIC_AUTH_SPOTIFY_ENABLED`, or `NEXT_PUBLIC_AUTH_APPLE_ENABLED` flag to `true` in a test deployment. Verify sign-in with a test account before enabling the flag in production. Spotify sign-in and the separate Spotify library connection have distinct callbacks.

---

## Keeping it alive (yearly checklist)

- **Supabase pauses free projects that get no activity for 7 days.** The scheduled jobs run inside the database every few minutes, which should count as activity, but if you ever get a pause warning, open the dashboard and click **Resume** (you have 90 days; nothing is lost).
- Renew your domain if you use a custom one.
- Check that database backups still complete, review their retention, and verify that you can decrypt and restore a recent backup into a separate database.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `npm run kur` cannot connect | Used "Direct connection" instead of **Session pooler**, wrong password, or a network that blocks Postgres |
| Sign-up says "check the details" | Sign-up is invite-only and an owner already exists — ask the owner to invite your email |
| Spotify says "not registered for this application" | Add the account under *User Management* in the Spotify developer dashboard |
| Login mail never arrives | Check the sender domain, SMTP delivery log and Supabase Auth log, then retry with an authorized test address |
| Nothing syncs | `app_url`/`cron_secret` in Vault don't match Vercel (`select * from cron.job_run_details order by start_time desc limit 5;` shows cron activity; `select * from net._http_response order by created desc limit 5;` shows the responses) |
| Every cron response is 401 although the secrets match | `app_url` points at a domain that **redirects** (e.g. apex → `www`). The redirect drops the `Authorization` header. Set `app_url` to the exact primary domain shown in Vercel → Domains. |

## Optional: health alarm (e-mail when something breaks)

Every hour `saglik_kontrolu()` checks Spotify sync freshness, failing cron responses, failed `pg_cron` runs, the mood job, stuck ZIP imports, the weekly backup, last month's automatic playlist and per-user background jobs that failed 6 times in a row, and records the result in `pipeline_runs` (`run_type = 'saglik'`). To get an e-mail when something breaks:

1. Keep the workflow `.github/workflows/saglik-alarm.yml` in your fork (it opens one issue labelled `saglik` as `github-actions[bot]` and mentions you, so GitHub e-mails you; it closes the issue when things recover).
2. Create a fine-grained GitHub token for **your fork only** with *Contents: Read and write* (needed for `repository_dispatch`).
3. In the Supabase SQL editor:

```sql
select vault.create_secret('<your token>', 'saglik_github_token');
select vault.create_secret('<you>/<your-fork>', 'saglik_github_repo');
select public.saglik_kontrolu('alarm');   -- test: an issue should open within a minute
select public.saglik_kontrolu('duzeldi'); -- test: it should close
```

Without these two secrets the check still runs and records its result; it just doesn't alert.

## Changing the deployment source

Use this procedure when an existing Rosso installation moves from separate web and worker repositories to this monorepo. Keep the same Spotify app, Supabase project, encryption key, domain and mail provider. The database installer is for a new project.

1. Run the monorepo CI on the release commit. Build a preview with isolated test settings. For the project's own site, set `NEXT_PUBLIC_ROSSO_INSTANCE=personal` at build time and runtime. This enables the existing bilingual About and Terms pages, uses the project's published contact address, and retains the personal site identity. Rosso builds listening summaries from stored data. Leave this variable empty for an independent installation.
2. Record the current Vercel deployment, repository dispatch targets and automatic-playlist schedule. Pause the old automatic playlist writers and let active runs finish. Review [the existing-installation SQL update](web/supabase/kurulum/upgrade-top50.sql) against the current `get_top_tracks_for_rule` definition, then apply the reviewed update before enabling the new writer. Existing period rows remain in place.
3. Keep the existing Vercel project and its connection to `ugurshelby/project-rosso`. Change its Root Directory to `web`. Keep its environment and domain. Confirm that Vercel, Supabase Auth, Spotify's callback and the Vault `app_url` use the final HTTPS origin. On the Rosso site this is `https://www.project-rosso.site`. Confirm `CRON_SECRET` independently of the worker secret and verify the configured Supabase Auth SMTP sender.
4. Install the worker's Actions secrets here. Set Vercel's `WORKER_GITHUB_REPO` and Vault's `saglik_github_repo` (used by health alerts and encrypted backups) to this repository. Scope both dispatch tokens to it. Repository dispatch uses the default branch, so confirm the workflows are on that branch before switching either target.
5. Enable the web `rosso-auto-playlists-cron` schedule (`25 */6 * * *`). Confirm delivery of a test password-reset email, opening the link on the configured domain, and verify one dispatch run on the new default branch. In `pipeline_runs`, match a completed automatic period's Spotify ID, track count and sequence to Spotify. Verify there is one scheduled writer before archiving any old source.

For rollback, pause the new playlist writer before restoring the previous web deployment and both dispatch targets together. Restore the previous scheduler only after checking there are no active runs from the new deployment. Keep the pre-cutover SQL function definition with the release record in case the old version needs its original inclusive end boundary.

### Recovering an interrupted automatic playlist

Monthly and yearly rules use a UTC start and an exclusive end. Rosso groups runs by rule, period and platform. A confirmed empty period closes with zero tracks. A catalogue or Spotify error remains eligible for retry, and a saved Spotify playlist ID is reused. The background log distinguishes `empty`, `success`, `partial` and `error`.

If the Spotify create response was lost, the next run looks for the Rosso marker in a playlist owned by the connected Spotify account. A matching name is insufficient. If the marker cannot be found, the run remains open for reconciliation and sends no second create request. Check the connected Spotify library and reconcile the pending row before clearing its creation marker. When Spotify confirms that a playlist was removed, Rosso shows that state and keeps the period closed.

For the complete production acceptance and rollback sequence, see [Operations](docs/operations.md).
