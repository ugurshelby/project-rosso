"""Enrichment checkpoint helper — enrichment_checkpoints tablosu oku/yaz.

Tek sorumluluk: ISRC/genre backfill'in nereye kadar ilerlediğini kullanıcı
bazında saklamak ve okumak. Cursor anahtarı (last_processed_at, last_processed_id)
= (tracks.created_at, tracks.id). UUID sıralaması anlamsız olduğu için created_at
ile stabil ilerleme sağlanır (spec §3).

Worker restart olsa bile bu cursor'dan devam edilir — hep baştan çekilmez.

Tablo yalnızca worker (service_role) tarafından erişilir; RLS açık, policy yok.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger("rosso.worker.checkpoint")

_TABLE = "enrichment_checkpoints"
_VALID_TYPES = frozenset({"isrc", "genre"})


@dataclass(frozen=True)
class Checkpoint:
    """Bir kullanıcının bir enrichment akışı için ilerleme durumu.

    cursor_at / cursor_id None ise henüz hiç işlenmemiş demektir (baştan başla).
    """
    user_id: str
    checkpoint_type: str
    cursor_at: str | None = None        # tracks.created_at ISO string
    cursor_id: str | None = None        # tracks.id UUID
    processed_count: int = 0
    total_count: int = 0

    @property
    def is_fresh(self) -> bool:
        """Hiç ilerleme kaydedilmemiş mi (cursor boş)?"""
        return self.cursor_at is None


def read_checkpoint(client: Any, user_id: str, checkpoint_type: str) -> Checkpoint:
    """Kullanıcının checkpoint'ini oku. Kayıt yoksa taze (cursor=None) döner.

    DB hatasında da taze checkpoint döner — backfill baştan başlar, asla çökmez.
    """
    if checkpoint_type not in _VALID_TYPES:
        raise ValueError(f"Geçersiz checkpoint_type: {checkpoint_type!r}")

    try:
        res = (
            client.table(_TABLE)
            .select("last_processed_at, last_processed_id, processed_count, total_count")
            .eq("user_id", user_id)
            .eq("checkpoint_type", checkpoint_type)
            .limit(1)
            .execute()
        )
        rows = res.data or []
    except Exception:  # noqa: BLE001
        logger.warning(
            "checkpoint okunamadı (user=%s type=%s) — baştan başlanıyor",
            user_id, checkpoint_type,
        )
        return Checkpoint(user_id=user_id, checkpoint_type=checkpoint_type)

    if not rows:
        return Checkpoint(user_id=user_id, checkpoint_type=checkpoint_type)

    row = rows[0]
    return Checkpoint(
        user_id=user_id,
        checkpoint_type=checkpoint_type,
        cursor_at=row.get("last_processed_at"),
        cursor_id=row.get("last_processed_id"),
        processed_count=row.get("processed_count") or 0,
        total_count=row.get("total_count") or 0,
    )


def write_checkpoint(
    client: Any,
    user_id: str,
    checkpoint_type: str,
    *,
    cursor_at: str | None,
    cursor_id: str | None,
    processed_count: int,
    total_count: int,
) -> bool:
    """Checkpoint'i upsert et (PK: user_id + checkpoint_type).

    Dönüş: yazma başarılıysa True. DB hatasında False (worker akışı durmaz).
    """
    if checkpoint_type not in _VALID_TYPES:
        raise ValueError(f"Geçersiz checkpoint_type: {checkpoint_type!r}")

    payload = {
        "user_id": user_id,
        "checkpoint_type": checkpoint_type,
        "last_processed_at": cursor_at,
        "last_processed_id": cursor_id,
        "processed_count": processed_count,
        "total_count": total_count,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        client.table(_TABLE).upsert(
            payload, on_conflict="user_id,checkpoint_type"
        ).execute()
        return True
    except Exception:  # noqa: BLE001
        logger.warning(
            "checkpoint yazılamadı (user=%s type=%s) — bir sonraki turda tekrar denenir",
            user_id, checkpoint_type,
        )
        return False


def reset_checkpoint(client: Any, user_id: str, checkpoint_type: str) -> bool:
    """Checkpoint'i sıfırla (cursor=None). Tüm track'leri yeniden taramak için.

    Dönüş: başarılıysa True. DB hatasında False.
    """
    if checkpoint_type not in _VALID_TYPES:
        raise ValueError(f"Geçersiz checkpoint_type: {checkpoint_type!r}")

    try:
        client.table(_TABLE).delete().eq("user_id", user_id).eq(
            "checkpoint_type", checkpoint_type
        ).execute()
        return True
    except Exception:  # noqa: BLE001
        logger.warning("checkpoint sıfırlanamadı (user=%s type=%s)", user_id, checkpoint_type)
        return False
