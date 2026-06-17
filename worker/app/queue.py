"""pgmq kuyruk helper'ları — Postgres Message Queue üzerinden iş al/sil.

pgmq fonksiyonları RPC ile çağrılır (migration 0002 kuyruğu oluşturur).
Worker bu kuyruğu sürekli poll eder; cron'a gerek yoktur.
"""
from __future__ import annotations

from typing import Any

from app.config import get_settings
from app.db import get_client


def read_message(visibility_timeout: int = 300) -> dict[str, Any] | None:
    """Kuyruktan bir mesaj oku (görünmezlik penceresiyle kilitle).

    Döner: {"msg_id": int, "message": {...}} veya kuyruk boşsa None.
    `vt` (visibility timeout) süresince mesaj başka worker'a görünmez;
    işlem bitince `delete_message` ile kalıcı silinir, hata olursa süre
    dolunca yeniden işlenebilir hale gelir (at-least-once).
    """
    s = get_settings()
    client = get_client()
    res = client.schema("pgmq_public").rpc(
        "read",
        {"queue_name": s.export_queue, "sleep_seconds": visibility_timeout, "n": 1},
    ).execute()
    rows = res.data or []
    if not rows:
        return None
    row = rows[0]
    return {"msg_id": row["msg_id"], "message": row["message"]}


def delete_message(msg_id: int) -> None:
    """Mesajı kuyruktan kalıcı sil (iş başarıyla bitince)."""
    s = get_settings()
    client = get_client()
    client.schema("pgmq_public").rpc(
        "delete", {"queue_name": s.export_queue, "message_id": msg_id}
    ).execute()


def send_message(payload: dict[str, Any]) -> int:
    """Kuyruğa iş bırak (test/yardımcı amaçlı; normalde TS upload route gönderir)."""
    s = get_settings()
    client = get_client()
    res = client.schema("pgmq_public").rpc(
        "send", {"queue_name": s.export_queue, "message": payload}
    ).execute()
    return (res.data or [None])[0]
