"""Recap payload üretimi — v2 (FAZ R3, 2026-07-20).

Efendim'in kararları (docs/plans/01-recap-mimarisi-sifirdan.md §4):
  · Donmuş payload — kullanıcı sayfayı açtığında hesap YAPILMAZ, DB'den okunur
  · Tetik: cron (bu dosya)
  · ⚠ İKİ ZORUNLU KORUMA (eski model tam bu iki sınıftan veri kaybetti):

    (a) **Kısmi güncelleme.** `upsert_recap_partial` payload'ı `jsonb ||` ile
        birleştirir, BAŞTAN KURMAZ. Eski `build_recap` payload'ı sıfırdan
        kuruyordu → yalnız onu çalıştırmak `year_extras`'ı sessizce siliyordu
        (canlı olay, 2026-07-20). Yeni imzada silmek için açıkça null yazmak
        gerekir; kaza ile silinemez.

    (b) **Satır sayısı nöbetçisi.** Tur sonunda `audit_recap_coverage` çağrılır;
        beklenen dönem sayısı ile yazılan tutmuyorsa outcome `partial` olur ve
        eksik etiketler loglanır. Eski sistemde fonksiyon yanlış rolle
        çağrılınca guard CTE'si hata vermeden 0 satır dönüyordu — cron
        "success" yazıyordu ama hiçbir şey yazılmamıştı. Bu nöbetçi o
        sessizliği kırar (project rules §1.5: "success ≠ doğru sonuç").

FAZ R0 kapsamı: yalnız **Kart 1 (Kapak)** payload'ı üretilir. Kalan kartlar
FAZ R1'de aynı `upsert_recap_partial` ile ALAN ALAN eklenecek — kısmi
güncelleme sayesinde yeni kart eklemek eskisini bozmaz.
"""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.recap_runner")


def build_cover_payload(period_type: str, period_label: str) -> dict[str, Any]:
    """Kart 1 (Kapak) payload'ı.

    Kapak kartı ham veri istemez — yıl/etiket zaten period bilgisinde. Sanat
    görseli seçimi UI tarafında deterministik hash ile yapılır
    (`lib/recap/cover-art.ts`), payload'a yazılmaz: görsel havuzu değişirse
    donmuş payload eski dosyaya işaret etmesin.
    """
    return {
        "cover": {
            "issue_label": "ANNUAL ARCHIVE" if period_type == "year" else "MONTHLY ISSUE",
            "period_label": period_label,
        }
    }


def refresh_user_recaps(client: Any, user_id: str) -> dict[str, Any]:
    """Bir kullanıcının tüm dönemleri için recap payload'ını tazeler.

    Dönem listesi DB tarafında üretilir (`recap_periods_with_data`) — REST'in
    ~1000 satır kırpması buraya bulaşamaz (project rules §1.65).
    """
    res = client.rpc("recap_periods_with_data", {"p_user_id": user_id}).execute()
    periods = res.data or []
    if not periods:
        return {"periods": 0, "written": 0, "errors": 0}

    written = 0
    errors = 0
    for p in periods:
        try:
            payload = build_cover_payload(p["period_type"], p["period_label"])
            client.rpc(
                "upsert_recap_partial",
                {
                    "p_user_id": user_id,
                    "p_period_type": p["period_type"],
                    "p_period_label": p["period_label"],
                    "p_period_start": p["period_start"],
                    "p_period_end": p["period_end"],
                    "p_payload": payload,
                },
            ).execute()
            written += 1
        except Exception as exc:  # noqa: BLE001
            errors += 1
            logger.warning(
                "recap yazımı başarısız user=%s period=%s: %s",
                user_id, p.get("period_label"), str(exc)[:200],
            )

    return {"periods": len(periods), "written": written, "errors": errors}


def run_recap_refresh(client: Any) -> dict[str, Any]:
    """play_events'i olan her kullanıcı için recap payload'larını tazeler.

    Bir kullanıcının hatası diğerlerini durdurmaz (izole). Tur sonunda
    nöbetçi (koruma b) her kullanıcı için kapsamı doğrular.
    """
    # Tekil kullanıcı listesi DB tarafında (project rules §1.65 — `.limit()` + set()
    # yolu 253k satırlık play_events'te yalnız EN ESKİ kullanıcıları görüyordu,
    # Ferzan iki cron'dan da sessizce düşmüştü).
    try:
        res = client.rpc("recap_user_ids", {}).execute()
        user_ids = sorted({u for u in (res.data or []) if u})
    except Exception as exc:  # noqa: BLE001
        # Sessizce eski yola düşmek yerine GÖRÜNÜR hata: bu RPC'nin kaybı
        # tam da yukarıdaki kırpma bug'ını geri getirir.
        logger.exception("recap_user_ids RPC başarısız — tur iptal")
        return {"outcome": "error", "users_processed": 0, "errors": 1,
                "error": str(exc)[:300]}

    if not user_ids:
        return {"outcome": "empty", "users_processed": 0, "errors": 0}

    processed = 0
    errors = 0
    written_total = 0
    incomplete: list[str] = []

    for uid in user_ids:
        try:
            stats = refresh_user_recaps(client, uid)
            written_total += stats["written"]
            errors += stats["errors"]
            processed += 1
        except Exception as exc:  # noqa: BLE001
            errors += 1
            logger.warning("recap refresh başarısız user=%s: %s", uid, str(exc)[:200])
            continue

        # ⚠ KORUMA (b): nöbetçi. "Yazdım" demek yetmez — gerçekten yazıldı mı?
        try:
            audit = client.rpc("audit_recap_coverage", {"p_user_id": uid}).execute()
            row = (audit.data or [{}])[0]
            missing = row.get("missing_labels") or []
            if missing:
                incomplete.append(uid)
                logger.error(
                    "recap kapsamı EKSİK user=%s beklenen=%s yazılan=%s eksik=%s",
                    uid, row.get("expected_periods"), row.get("stored_periods"),
                    missing[:5],
                )
        except Exception:  # noqa: BLE001
            logger.warning("audit_recap_coverage başarısız user=%s", uid)

    if processed == 0 and errors > 0:
        outcome = "error"
    elif errors > 0 or incomplete:
        outcome = "partial"
    else:
        outcome = "success"

    return {
        "outcome": outcome,
        "users_processed": processed,
        "recaps_written": written_total,
        "errors": errors,
        "incomplete_users": len(incomplete),
    }
