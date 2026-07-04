"""Worker→worker HTTP çağrıları için paylaşılan gizli anahtar header'ı.

Cron servisleri (nightly_sync, ytmusic_history) health/router servisinin
/yt/* endpoint'lerine HTTP atar; bu endpoint'ler artık X-Worker-Secret ile
korunuyor (routers/ytmusic_router.py:require_worker_secret). Bu helper aynı
secret'ı header olarak üretir. Secret tanımlı değilse (yerel dev) boş dict
döner ve endpoint tarafındaki kontrol de atlanır.
"""
from __future__ import annotations

import os


def worker_secret_headers() -> dict[str, str]:
    """WORKER_SHARED_SECRET tanımlıysa X-Worker-Secret header'ı döner, yoksa {}."""
    secret = os.environ.get("WORKER_SHARED_SECRET", "")
    return {"X-Worker-Secret": secret} if secret else {}
