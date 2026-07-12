"""Katalog dolgusu — ISRC + duration_ms + album + release_year.

── NEDEN (NotebookLM raporu + canlı ölçüm, 2026-07-12) ──

1) **ISRC = %2,5** (292/11.691). Taşıma motoru (src/lib/migration/engine.ts) ÖNCE
   ISRC arıyor (`search?q=isrc:...`); bulamazsa isim+sanatçı **bulanık aramasına**
   düşüyor. Yani pratikte TÜM taşıma en zayıf yolla yapılıyor — "Nowadays" diye
   arayıp ilk çıkanı alıyor.

   Ama `spotify_id` = **%99,8** (11.668/11.691). Rapor doğruladı:
   `external_ids.isrc` Development Mode'da DA dönüyor ve **batch endpoint**
   (`GET /v1/tracks?ids=`, 50'lik) çalışıyor → 11.668 track = **234 istek**.

2) **duration_ms = 11.692/11.692 NULL.**
   ⚠ Rapor "duration_ms = 0 → çalınamaz içerik" dedi — **YANILDI**. Değer 0 değil,
   NULL. Veri hiç yazılmamış. Kök neden bulundu: `insert_tracks_batch` RPC'si bu
   alanı yazmaya HAZIR, ama `export_runner.py` payload'a KOYMUYOR. Zaten ZIP
   export'u da vermiyor (yalnız `ms_played` var = dinlenen süre, `duration_ms`
   = şarkının tam süresi yok).

Dördü de aynı endpoint'ten gelir → **tek işte dört sorun**.

── Güvenlik ağları ──
- Batch = 50 (Spotify sınırı). Rapor: tekil istek Development Mode'da 403 riski.
- Bulunamayan track de `catalog_backfill_at` alır → **sonsuz retry yok**.
- 429/kota → `SpotifyQuotaExhausted` (mevcut altyapı) → cron sessizce çıkar,
  bir sonraki tur devam eder. Dolgu **kaldığı yerden** sürer.
- COALESCE ile yazılır (RPC) → dolgu asla veri SİLMEZ.
"""
from __future__ import annotations

import logging
from typing import Any

from app.services.spotify_lookup import (
    SpotifyQuotaExhausted,
    _get_access_token,
    _with_retry,
)

logger = logging.getLogger("rosso.worker.catalog_backfill")

# Spotify /v1/tracks?ids= üst sınırı. Rapor: "50-item increments, tam 234 istek".
_BATCH = 50


def _release_year(album: dict[str, Any] | None) -> int | None:
    """album.release_date → yıl. Format 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD'."""
    if not album:
        return None
    rd = album.get("release_date")
    if not rd or not isinstance(rd, str):
        return None
    head = rd[:4]
    if not head.isdigit():
        return None
    year = int(head)
    # Saçma yılları yazma (bozuk veri) — 1900 öncesi kayıtlı müzik yok.
    return year if 1900 <= year <= 2100 else None


def parse_track(t: dict[str, Any] | None) -> dict[str, Any] | None:
    """Spotify track nesnesi → dolgu satırı. Geçersizse None."""
    if not t or not t.get("id"):
        return None
    album = t.get("album") or {}
    return {
        "spotify_id": t["id"],
        "isrc": (t.get("external_ids") or {}).get("isrc"),
        "duration_ms": t.get("duration_ms"),
        "album": album.get("name"),
        "release_year": _release_year(album),
    }


