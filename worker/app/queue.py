"""pgmq kuyruk helper'ları — public RPC wrapper'ları üzerinden iş al/sil.

pgmq fonksiyonları `pgmq` şemasındadır ama PostgREST yalnızca `public`'i
expose eder. Migration 0002a, service_role'a açık `public.export_queue_*`
SECURITY DEFINER wrapper'larını sağlar; worker bunları çağırır.

Worker bu kuyruğu sürekli poll eder; cron'a gerek yoktur (at-least-once).
"""
from __future__ import annotations

from typing import Any

from app.db import get_client


def read_message(visibility_timeout: int = 300) -> dict[str, Any] | None:
    """Kuyruktan bir mesaj oku (görünmezlik penceresiyle kilitle).

    Döner: {"msg_id": int, "message": {...}} veya kuyruk boşsa None.
    `vt` süresince mesaj başka worker'a görünmez; iş bitince `delete_message`
    ile kalıcı silinir, hata olursa süre dolunca yeniden işlenebilir (at-least-once).
    """
    client = get_client()
    res = client.rpc("export_queue_read", {"vt": visibility_timeout}).execute()
    rows = res.data or []
    if not rows:
        return None
    row = rows[0]
    return {"msg_id": row["msg_id"], "message": row["message"]}


def delete_message(msg_id: int) -> None:
    """Mesajı kuyruktan kalıcı sil (iş başarıyla bitince)."""
    client = get_client()
    client.rpc("export_queue_delete", {"message_id": msg_id}).execute()


def send_message(payload: dict[str, Any]) -> int:
    """Kuyruğa iş bırak (test/yardımcı; normalde TS upload route gönderir)."""
    client = get_client()
    res = client.rpc("export_queue_send", {"payload": payload}).execute()
    return res.data


# ─── Metadata enrichment kuyruk helper'ları ──────────────────────────────────


def read_metadata_message(visibility_timeout: int = 120) -> dict[str, Any] | None:
    """Metadata enrichment kuyruğundan mesaj oku."""
    client = get_client()
    res = client.rpc("metadata_queue_read", {"vt": visibility_timeout}).execute()
    rows = res.data or []
    if not rows:
        return None
    row = rows[0]
    return {"msg_id": row["msg_id"], "message": row["message"]}


def delete_metadata_message(msg_id: int) -> None:
    """Metadata enrichment mesajını kuyruktan sil."""
    client = get_client()
    client.rpc("metadata_queue_delete", {"message_id": msg_id}).execute()


def send_metadata_message(payload: dict[str, Any], delay_seconds: int = 0) -> None:
    """Metadata enrichment kuyruğuna iş bırak.

    delay_seconds > 0 ise mesaj o kadar saniye sonra işlenebilir hale gelir
    (pgmq gecikmeli gönderim). Spotify kota tükenince backfill'i ertelemek için kullanılır.
    """
    client = get_client()
    client.rpc("metadata_queue_send", {"payload": payload, "delay_seconds": delay_seconds}).execute()
