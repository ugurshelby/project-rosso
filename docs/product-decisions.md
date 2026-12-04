# Product decisions

Rosso is a personal Spotify listening archive for the web. It preserves private listening history and lets each user revisit their own plays, taste, recaps, journey and playlists. There is no social layer, no admin panel, no AI in the personal instance, and no native mobile app — phone use is the responsive web interface.

The owner's live installation runs on `https://www.project-rosso.site`. Independent installations bring their own Spotify developer app, Supabase database and HTTPS origin. The owner account can invite and set up up to four friends (`MAX_DAVET = 4`) directly from Settings.

`ugurshelby/project-rosso` is the sole product monorepo (`web/` + `worker/` + `.github/workflows/`).
