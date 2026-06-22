"""Worker yapılandırması — env'den okunur, eksikse erken patlar."""
from __future__ import annotations

import os
from functools import lru_cache

from dotenv import load_dotenv
from pydantic import BaseModel

# worker/.env veya kök .env.local'den yükle (varsa)
load_dotenv()
load_dotenv("../.env.local")


class Settings(BaseModel):
    """Worker server-side; service role kullanır (RLS bypass ile batch insert)."""

    supabase_url: str
    supabase_service_role_key: str

    # Storage bucket — Spotify ZIP'leri (migration 0001 ile uyumlu)
    export_bucket: str = "spotify-exports"
    # pgmq kuyruk adı (migration 0002 ile uyumlu)
    export_queue: str = "export_processing"
    # play_events batch insert boyutu
    batch_size: int = 1000

    # Spotify API (G.2 track lookup)
    spotify_client_id: str = ""
    spotify_client_secret: str = ""

    # YT Music OAuth (Faz 5)
    youtube_client_id: str = ""
    youtube_client_secret: str = ""

    # Token şifreleme (Faz 5) — Python worker token'ları çözmek için
    token_encryption_key: str = ""

    # Apple Music (Faz 3.8 metadata enrichment)
    apple_team_id: str = ""
    apple_key_id: str = ""
    apple_private_key: str = ""  # ES256 .p8 key content (PEM string)


@lru_cache
def get_settings() -> Settings:
    url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise RuntimeError(
            "SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY zorunlu (worker server-side)."
        )
    return Settings(
        supabase_url=url,
        supabase_service_role_key=key,
        spotify_client_id=os.environ.get("SPOTIFY_CLIENT_ID", ""),
        spotify_client_secret=os.environ.get("SPOTIFY_CLIENT_SECRET", ""),
        youtube_client_id=os.environ.get("YOUTUBE_CLIENT_ID", ""),
        youtube_client_secret=os.environ.get("YOUTUBE_CLIENT_SECRET", ""),
        token_encryption_key=os.environ.get("TOKEN_ENCRYPTION_KEY", ""),
        apple_team_id=os.environ.get("APPLE_TEAM_ID", ""),
        apple_key_id=os.environ.get("APPLE_KEY_ID", ""),
        apple_private_key=os.environ.get("APPLE_PRIVATE_KEY", ""),
    )
