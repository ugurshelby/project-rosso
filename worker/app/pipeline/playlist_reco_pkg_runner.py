"""Playlist öneri paketi üretimi (Aşama 3 · paket #7 — SON PAKET).

Belge: docs/reference/performans-anatomisi.md §12.4 · Bulgu 6.2-A
Ön koşul: migration 0172 (`playlists.last_viewed_at`) + 0173.

`playlist_reco_pkg` tablosunu doldurur. `/playlists/[id]` öneri bölümünü besler.

TAZELİK: B · Günlük.

⚠ AŞAMA 3'ÜN EN BÜYÜK KAZANCI: `get_playlist_recommendations` kimlikli ölçümde
5979 ms · tekrar 6163 ms (soğuk başlangıç DEĞİL, kalıcı maliyet) → 0,081 ms.

⚠ ADAY LİSTESİ DİĞER RUNNER'LARDAN FARKLI: `(user_id, playlist_id)` ÇİFTİ
döndürür, kullanıcı listesi değil. Çünkü anahtar `user × playlist` ve süzgeç
playlist tarafında (`last_viewed_at`).

⚠ SON 30 GÜN SÜZGECİ (Efendim kararı 2026-07-31) — ölçümle gerekçesi:
    Gerçek kullanıcıların playlist sayısı: 113  (dağılım: 112 · 1 · 0)
    Hepsi paketlenirse : 113 × ~6 sn ≈ 11 dakika
    Son 30 gün süzgeci : bugün 1 aday  ≈ 6 saniye
Dağılım dengesiz — TEK kullanıcı yükün %99'unu üretiyor. Süzgeç olmadan bu
paket ölçekte kırılır.

⚠ Hiç açılmamış playlist'e paket ÜRETİLMEZ. Kullanıcı girince `touch_playlist_viewed`
damgayı yazar, bir sonraki gece paketi üretilir; o ana kadar "hazırlanıyor"
görünür (§12.4-A). İlk ziyarette 6 sn ödemekten iyidir.

⚠ `is_test`: aday listesi (`playlist_reco_candidates`) test profillerini DB
tarafında dışlıyor (migration 0173).
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.playlist_reco_pkg_runner")

#: Paket kaç saatten sonra bayat sayılır. Diğer paket runner'larıyla aynı
#: gerekçe: cron gecikirse bir gün atlanmasın diye 24 değil 20.
STALE_AFTER_HOURS = 20

#: ⚠ Güvenlik valfi: tek turda en fazla kaç paket üretilir. Her paket ~6 sn,
#: yani 40 paket ≈ 4 dakika. `last_viewed_at` süzgeci bugün 1 aday veriyor ama
#: kullanıcı sayısı artınca bu tavan cron'un saatlerce koşmasını engeller.
#: Atlanan adaylar ertesi gece işlenir (sıra `last_viewed_at desc`, yani en
#: son bakılan playlist önce).
MAX_PACKAGES_PER_RUN = 40


def run_playlist_reco_pkg(client: Any, force: bool = False) -> dict[str, Any]:
    """Son 30 günde açılmış playlist'ler için `build_playlist_reco_pkg` çağırır.

    {outcome, packages_written, skipped, empty, errors, capped} döner.
    Bir playlist'in hatası diğerlerini durdurmaz (izole).

    Args:
        force: True ise tazelik kontrolü atlanır (şema değişikliği sonrası).
    """
    # ⚠ Aday listesi DB tarafında (project rules §4.3): Supabase REST ~1000 satırda
    # sessizce kırpar. `playlist_reco_candidates()` hem süzgeci hem test
    # profili dışlamasını DB'de yapar.
    try:
        res = client.rpc("playlist_reco_candidates", {}).execute()
        candidates = [
            (row["user_id"], row["playlist_id"])
            for row in (res.data or [])
            if row.get("user_id") and row.get("playlist_id")
        ]
    except Exception as exc:  # noqa: BLE001
        logger.exception("playlist_reco_pkg: aday sorgusu başarısız")
        return {"outcome": "error", "packages_written": 0, "skipped": 0,
                "empty": 0, "errors": 0, "capped": 0, "error": str(exc)[:300]}

    if not candidates:
        return {"outcome": "empty", "packages_written": 0, "skipped": 0,
                "empty": 0, "errors": 0, "capped": 0}

    capped = max(0, len(candidates) - MAX_PACKAGES_PER_RUN)
    if capped:
        logger.warning(
            "playlist_reco_pkg: %d aday tavanı aştı, bu turda atlandı "
            "(ertesi gece işlenir)", capped
        )
        candidates = candidates[:MAX_PACKAGES_PER_RUN]

    written = 0
    skipped = 0
    empty = 0
    errors = 0

    for user_id, playlist_id in candidates:
        try:
            if not force and not _needs_refresh(client, user_id, playlist_id):
                skipped += 1
                continue

            res = client.rpc(
                "build_playlist_reco_pkg",
                {"p_user_id": user_id, "p_playlist_id": playlist_id},
            ).execute()

            # RPC false dönerse: öneri yok ya da playlist sahipliği tutmadı.
            # Hata DEĞİL — paket yazılmadı, UI "hazırlanıyor" gösterecek.
            if res.data is False:
                empty += 1
            else:
                written += 1
        except Exception as exc:  # noqa: BLE001
            errors += 1
            logger.warning(
                "playlist_reco_pkg başarısız user=%s playlist=%s: %s",
                user_id, playlist_id, str(exc)[:200],
            )

    if written == 0 and errors > 0:
        outcome = "error"
    elif errors > 0:
        outcome = "partial"
    elif written == 0:
        outcome = "empty"  # hepsi taze ya da önerisiz — normal durum
    else:
        outcome = "success"

    return {
        "outcome": outcome,
        "packages_written": written,
        "skipped": skipped,
        "empty": empty,
        "errors": errors,
        "capped": capped,
    }


def _needs_refresh(client: Any, user_id: str, playlist_id: str) -> bool:
    """Bu playlist'in paketi bayat mı (20 saatten eski) ya da hiç yok mu?"""
    from datetime import datetime, timedelta, timezone

    cutoff = (datetime.now(timezone.utc) - timedelta(hours=STALE_AFTER_HOURS)).isoformat()

    try:
        res = (
            client.table("playlist_reco_pkg")
            .select("generated_at")
            .eq("user_id", user_id)
            .eq("playlist_id", playlist_id)
            .gte("generated_at", cutoff)
            .limit(1)
            .execute()
        )
    except Exception:  # noqa: BLE001
        # Kontrol edilemiyorsa ÜRET — bayat veri göstermektense fazladan
        # hesaplamak yeğdir.
        logger.warning(
            "playlist_reco_pkg: tazelik kontrolü başarısız playlist=%s → üretilecek",
            playlist_id,
        )
        return True

    return not (res.data or [])
