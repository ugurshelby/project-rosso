"""Genre lookup-failed backfill — artist profilinden GÜVENLİ geriye dönük doldurma.

Ana enrichment (genre_runner.run_one_genre_batch) her track'i anlık işler;
bir track işlendiği anda sanatçının profili henüz olgunlaşmamış olabilir.
Katalog ilerledikçe (artistler tracklerden önde gider) aynı sanatçının
profili sonradan zenginleşebilir — ama zaten lookup_failed yazılmış track'e
bu yeni bilgi hiç yansımaz. Bu modül, SADECE mevcut artist profil cache'ini
okuyarak (yeniden inşa etmeden) bu track'leri güvenli şekilde doldurur.

Güvenlik kuralı (Efendim onayı, 2026-07-02): backfill iki şart birden
sağlanırsa çalışır:
  1. Artist profilinde TEK baskın tür var (birden fazla tür = isim
     çakışması riski, örn. "Azer Bülbül" profilinde hem arabesk hem
     black metal — dokunulmaz).
  2. O türün kaynak listesinde db_tracks var — yani sanatçının DB'deki
     başka bir track'i zaten bu türle etiketlenmiş (track-seviyesinde
     doğrulanmış demektir, kör bir artist-tag'e güvenilmiyor).

Bilerek DEVREDE DEĞİL: bu modül bir Railway cron'una bağlanmadı, sadece
kod olarak hazır. Devreye alma ayrı bir karar (ana enrichment bitince).
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.genre_backfill")


def resolve_backfill_genre(artist_profile: dict) -> str | None:
    """Artist profili iki güvenlik şartını sağlıyorsa tek türü döner, yoksa None."""
    slots = artist_profile.get("slots") or []
    if len(slots) != 1:
        return None

    genre = slots[0]
    sources = artist_profile.get("sources") or {}
    if "db_tracks" in (sources.get(genre) or []):
        return genre
    return None
