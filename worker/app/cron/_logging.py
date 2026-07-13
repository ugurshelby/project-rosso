"""Cron entry'leri için ortak JSON logging kurulumu (Railway stdout)."""
from __future__ import annotations

import json
import logging
import sys


_STANDARD_KEYS = frozenset(logging.LogRecord("", 0, "", 0, "", (), None).__dict__.keys())


class _JSONFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
        }
        # logger.error(..., extra={...}) ile eklenen alanları da yaz — daha önce
        # bunlar sessizce yutuluyordu (bkz. ytmusic_official._log_failure).
        for key, value in record.__dict__.items():
            if key not in _STANDARD_KEYS and key not in payload:
                payload[key] = value
        if record.exc_info:
            import traceback as tb
            payload["exc"] = tb.format_exception(*record.exc_info)[-1].strip()
        return json.dumps(payload, ensure_ascii=False, default=str)


def setup_logging() -> None:
    h = logging.StreamHandler(sys.stdout)
    h.setFormatter(_JSONFormatter())
    root = logging.getLogger()
    root.setLevel(logging.INFO)
    root.handlers.clear()
    root.addHandler(h)
    for noisy in ("httpx", "httpcore", "uvicorn.access"):
        logging.getLogger(noisy).setLevel(logging.WARNING)
