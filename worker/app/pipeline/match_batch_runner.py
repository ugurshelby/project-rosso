"""Günlük eşleşme partisi üretimi (2026-07-15 bulgusu — build_match_batch
hiçbir cron'a bağlı değildi, son parti elle üretilmişti).

Sosyal profili olan her kullanıcı için `build_match_batch` RPC'sini çağırır
(üç-kulvar skorlama + sert filtreler, migration 0079-0083). Desen taste_runner
ile birebir aynı: bir kullanıcının hatası diğerlerini durdurmaz.

Tasarım: docs/plans/active/eslesme-motoru-uc-kulvar-plani.md.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.match_batch_runner")


def run_match_batch(client: Any) -> dict[str, Any]:
    """Sosyal profili olan tüm kullanıcılar için build_match_batch çağırır.

    {outcome, users_processed, errors} döner. Bir kullanıcının hatası diğerlerini
    durdurmaz (izole); hepsi patlarsa outcome='error', kısmi ise 'partial'.
    """
    # Aday havuzu build_match_batch içinde zaten social_profiles'a bakıyor
    # (gender NULL ise 0 döner) — kullanıcı listesini de aynı tablodan çekmek
    # anlamsız RPC çağrısını (taste verisi olmayan kullanıcı için) önler.
    # ⚠ Supabase REST ~1000 satırda kırpar (2026-07-17 recap/taste bug'ı) —
    # social_profiles kullanıcı başına 1 satır olduğu için ~1000 KULLANICIYA
    # kadar güvenli; o eşiğe yaklaşınca RPC'ye geç (bkz. recap_user_ids).
    res = (
        client.table("social_profiles")
        .select("user_id")
        .limit(100000)
        .execute()
    )
    rows = res.data or []
    user_ids = sorted({r["user_id"] for r in rows if r.get("user_id")})

    # 2026-07-20: Erken uyarı. Bu sorgu ~1000 satırda SESSİZCE kırpılır — hata
    # yok, log yok, yalnız eksik kullanıcı (2026-07-17'de recap+taste tam bunu
    # yaşadı, Ferzan iki cron'dan da düştü). Ölçüm: bugün 32 kullanıcı, tavana
    # 968 var. Tavana yaklaşınca burada GÖRÜNÜR uyarı çıkar ki sessiz kayıp
    # yaşanmadan RPC'ye (bkz. recap_user_ids, migration 0102) geçilebilsin.
    if len(rows) >= 900:
        logger.error(
            "match_batch: social_profiles %d satır — PostgREST ~1000 tavanına "
            "yaklaşıldı, kullanıcılar SESSİZCE düşmek üzere. DB-taraflı DISTINCT "
            "RPC'ye geçilmeli (project rules §1.65).",
            len(rows),
        )

    if not user_ids:
        return {"outcome": "empty", "users_processed": 0, "errors": 0}

    processed = 0
    errors = 0
    for uid in user_ids:
        try:
            client.rpc("build_match_batch", {"p_user_id": uid}).execute()
            processed += 1
        except Exception as exc:  # noqa: BLE001
            errors += 1
            logger.warning("match batch başarısız user=%s: %s", uid, str(exc)[:200])

    if processed == 0 and errors > 0:
        outcome = "error"
    elif errors > 0:
        outcome = "partial"
    else:
        outcome = "success"

    return {"outcome": outcome, "users_processed": processed, "errors": errors}
