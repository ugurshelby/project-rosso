"""Recap üretim akışı (FAZ RECAP-R2).

play_events'i olan her kullanıcı için `build_recap` RPC'sini çağırır (hesaplama +
persona Postgres'te — migration 0053/0054). İki rejim (rosso-recap-module §9):
  - live   = içinde bulunulan ay + içinde bulunulan yıl → her çalışmada güncellenir
  - frozen = geçmiş dönemler → yalnız YOKSA üretilir (idempotent; yeniden hesaplanmaz)

Aylık cron (§9 rollover) + export-sonrası backfill'de kullanılır. taste_runner deseni.

Saf yardımcılar (period türetme) I/O'dan ayrı → pytest edilebilir.
"""
from __future__ import annotations

import calendar
import logging
from datetime import date
from typing import Any

logger = logging.getLogger("rosso.worker.recap_runner")

_TR_MONTHS = [
    "", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
]


class RecapPeriod:
    """Üretilecek tek bir recap dönemi (saf veri; DB'ye çevrilir)."""

    __slots__ = ("period_type", "period_label", "period_start", "period_end", "status")

    def __init__(
        self,
        period_type: str,
        period_label: str,
        period_start: date,
        period_end: date,
        status: str,
    ) -> None:
        self.period_type = period_type
        self.period_label = period_label
        self.period_start = period_start
        self.period_end = period_end
        self.status = status

    def __eq__(self, other: object) -> bool:
        return isinstance(other, RecapPeriod) and (
            self.period_type,
            self.period_label,
            self.period_start,
            self.period_end,
            self.status,
        ) == (
            other.period_type,
            other.period_label,
            other.period_start,
            other.period_end,
            other.status,
        )

    def __repr__(self) -> str:  # pragma: no cover
        return f"RecapPeriod({self.period_type}, {self.period_label!r}, {self.status})"


def month_label(year: int, month: int) -> str:
    """(2026, 5) → 'Mayıs 2026'."""
    return f"{_TR_MONTHS[month]} {year}"


def derive_periods(first_play: date, today: date) -> list[RecapPeriod]:
    """Kullanıcının ilk dinleme tarihinden bugüne kadarki tüm recap dönemleri.

    İçinde bulunulan ay/yıl → status='live'; geçmiş → status='frozen'.
    Aylık: her (yıl, ay); Yıllık: her yıl. Kronolojik sırada döner.
    """
    periods: list[RecapPeriod] = []
    cur_year, cur_month = today.year, today.month

    # ── Aylık dönemler ──
    y, m = first_play.year, first_play.month
    while (y, m) <= (cur_year, cur_month):
        last_day = calendar.monthrange(y, m)[1]
        is_current = (y == cur_year and m == cur_month)
        periods.append(RecapPeriod(
            period_type="month",
            period_label=month_label(y, m),
            period_start=date(y, m, 1),
            period_end=date(y, m, last_day),
            status="live" if is_current else "frozen",
        ))
        if m == 12:
            y, m = y + 1, 1
        else:
            m += 1

    # ── Yıllık dönemler ──
    for yr in range(first_play.year, cur_year + 1):
        is_current = (yr == cur_year)
        periods.append(RecapPeriod(
            period_type="year",
            period_label=str(yr),
            period_start=date(yr, 1, 1),
            period_end=date(yr, 12, 31),
            status="live" if is_current else "frozen",
        ))

    return periods


def select_periods_to_build(
    all_periods: list[RecapPeriod],
    existing_frozen_labels: set[tuple[str, str]],
) -> list[RecapPeriod]:
    """Üretilecek dönemleri seç: live her zaman; frozen yalnız yoksa (idempotent).

    existing_frozen_labels: mevcut frozen recap'lerin {(period_type, period_label)} kümesi.
    """
    out: list[RecapPeriod] = []
    for p in all_periods:
        if p.status == "live":
            out.append(p)
        elif (p.period_type, p.period_label) not in existing_frozen_labels:
            out.append(p)
    return out


def _get_user_first_play(client: Any, user_id: str) -> date | None:
    """Kullanıcının en eski play_events tarihini döndür (yoksa None)."""
    res = (
        client.table("play_events")
        .select("played_at")
        .eq("user_id", user_id)
        .order("played_at", desc=False)
        .limit(1)
        .execute()
    )
    rows = res.data or []
    if not rows:
        return None
    return date.fromisoformat(rows[0]["played_at"][:10])


def _get_existing_frozen(client: Any, user_id: str) -> set[tuple[str, str]]:
    """Kullanıcının mevcut frozen recap'lerinin (period_type, period_label) kümesi."""
    res = (
        client.table("recaps")
        .select("period_type,period_label")
        .eq("user_id", user_id)
        .eq("status", "frozen")
        .execute()
    )
    return {(r["period_type"], r["period_label"]) for r in (res.data or [])}


def run_recap_refresh(client: Any, *, today: date | None = None) -> dict[str, Any]:
    """play_events'i olan tüm kullanıcılar için recap'leri üret/güncelle.

    {outcome, users_processed, recaps_built, errors} döner. Bir kullanıcının hatası
    diğerlerini durdurmaz (izole). today parametresi test için enjekte edilebilir.
    """
    today = today or date.today()

    # Tekil kullanıcılar DB tarafında (RPC): eski `.select("user_id").limit(100000)`
    # yolu Supabase REST'in ~1000 satır kırpması yüzünden 253k satırlık tabloda
    # yalnız EN ESKİ kullanıcıları görüyordu — Ferzan sessizce atlanıyordu
    # (2026-07-17 canlı bulgu: 27 recap üretildi, Ferzan'a 0). RPC başarısızsa
    # eski tarama yoluna düşer (cron tamamen durmasın).
    try:
        res = client.rpc("recap_user_ids", {}).execute()
        user_ids = sorted({u for u in (res.data or []) if u})
    except Exception:  # noqa: BLE001
        logger.warning("recap_user_ids RPC başarısız — eski tarama yoluna düşüldü")
        res = client.table("play_events").select("user_id").limit(100000).execute()
        rows = res.data or []
        user_ids = sorted({r["user_id"] for r in rows if r.get("user_id")})

    if not user_ids:
        return {"outcome": "empty", "users_processed": 0, "recaps_built": 0, "errors": 0}

    processed = 0
    built = 0
    errors = 0

    for uid in user_ids:
        try:
            first_play = _get_user_first_play(client, uid)
            if first_play is None:
                continue
            all_periods = derive_periods(first_play, today)
            existing = _get_existing_frozen(client, uid)
            to_build = select_periods_to_build(all_periods, existing)

            for p in to_build:
                client.rpc("build_recap", {
                    "p_user_id": uid,
                    "p_period_type": p.period_type,
                    "p_period_start": p.period_start.isoformat(),
                    "p_period_end": p.period_end.isoformat(),
                    "p_period_label": p.period_label,
                    "p_status": p.status,
                }).execute()
                built += 1
            processed += 1
        except Exception as exc:  # noqa: BLE001
            errors += 1
            logger.warning("recap refresh başarısız user=%s: %s", uid, str(exc)[:200])

    if processed == 0 and errors > 0:
        outcome = "error"
    elif errors > 0:
        outcome = "partial"
    else:
        outcome = "success"

    return {
        "outcome": outcome,
        "users_processed": processed,
        "recaps_built": built,
        "errors": errors,
    }
