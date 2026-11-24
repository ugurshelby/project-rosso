# Product decisions

Rosso is a personal Spotify listening archive. It preserves private listening history and lets users revisit their own plays, recaps and playlists. Its first installation is the owner's site. Independent installations bring their own Spotify app, Supabase database and HTTPS origin. The first account can invite up to four people.

The personal site uses the published Rosso identity. Independent installations use their configured contact channels and origin. Listening summaries use the stored listening history. New deployment and data retention decisions belong in the project's release review.

`ugurshelby/project-rosso` is the permanent product repository. The former repositories supply history for the initial migration. [Operations](operations.md) records how to retire them after acceptance.