def fetch_batch(ids: list[str], token: str, http: Any) -> list[dict[str, Any]]:
    """Track'leri TEKİL uçtan çeker (`GET /v1/tracks/{id}`).

    🔴 CANLI BULGU (2026-07-12): toplu uç (`GET /v1/tracks?ids=`) Development
    Mode'da **403 Forbidden** veriyor. Cron ilk turda patladı.

    Kanıt (canlı ölçüm, aynı 3 id):
        /v1/tracks?ids=a,b,c   → HTTP 403 Forbidden
        /v1/tracks/{id} × 3    → HTTP 200, 3/3 (ISRC + duration geldi)

    ⚠ NotebookLM raporu "batch endpoint 50'lik çalışıyor, 234 istek" dedi —
    **YANILDI**. Bu tuzak zaten biliniyordu (hafıza: "Spotify Dev Mode batch
    /tracks 403"), ama rapora güvenilip atlandı. Rapor da olsa **ölçmeden inanma**.

    Maliyet: 50 kat fazla istek (234 → ~11.700). Rate-limit'e takılmamak için
    `_with_retry` her çağrıda uygulanır; kota tükenirse SpotifyQuotaExhausted
    yukarı fırlar ve cron 'partial' der (veri kaybı yok, sonraki tur devam eder).

    Bulunamayan track (silinmiş/bölgesel) yine de işaretlenir → sonsuz retry olmaz.
    """
    out: list[dict[str, Any]] = []

    for sid in ids:
        def _do(track_id: str = sid) -> Any:
            r = http.get(
                f"https://api.spotify.com/v1/tracks/{track_id}",
                headers={"Authorization": f"Bearer {token}"},
                timeout=20.0,
            )
            # 404 = silinmiş/bölgesel. Hata DEĞİL — işaretlenip geçilir.
            if r.status_code == 404:
                return None
            r.raise_for_status()
            return r

        resp = _with_retry(_do)
        row = parse_track(resp.json()) if resp is not None else None

        if row:
            out.append(row)
        else:
            # Bulunamadı: yine de catalog_backfill_at alsın, yoksa kuyruk
            # hiç boşalmaz ve her turda aynı id tekrar denenir.
            out.append({
                "spotify_id": sid,
                "isrc": None, "duration_ms": None, "album": None, "release_year": None,
            })

    return out


def run_one_catalog_batch(
    client: Any, settings: Any, *, max_batches: int = 8
) -> dict[str, Any]:
    """Bir cron turunda `max_batches` × 50 track dolgula.

    max_batches=8 → tur başına 400 track, 8 istek. 11.668 track ≈ 30 tur.
    Cron 5 dakikada bir çalışıyorsa katalog ~2,5 saatte dolar.
    """
    import httpx

    processed = 0
    updated = 0

    with httpx.Client(timeout=httpx.Timeout(20.0)) as http:
        # App token (client credentials) — kullanıcı oturumu GEREKMEZ, katalog
        # verisi herkese aynı. Kullanıcı token'ı kullanmak yanlış olurdu:
        # kullanıcı bağlantısını kesince dolgu ölürdü.
        token = _get_access_token(
            settings.spotify_client_id, settings.spotify_client_secret, http
        )
        if not token:
            logger.warning("Spotify app token alınamadı — dolgu atlanıyor")
            return {"outcome": "error", "processed": 0, "updated": 0, "error": "no_token"}

        for _ in range(max_batches):
            res = (
                client.table("tracks")
                .select("spotify_id")
                .is_("catalog_backfill_at", "null")
                .not_.is_("spotify_id", "null")
                .or_("isrc.is.null,duration_ms.is.null")
                .order("created_at")
                .limit(_BATCH)
                .execute()
            )
            ids = [r["spotify_id"] for r in (res.data or []) if r.get("spotify_id")]
            if not ids:
                # Kuyruk boş — iş bitti.
                return {
                    "outcome": "empty" if processed == 0 else "success",
                    "processed": processed,
                    "updated": updated,
                }

            try:
                rows = fetch_batch(ids, token, http)
            except SpotifyQuotaExhausted as exc:
                # Kota tükendi: o ana kadar yazılanlar KORUNUR, tur biter.
                # Bir sonraki cron kaldığı yerden devam eder (idempotent).
                logger.warning("Spotify kotası tükendi — dolgu duraklatıldı: %s", exc)
                return {
                    "outcome": "partial",
                    "processed": processed,
                    "updated": updated,
                    "error": "quota_exhausted",
                }

            if not rows:
                logger.warning("Batch boş döndü — dolgu duraklatıldı")
                return {
                    "outcome": "partial", "processed": processed, "updated": updated,
                    "error": "empty_batch",
                }

            try:
                w = client.rpc("apply_catalog_backfill", {"p_rows": rows}).execute()
                updated += int(w.data or 0)
            except Exception as exc:  # noqa: BLE001
                # Yazım hatası SESSİZCE yutulmaz (B19 dersi) — tur error ile biter.
                logger.exception("apply_catalog_backfill yazım hatası")
                return {
                    "outcome": "error", "processed": processed, "updated": updated,
                    "error": str(exc)[:300],
                }

            processed += len(ids)

    return {"outcome": "success", "processed": processed, "updated": updated}
