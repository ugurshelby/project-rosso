"""Supabase tabanlı TrackRepo — matcher'a gerçek tracks erişimi sağlar.

Batch matching için: önce spotify_id/ISRC toplu çekilir (az sorgu),
fuzzy gerekince pg_trgm ile aday alınır.
"""
from __future__ import annotations

from typing import Any

from supabase import Client


class SupabaseTrackRepo:
    """matcher.TrackRepo protokolünü Supabase ile karşılar."""

    def __init__(self, client: Client):
        self._client = client

    def find_by_spotify_id(self, spotify_id: str) -> dict[str, Any] | None:
        res = (
            self._client.table("tracks")
            .select("id, title, artists, duration_ms")
            .eq("spotify_id", spotify_id)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        return rows[0] if rows else None

    def find_by_isrc(self, isrc: str) -> dict[str, Any] | None:
        res = (
            self._client.table("tracks")
            .select("id, title, artists, duration_ms")
            .eq("isrc", isrc)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        return rows[0] if rows else None

    def find_fuzzy_candidates(
        self, title: str, artists: list[str]
    ) -> list[dict[str, Any]]:
        # pg_trgm benzerliğiyle başlık adayları (ilk 10)
        res = (
            self._client.table("tracks")
            .select("id, title, artists, duration_ms")
            .ilike("title", f"%{title[:40]}%")
            .limit(10)
            .execute()
        )
        return res.data or []
