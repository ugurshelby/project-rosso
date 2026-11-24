# Operations

## Current installation

Keep the existing Vercel project, Spotify developer application, Supabase project, token encryption key and Supabase Auth SMTP configuration. Vercel connects to `ugurshelby/project-rosso` and deploys from `web`. The personal profile sets `NEXT_PUBLIC_ROSSO_INSTANCE=personal` at build and runtime. The canonical origin is `https://www.project-rosso.site`. Match it in Vercel, Spotify and Supabase callback settings, and the Vault application URL.

## Release acceptance

1. Record the current Vercel deployment, Root Directory, scheduler and both dispatch targets. Wait for the authorized release commit and the web and worker CI jobs on the target's default branch.
2. Set up the required GitHub Actions secret names. Scope the Vercel and Vault GitHub tokens to the target repository. Set Vercel's `WORKER_GITHUB_REPO` and Vault's `saglik_github_repo` to `ugurshelby/project-rosso`.
3. Pause the prior automatic playlist writers and let active jobs finish. Review [the forward SQL update](../web/supabase/kurulum/upgrade-top50.sql) against the live definition. Change the Vercel root and enable the web writer after the reviewed database update. The [fresh installer](../SELF-HOSTING.md) is for a new database.
4. Record run IDs for a ZIP import, an encrypted backup with a downloadable output, and a health alert that opens and closes. Record imported rows. Confirm a test recovery email arrives and returns to the primary origin. Check one completed playlist period against its Spotify ID, track count and order.
5. For rollback, pause the new writer before restoring the previous Vercel deployment, Root Directory and both dispatch targets together. Restore its schedule after active new jobs finish. Keep the pre-release SQL definition with the rollback record.

## Retiring the former repositories

The owner retires `rosso-hafiza`, `rosso-worker` and `rosso` after release acceptance. Preserve required branches and tags in private Git archives. Copy any needed uncommitted or untracked work separately. Download and verify the last encrypted backup artifact, and retain its key separately. Git archives contain commit objects and refs. Local work and Actions artifacts require their own records.
