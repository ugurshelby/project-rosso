# Worker Yeniden Kurgu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rosso worker'ını cron-tabanlı, durumsuz, DB-state'li bir sisteme dönüştürmek; pgmq + bellek bayraklarını + ISRC backfill'i kaldırıp Spotify artist-genre + DB cooldown ile değiştirmek.

**Architecture:** İki Railway cron entry (`app.cron.export`, `app.cron.enrichment`) iş yapıp çıkar; tüm durum DB'de (`api_cooldowns`, `pipeline_runs`, `export_jobs.status`). Kota dolunca worker uyumaz, DB'ye cap'li `blocked_until` damgası vurup çıkar. Genre artık ISRC değil Spotify `/artists/{id}` ile.

**Tech Stack:** Python 3.13, httpx, supabase-py (service_role), pytest. Supabase Postgres (yeni hesap `jcnkhyqxvufctjzvxrcp`), Railway cron.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-06-29-worker-yeniden-kurgu-design.md`
- Bellekte kritik state TUTULMAZ — her şey DB'de.
- Limit dolunca SLEEP YOK; DB'ye `blocked_until = now() + min(Retry-After, 6 saat)` yazıp çık.
- pgmq KALDIRILIR; `export_jobs.status='queued'` kuyruk işlevi görür.
- Genre kaynağı: yalnızca Spotify `/artists/{id}`. ISRC backfill / Apple / Deezer / MusicBrainz / Last.fm KALDIRILIR.
- Worker RPC'leri: `SECURITY DEFINER` + `REVOKE EXECUTE FROM PUBLIC, anon`.
- Cooldown/runs tabloları: RLS ON, yalnızca `service_role`.
- ZIP silme yalnızca Storage API (`supabase.storage.remove`) ile; DB trigger yok.
- `strip_sensitive()` ip_addr filtresi ve hard-discard (Identifiers/UserAttributes/DeviceIdentifier) KORUNUR (KVKK).
- Migration dosyaları yalnızca `supabase/migrations/`; mevcut 0001–0009 korunur, yenileri 0010+ olarak eklenir (drift'i önlemek için var olan dosyaları yeniden yazmak yerine ekle).
- Python testleri `worker/` dizininden çalışır: `cd worker && python -m pytest`.
- Commit mesajları Türkçe, küçük ve net. Co-Authored-By trailer eklenir.

---

## Dosya Yapısı (oluşturulacak / değişecek)

**Yeni migration'lar (`supabase/migrations/`):**
- `0010_api_cooldowns.sql` — cooldown tablosu + RLS + RPC (`cooldown_get`, `cooldown_set`)
- `0011_pipeline_runs.sql` — pipeline_runs tablosu + RLS
- `0012_tracks_artist_ids.sql` — `tracks.spotify_artist_ids TEXT[]` + `export_jobs.genre_pending BOOLEAN`
- `0013_drop_legacy_queues.sql` — pgmq kuyrukları + queue RPC'leri drop (opsiyonel, en sonda)

**Yeni worker dosyaları (`worker/app/`):**
- `services/cooldown.py` — `is_blocked()`, `set_cooldown()`, `clear_cooldown()`
- `services/run_log.py` — `record_run()` (pipeline_runs'a tek satır yazar)
- `services/spotify_artist.py` — `get_artist_genres()`, `get_track_artist_ids()`
- `pipeline/__init__.py`
- `pipeline/export_runner.py` — `run_one_export()` (ZIP → tracks → play_events)
- `pipeline/genre_runner.py` — `run_one_genre_batch()` (cooldown-aware)
- `cron/__init__.py`
- `cron/export.py` — `main()` entry
- `cron/enrichment.py` — `main()` entry

**Değişecek worker dosyaları:**
- `app/parser/spotify_export.py` — `normalize_event()` yeni şema (raw_* ayrı, music/podcast ayrımı)
- `app/config.py` — gereksiz Apple/Deezer ayarları sadeleşir, cron için yeni env'ler
- `worker/Dockerfile` — health servisi için CMD (cron Railway tarafında ayrı tanımlanır)
- `worker/main.py` → `worker/app/health.py`'ye küçülür (sadece /health, loop yok)

**Silinecek worker dosyaları:**
- `app/services/isrc_backfill.py`, `app/services/checkpoint.py`, `app/services/spotify_batch.py`
- `app/jobs/metadata_enrichment.py`, `app/jobs/process_export.py`
- `app/queue.py`
- İlgili testler güncellenir/silinir.

---

## Task 1: Migration — api_cooldowns tablosu + RPC

**Files:**
- Create: `supabase/migrations/0010_api_cooldowns.sql`

**Interfaces:**
- Produces: `public.cooldown_get(p_provider text) RETURNS TABLE(blocked_until timestamptz, reason text, hit_count int)`; `public.cooldown_set(p_provider text, p_blocked_until timestamptz, p_reason text)` — worker `services/cooldown.py` bunları çağırır.

- [ ] **Step 1: Migration dosyasını yaz**

```sql
-- ============================================================
-- 0010_api_cooldowns.sql
-- DB-tabanlı API kota/cooldown — bellek bayrağı yerine kalıcı durum.
-- Worker 429 yiyince blocked_until damgası vurur, sleep ETMEZ.
-- ============================================================

CREATE TABLE IF NOT EXISTS api_cooldowns (
  provider      TEXT PRIMARY KEY,
  blocked_until TIMESTAMPTZ,
  reason        TEXT,
  hit_count     INTEGER NOT NULL DEFAULT 0,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE api_cooldowns ENABLE ROW LEVEL SECURITY;
-- Politika yok → yalnızca service_role (RLS bypass) erişir.

-- cooldown_get: provider'ın güncel cooldown durumunu döndür
CREATE OR REPLACE FUNCTION public.cooldown_get(p_provider TEXT)
RETURNS TABLE (blocked_until TIMESTAMPTZ, reason TEXT, hit_count INTEGER)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.blocked_until, c.reason, c.hit_count
  FROM api_cooldowns c
  WHERE c.provider = p_provider;
$$;

-- cooldown_set: 429 sonrası damga vur (hit_count artırılır)
CREATE OR REPLACE FUNCTION public.cooldown_set(
  p_provider      TEXT,
  p_blocked_until TIMESTAMPTZ,
  p_reason        TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO api_cooldowns (provider, blocked_until, reason, hit_count, updated_at)
  VALUES (p_provider, p_blocked_until, p_reason, 1, NOW())
  ON CONFLICT (provider) DO UPDATE
    SET blocked_until = EXCLUDED.blocked_until,
        reason        = EXCLUDED.reason,
        hit_count     = api_cooldowns.hit_count + 1,
        updated_at    = NOW();
END;
$$;

GRANT EXECUTE ON FUNCTION public.cooldown_get(TEXT)  TO service_role;
GRANT EXECUTE ON FUNCTION public.cooldown_set(TEXT, TIMESTAMPTZ, TEXT) TO service_role;
REVOKE EXECUTE ON FUNCTION public.cooldown_get(TEXT)  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cooldown_set(TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon, authenticated;
```

- [ ] **Step 2: Migration'ı canlı DB'ye uygula**

Supabase MCP `apply_migration` ile (name: `0010_api_cooldowns`, query: dosya içeriği).
Beklenen: başarılı, hata yok.

- [ ] **Step 3: RPC varlığını doğrula**

MCP `execute_sql`: `SELECT public.cooldown_get('spotify');`
Beklenen: 0 satır (henüz kayıt yok), hata yok.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0010_api_cooldowns.sql
git commit -m "feat(db): api_cooldowns tablosu + cooldown_get/set RPC"
```

---

## Task 2: Migration — pipeline_runs tablosu

**Files:**
- Create: `supabase/migrations/0011_pipeline_runs.sql`

**Interfaces:**
- Produces: `public.record_run(p_run_type text, p_job_id uuid, p_outcome text, p_stats jsonb, p_error text) RETURNS uuid` — worker `services/run_log.py` çağırır.

- [ ] **Step 1: Migration dosyasını yaz**

```sql
-- ============================================================
-- 0011_pipeline_runs.sql
-- Her cron çalıştırması = 1 satır. Detaylı tespit DB'de, Railway stdout kısa.
-- ============================================================

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_type    TEXT NOT NULL CHECK (run_type IN ('export', 'enrichment')),
  job_id      UUID REFERENCES export_jobs(id) ON DELETE SET NULL,
  outcome     TEXT NOT NULL CHECK (outcome IN ('success', 'blocked', 'empty', 'error')),
  stats       JSONB,
  error       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_runs_type_time
  ON pipeline_runs (run_type, created_at DESC);

ALTER TABLE pipeline_runs ENABLE ROW LEVEL SECURITY;
-- Politika yok → yalnızca service_role.

CREATE OR REPLACE FUNCTION public.record_run(
  p_run_type TEXT,
  p_job_id   UUID,
  p_outcome  TEXT,
  p_stats    JSONB,
  p_error    TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO pipeline_runs (run_type, job_id, outcome, stats, error)
  VALUES (p_run_type, p_job_id, p_outcome, p_stats, p_error)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_run(TEXT, UUID, TEXT, JSONB, TEXT) TO service_role;
REVOKE EXECUTE ON FUNCTION public.record_run(TEXT, UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
```

- [ ] **Step 2: Uygula** (MCP `apply_migration`, name: `0011_pipeline_runs`)
- [ ] **Step 3: Doğrula** — `SELECT public.record_run('export', NULL, 'empty', '{}'::jsonb, NULL);` bir UUID döndürmeli; sonra `SELECT count(*) FROM pipeline_runs;` = 1.
- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0011_pipeline_runs.sql
git commit -m "feat(db): pipeline_runs tablosu + record_run RPC"
```

---

## Task 3: Migration — tracks.spotify_artist_ids + export_jobs.genre_pending

**Files:**
- Create: `supabase/migrations/0012_tracks_artist_ids.sql`

**Interfaces:**
- Produces: `tracks.spotify_artist_ids TEXT[]`, `export_jobs.genre_pending BOOLEAN DEFAULT FALSE`, ve partial index'ler — Task 7/8 sorguları bunlara dayanır.

- [ ] **Step 1: Migration dosyasını yaz**

```sql
-- ============================================================
-- 0012_tracks_artist_ids.sql
-- Genre artık Spotify /artists/{id} ile çekilir → artist ID gerekli.
-- export_jobs.genre_pending: export bitti ama genre eksik bayrağı.
-- ============================================================

ALTER TABLE tracks
  ADD COLUMN IF NOT EXISTS spotify_artist_ids TEXT[];

ALTER TABLE export_jobs
  ADD COLUMN IF NOT EXISTS genre_pending BOOLEAN NOT NULL DEFAULT FALSE;

-- Genre cron sorgusu: artist ID var ama genre yok
CREATE INDEX IF NOT EXISTS idx_tracks_genre_pending
  ON tracks (created_at, id)
  WHERE genres IS NULL AND spotify_artist_ids IS NOT NULL;

-- Artist ID toplama sorgusu: spotify_id var ama artist ID yok
CREATE INDEX IF NOT EXISTS idx_tracks_artist_ids_pending
  ON tracks (created_at, id)
  WHERE spotify_artist_ids IS NULL AND spotify_id IS NOT NULL;
```

- [ ] **Step 2: Uygula** (MCP `apply_migration`, name: `0012_tracks_artist_ids`)
- [ ] **Step 3: Doğrula** — `SELECT column_name FROM information_schema.columns WHERE table_name='tracks' AND column_name='spotify_artist_ids';` 1 satır dönmeli.
- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0012_tracks_artist_ids.sql
git commit -m "feat(db): tracks.spotify_artist_ids + export_jobs.genre_pending"
```

---

## Task 4: cooldown servisi

**Files:**
- Create: `worker/app/services/cooldown.py`
- Test: `worker/tests/test_cooldown.py`

**Interfaces:**
- Consumes: `cooldown_get`/`cooldown_set` RPC (Task 1).
- Produces:
  - `is_blocked(client, provider: str) -> tuple[bool, int]` — (bloklu mu, kalan saniye).
  - `set_cooldown(client, provider: str, retry_after_s: float, reason: str, *, max_cap_s: int = 21600) -> int` — cap'li blocked_until yazar, kullanılan bekleme saniyesini döndürür.
  - `MAX_COOLDOWN_S = 21600` (6 saat).

- [ ] **Step 1: Failing test yaz**

```python
# worker/tests/test_cooldown.py
"""api_cooldowns servisi testleri — cap mantığı + is_blocked."""
from datetime import datetime, timedelta, timezone

from app.services import cooldown


class _FakeRPC:
    def __init__(self, data):
        self._data = data
    def execute(self):
        class _R:
            pass
        r = _R()
        r.data = self._data
        return r


class _FakeClient:
    """cooldown_get/set RPC çağrılarını yakalayan sahte client."""
    def __init__(self, get_rows):
        self.get_rows = get_rows
        self.set_calls = []
    def rpc(self, name, params):
        if name == "cooldown_get":
            return _FakeRPC(self.get_rows)
        if name == "cooldown_set":
            self.set_calls.append(params)
            return _FakeRPC(None)
        raise AssertionError(f"beklenmeyen rpc: {name}")


def test_not_blocked_when_no_row():
    client = _FakeClient(get_rows=[])
    blocked, remaining = cooldown.is_blocked(client, "spotify")
    assert blocked is False
    assert remaining == 0


def test_blocked_when_future():
    future = (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
    client = _FakeClient(get_rows=[{"blocked_until": future, "reason": "429_quota", "hit_count": 1}])
    blocked, remaining = cooldown.is_blocked(client, "spotify")
    assert blocked is True
    assert 1700 < remaining <= 1800  # ~30 dk


def test_not_blocked_when_past():
    past = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    client = _FakeClient(get_rows=[{"blocked_until": past, "reason": "429_quota", "hit_count": 1}])
    blocked, remaining = cooldown.is_blocked(client, "spotify")
    assert blocked is False


def test_set_cooldown_caps_retry_after():
    client = _FakeClient(get_rows=[])
    # 13 saat (46800s) talep edilse bile 6 saat (21600s) ile sınırlanır
    used = cooldown.set_cooldown(client, "spotify", retry_after_s=46800, reason="429_quota")
    assert used == cooldown.MAX_COOLDOWN_S
    assert len(client.set_calls) == 1


def test_set_cooldown_respects_small_retry_after():
    client = _FakeClient(get_rows=[])
    used = cooldown.set_cooldown(client, "spotify", retry_after_s=120, reason="429_quota")
    assert used == 120
```

- [ ] **Step 2: Test'in fail ettiğini doğrula**

Run: `cd worker && python -m pytest tests/test_cooldown.py -v`
Expected: FAIL — `ModuleNotFoundError: app.services.cooldown` / `AttributeError`.

- [ ] **Step 3: cooldown.py implementasyonu**

```python
# worker/app/services/cooldown.py
"""DB-tabanlı API cooldown — bellek bayrağı yerine kalıcı durum.

Felsefe (spec §3): worker 429 yiyince blocked_until damgası vurur ve ÇIKAR.
SLEEP YOK. Bir sonraki cron tetiklemesi is_blocked() ile kapıyı kontrol eder.
Retry-After absürt değer dönse bile MAX_COOLDOWN_S ile sınırlanır.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

logger = logging.getLogger("rosso.worker.cooldown")

MAX_COOLDOWN_S = 21600  # 6 saat — Retry-After ne derse desin üst sınır


def is_blocked(client: Any, provider: str) -> tuple[bool, int]:
    """provider için aktif cooldown var mı? (bloklu_mu, kalan_saniye) döndürür.

    Kayıt yoksa veya blocked_until geçmişteyse → (False, 0).
    """
    try:
        res = client.rpc("cooldown_get", {"p_provider": provider}).execute()
        rows = res.data or []
    except Exception:  # noqa: BLE001
        logger.warning("cooldown_get başarısız (%s) — bloklu değil varsayılıyor", provider)
        return False, 0

    if not rows:
        return False, 0

    blocked_until_raw = rows[0].get("blocked_until")
    if not blocked_until_raw:
        return False, 0

    try:
        blocked_until = datetime.fromisoformat(blocked_until_raw.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return False, 0

    now = datetime.now(timezone.utc)
    if blocked_until <= now:
        return False, 0

    remaining = int((blocked_until - now).total_seconds())
    return True, remaining


def set_cooldown(
    client: Any,
    provider: str,
    retry_after_s: float,
    reason: str,
    *,
    max_cap_s: int = MAX_COOLDOWN_S,
) -> int:
    """provider'a cooldown damgası vur. Retry-After cap'lenir; kullanılan saniyeyi döndürür.

    SLEEP YOK — sadece DB'ye blocked_until = now() + min(retry_after, cap) yazılır.
    """
    used = int(min(max(retry_after_s, 0), max_cap_s))
    blocked_until = (datetime.now(timezone.utc) + timedelta(seconds=used)).isoformat()
    try:
        client.rpc(
            "cooldown_set",
            {"p_provider": provider, "p_blocked_until": blocked_until, "p_reason": reason},
        ).execute()
        logger.warning(
            "Cooldown: %s %ds (%dh) bloklandı — sebep=%s",
            provider, used, used // 3600, reason,
        )
    except Exception:  # noqa: BLE001
        logger.error("cooldown_set başarısız (%s) — sonraki cron yine deneyecek", provider)
    return used


def clear_cooldown(client: Any, provider: str) -> None:
    """provider'ın cooldown'unu temizle (başarılı çağrı sonrası — opsiyonel)."""
    try:
        past = (datetime.now(timezone.utc) - timedelta(seconds=1)).isoformat()
        client.rpc(
            "cooldown_set",
            {"p_provider": provider, "p_blocked_until": past, "p_reason": "cleared"},
        ).execute()
    except Exception:  # noqa: BLE001
        logger.warning("cooldown temizlenemedi (%s)", provider)
```

- [ ] **Step 4: Test'in geçtiğini doğrula**

Run: `cd worker && python -m pytest tests/test_cooldown.py -v`
Expected: 5 PASS.

- [ ] **Step 5: Commit**

```bash
git add worker/app/services/cooldown.py worker/tests/test_cooldown.py
git commit -m "feat(worker): DB-tabanlı cooldown servisi (cap'li, sleep yok)"
```

---

## Task 5: run_log servisi (pipeline_runs)

**Files:**
- Create: `worker/app/services/run_log.py`
- Test: `worker/tests/test_run_log.py`

**Interfaces:**
- Consumes: `record_run` RPC (Task 2).
- Produces: `record_run(client, run_type: str, *, job_id: str | None = None, outcome: str, stats: dict | None = None, error: str | None = None) -> None`.

- [ ] **Step 1: Failing test yaz**

```python
# worker/tests/test_run_log.py
"""pipeline_runs kayıt servisi testleri."""
from app.services import run_log


class _FakeRPC:
    def execute(self):
        class _R:
            data = "00000000-0000-0000-0000-000000000000"
        return _R()


class _FakeClient:
    def __init__(self):
        self.calls = []
    def rpc(self, name, params):
        self.calls.append((name, params))
        return _FakeRPC()


def test_record_run_calls_rpc_with_all_fields():
    client = _FakeClient()
    run_log.record_run(
        client, "enrichment", job_id=None, outcome="blocked",
        stats={"remaining": 1800}, error=None,
    )
    assert len(client.calls) == 1
    name, params = client.calls[0]
    assert name == "record_run"
    assert params["p_run_type"] == "enrichment"
    assert params["p_outcome"] == "blocked"
    assert params["p_stats"] == {"remaining": 1800}


def test_record_run_swallows_errors():
    class _Boom:
        def rpc(self, *a, **k):
            raise RuntimeError("db down")
    # hata fırlatmamalı — loglama asla ana işi çökertmez
    run_log.record_run(_Boom(), "export", outcome="success")
```

- [ ] **Step 2: Fail doğrula** — `cd worker && python -m pytest tests/test_run_log.py -v` → FAIL.
- [ ] **Step 3: run_log.py implementasyonu**

```python
# worker/app/services/run_log.py
"""pipeline_runs'a tek satır kayıt — Railway stdout şişmeden DB'de detay tutulur."""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger("rosso.worker.run_log")


def record_run(
    client: Any,
    run_type: str,
    *,
    job_id: str | None = None,
    outcome: str,
    stats: dict[str, Any] | None = None,
    error: str | None = None,
) -> None:
    """Bir cron çalıştırmasının sonucunu pipeline_runs'a yaz. Hata yutulur."""
    try:
        client.rpc(
            "record_run",
            {
                "p_run_type": run_type,
                "p_job_id": job_id,
                "p_outcome": outcome,
                "p_stats": stats or {},
                "p_error": error,
            },
        ).execute()
    except Exception:  # noqa: BLE001
        logger.warning("record_run başarısız (run_type=%s) — ana işi etkilemez", run_type)
```

- [ ] **Step 4: Pass doğrula** — `cd worker && python -m pytest tests/test_run_log.py -v` → 2 PASS.
- [ ] **Step 5: Commit**

```bash
git add worker/app/services/run_log.py worker/tests/test_run_log.py
git commit -m "feat(worker): pipeline_runs kayıt servisi (record_run)"
```

---

## Task 6: spotify_artist servisi (genre + artist ID)

**Files:**
- Create: `worker/app/services/spotify_artist.py`
- Test: `worker/tests/test_spotify_artist.py`

**Interfaces:**
- Consumes: `app.services.spotify_lookup._get_access_token`, `_with_retry`, `SpotifyQuotaExhausted` (mevcut, dokunulmaz).
- Produces:
  - `get_track_artist_ids(spotify_ids: list[str], client_id, client_secret, http) -> tuple[dict[str, list[str]], bool]` — {track_spotify_id: [artist_id,...]}, quota_hit.
  - `get_artist_genres(artist_ids: list[str], client_id, client_secret, http) -> tuple[dict[str, list[str]], bool]` — {artist_id: [genre,...]}, quota_hit.

- [ ] **Step 1: Failing test yaz**

```python
# worker/tests/test_spotify_artist.py
"""Spotify /tracks ve /artists genre çekimi testleri (httpx mock'lu)."""
from app.services import spotify_artist


class _Resp:
    def __init__(self, payload, status=200):
        self._payload = payload
        self.status_code = status
        self.headers = {}
    def json(self):
        return self._payload
    def raise_for_status(self):
        if self.status_code >= 400:
            import httpx
            raise httpx.HTTPStatusError("err", request=None, response=self)


class _HTTP:
    """Sıralı yanıt döndüren sahte httpx client."""
    def __init__(self, responses):
        self._responses = list(responses)
        self.calls = []
    def get(self, url, **kwargs):
        self.calls.append(url)
        return self._responses.pop(0)
    def post(self, *a, **k):
        # token endpoint
        return _Resp({"access_token": "tok", "expires_in": 3600})


def test_get_track_artist_ids_extracts_ids(monkeypatch):
    monkeypatch.setattr(spotify_artist, "_get_access_token", lambda *a, **k: "tok")
    http = _HTTP([
        _Resp({"id": "t1", "artists": [{"id": "a1"}, {"id": "a2"}]}),
    ])
    result, quota = spotify_artist.get_track_artist_ids(["t1"], "cid", "sec", http)
    assert result == {"t1": ["a1", "a2"]}
    assert quota is False


def test_get_artist_genres_extracts_genres(monkeypatch):
    monkeypatch.setattr(spotify_artist, "_get_access_token", lambda *a, **k: "tok")
    http = _HTTP([
        _Resp({"id": "a1", "genres": ["turkish pop", "pop"]}),
    ])
    result, quota = spotify_artist.get_artist_genres(["a1"], "cid", "sec", http)
    assert result == {"a1": ["turkish pop", "pop"]}
    assert quota is False


def test_quota_hit_breaks_loop(monkeypatch):
    from app.services.spotify_lookup import SpotifyQuotaExhausted
    monkeypatch.setattr(spotify_artist, "_get_access_token", lambda *a, **k: "tok")

    def _boom(*a, **k):
        raise SpotifyQuotaExhausted("quota")
    monkeypatch.setattr(spotify_artist, "_with_retry", _boom)

    http = _HTTP([_Resp({"id": "a1", "genres": []})])
    result, quota = spotify_artist.get_artist_genres(["a1", "a2"], "cid", "sec", http)
    assert quota is True
    assert result == {}
```

- [ ] **Step 2: Fail doğrula** — `cd worker && python -m pytest tests/test_spotify_artist.py -v` → FAIL.
- [ ] **Step 3: spotify_artist.py implementasyonu**

```python
# worker/app/services/spotify_artist.py
"""Spotify artist-tabanlı genre çekimi — ISRC gerektirmez (spec §5).

İki adım:
  1. get_track_artist_ids: /tracks/{id} → artist ID listesi (export sonrası eksik kalanlar için)
  2. get_artist_genres:    /artists/{id} → genre listesi

Dev Mode kısıtı: batch (?ids=) 403 → tekil path endpoint kullanılır.
Token/retry/circuit-breaker spotify_lookup'tan yeniden kullanılır (DRY).
Kota tükenince (SpotifyQuotaExhausted) o ana dek toplanan + quota_hit=True döner.
"""
from __future__ import annotations

import logging
import os as _os
import time
from typing import Any

from app.services.spotify_lookup import (
    _get_access_token,
    _with_retry,
    SpotifyQuotaExhausted,
)

logger = logging.getLogger("rosso.worker.spotify_artist")

_LOOKUP_DELAY_S = float(_os.environ.get("SPOTIFY_ARTIST_DELAY_S", "1.5"))


def _fetch_each(
    ids: list[str],
    url_tmpl: str,
    extract: Any,
    client_id: str,
    client_secret: str,
    http_client: Any,
) -> tuple[dict[str, Any], bool]:
    """Tekil path endpoint'leri sırayla çek; quota_hit'te döngüyü kır.

    extract(item) → (key, value) veya None döndürür.
    """
    if not ids:
        return {}, False

    token = _get_access_token(client_id, client_secret, http_client)
    if not token:
        logger.warning("Spotify token alınamadı — lookup atlanıyor")
        return {}, False

    results: dict[str, Any] = {}
    headers = {"Authorization": f"Bearer {token}"}
    quota_hit = False

    for idx, _id in enumerate(ids):
        def _do_get() -> Any:
            resp = http_client.get(url_tmpl.format(id=_id), headers=headers, timeout=10)
            resp.raise_for_status()
            return resp

        try:
            resp = _with_retry(_do_get)
        except SpotifyQuotaExhausted:
            quota_hit = True
            logger.warning("Spotify kotası tükendi — %d kayıt toplandı", len(results))
            break
        except Exception:  # noqa: BLE001 — tek kayıt hatası (404 vb.) diğerlerini etkilemez
            logger.warning("Spotify lookup başarısız: %s", _id)
            resp = None

        if resp is not None:
            try:
                kv = extract(resp.json())
                if kv is not None:
                    results[kv[0]] = kv[1]
            except Exception:  # noqa: BLE001
                logger.warning("Spotify yanıtı çözümlenemedi: %s", _id)

        if idx < len(ids) - 1:
            time.sleep(_LOOKUP_DELAY_S)

    return results, quota_hit


def get_track_artist_ids(
    spotify_ids: list[str],
    client_id: str,
    client_secret: str,
    http_client: Any,
) -> tuple[dict[str, list[str]], bool]:
    """{track_spotify_id: [artist_id,...]}, quota_hit döndür."""
    def _extract(item: dict[str, Any]) -> tuple[str, list[str]] | None:
        tid = item.get("id")
        if not tid:
            return None
        artist_ids = [a["id"] for a in item.get("artists", []) if a.get("id")]
        return tid, artist_ids

    return _fetch_each(
        spotify_ids, "https://api.spotify.com/v1/tracks/{id}",
        _extract, client_id, client_secret, http_client,
    )


def get_artist_genres(
    artist_ids: list[str],
    client_id: str,
    client_secret: str,
    http_client: Any,
) -> tuple[dict[str, list[str]], bool]:
    """{artist_id: [genre,...]}, quota_hit döndür."""
    def _extract(item: dict[str, Any]) -> tuple[str, list[str]] | None:
        aid = item.get("id")
        if not aid:
            return None
        return aid, item.get("genres", [])

    return _fetch_each(
        artist_ids, "https://api.spotify.com/v1/artists/{id}",
        _extract, client_id, client_secret, http_client,
    )
```

- [ ] **Step 4: Pass doğrula** — `cd worker && python -m pytest tests/test_spotify_artist.py -v` → 3 PASS.
- [ ] **Step 5: Commit**

```bash
git add worker/app/services/spotify_artist.py worker/tests/test_spotify_artist.py
git commit -m "feat(worker): Spotify artist-genre servisi (ISRC'siz, cooldown-aware)"
```

---

## Task 7: parser — normalize_event yeni şemaya ayrıştırma

**Files:**
- Modify: `worker/app/parser/spotify_export.py:79-111` (`normalize_event`)
- Modify: `worker/tests/test_export_parser.py:103-128` (`test_normalize_music_event`)

**Interfaces:**
- Produces: `normalize_event(raw, *, source) -> dict` artık iki tip satır üretmeye uygun veri döndürür: music için `spotify_track_uri`/`raw_track_name`/`raw_artist_name`; podcast için `spotify_episode_uri`/`episode_name`/`episode_show_name`. `content_type` alanı export_runner'ın hangi tabloya yazacağını belirler. `track_id` BURADA yazılmaz (export_runner doldurur).

Not: `normalize_event` saf kalır — DB şemasının yalın `play_events`'ine (track_id'li) dönüşümü export_runner yapar. Bu task yalnızca `content_type`'ın güvenilir geldiğini garanti eder; mevcut çıktı yapısı korunur (test zaten `raw_track_name` bekliyor). **Bu yüzden normalize_event'e dokunmuyoruz** — sadece export_runner'ın bu çıktıyı yalın play_events'e map'lediğini Task 8'de test ederiz.

- [ ] **Step 1: Mevcut parser testlerinin hâlâ geçtiğini doğrula (regresyon yok)**

Run: `cd worker && python -m pytest tests/test_export_parser.py -v`
Expected: tüm testler PASS (normalize_event değişmedi).

- [ ] **Step 2: Commit yok (değişiklik yok) — Task 8'e geç.**

Bu task bilinçli olarak boş bırakıldı: keşif sırasında `normalize_event`'in saf çıktısının korunması, dönüşümün export_runner'da yapılmasının daha temiz olduğu görüldü. Plan bütünlüğü için numara korunur.

---

## Task 8: pipeline/export_runner — ZIP → tracks → play_events

**Files:**
- Create: `worker/app/pipeline/__init__.py` (boş)
- Create: `worker/app/pipeline/export_runner.py`
- Test: `worker/tests/test_export_runner.py`

**Interfaces:**
- Consumes: `app.parser.spotify_export` (build helpers), `app.services.spotify_lookup` (token/upsert), `app.services.spotify_artist.get_track_artist_ids`, `insert_tracks_batch` RPC (migration 0007).
- Produces:
  - `to_play_event_row(normalized: dict, *, user_id: str, track_id: str) -> dict` — yalın play_events satırı (raw_* YOK).
  - `split_music_podcast(rows: list[dict]) -> tuple[list[dict], list[dict]]` — (music, podcast) ayrımı content_type'a göre.
  - `run_one_export(client, settings, job: dict) -> dict` — tam akış; `{outcome, tracks, events, podcasts, elapsed_ms}` döndürür.

- [ ] **Step 1: Failing test yaz (saf helper'lar)**

```python
# worker/tests/test_export_runner.py
"""export_runner saf helper testleri — yalın play_events dönüşümü."""
from app.pipeline.export_runner import to_play_event_row, split_music_podcast


def test_to_play_event_row_omits_raw_fields():
    normalized = {
        "played_at": "2024-01-01T00:00:00Z",
        "content_type": "music",
        "raw_track_name": "Song",
        "raw_artist_name": "Artist",
        "spotify_track_uri": "spotify:track:A",
        "ms_played": 6000,
        "platform": "spotify",
        "source": "spotify_export",
        "conn_country": "TR",
        "reason_start": "trackdone",
        "reason_end": "fwdbtn",
        "shuffle": True,
        "skipped": False,
        "offline": False,
        "incognito_mode": False,
    }
    row = to_play_event_row(normalized, user_id="u1", track_id="track-uuid")
    # Yalın şema: raw alanlar ASLA olmamalı
    assert "raw_track_name" not in row
    assert "raw_artist_name" not in row
    assert "spotify_track_uri" not in row
    assert "content_type" not in row
    # Olması gerekenler
    assert row["track_id"] == "track-uuid"
    assert row["user_id"] == "u1"
    assert row["played_at"] == "2024-01-01T00:00:00Z"
    assert row["ms_played"] == 6000
    assert row["conn_country"] == "TR"
    assert row["reason_end"] == "fwdbtn"
    assert row["shuffle"] is True


def test_split_music_podcast():
    rows = [
        {"content_type": "music", "spotify_track_uri": "spotify:track:A"},
        {"content_type": "podcast", "spotify_episode_uri": "spotify:episode:E"},
        {"content_type": "music", "spotify_track_uri": "spotify:track:B"},
        {"content_type": "unknown"},
    ]
    music, podcast = split_music_podcast(rows)
    assert len(music) == 2
    assert len(podcast) == 1  # unknown atılır
```

- [ ] **Step 2: Fail doğrula** — `cd worker && python -m pytest tests/test_export_runner.py -v` → FAIL (import error).

- [ ] **Step 3: export_runner.py implementasyonu**

```python
# worker/app/pipeline/export_runner.py
"""Export akışı: ZIP → tracks (artist ID'li) → yalın play_events + podcast_events.

Yeni akış (spec §5), 2 adım:
  1. Event'leri normalize et (bellekte, ijson akış).
  2. Benzersiz spotify_id → /tracks lookup → insert_tracks_batch RPC → {spotify_id: track_id}.
     play_events'e SADECE track_id yaz (raw_* YOK). Podcast'ler ayrı tabloya.
Kota dolarsa artist ID'siz devam edilir; genre cron sonradan toplar.
"""
from __future__ import annotations

import io
import logging
import time
import zipfile
from typing import Any

from app.parser.spotify_export import (
    deduplicate,
    is_valid_play,
    normalize_event,
    sort_events_chronologically,
    strip_sensitive,
)

logger = logging.getLogger("rosso.worker.export_runner")


def to_play_event_row(normalized: dict[str, Any], *, user_id: str, track_id: str) -> dict[str, Any]:
    """Normalize edilmiş event'i YALIN play_events satırına çevir (raw_* YOK)."""
    return {
        "played_at": normalized["played_at"],
        "user_id": user_id,
        "track_id": track_id,
        "platform": normalized.get("platform", "spotify"),
        "source": normalized.get("source", "spotify_export"),
        "ms_played": normalized.get("ms_played", 0) or 0,
        "conn_country": normalized.get("conn_country"),
        "reason_start": normalized.get("reason_start"),
        "reason_end": normalized.get("reason_end"),
        "shuffle": normalized.get("shuffle"),
        "skipped": bool(normalized.get("skipped", False)),
        "offline": bool(normalized.get("offline", False)),
        "incognito_mode": bool(normalized.get("incognito_mode", False)),
    }


def to_podcast_event_row(normalized: dict[str, Any], *, user_id: str) -> dict[str, Any]:
    """Podcast event'i podcast_events satırına çevir."""
    return {
        "played_at": normalized["played_at"],
        "user_id": user_id,
        "ms_played": normalized.get("ms_played", 0) or 0,
        "episode_name": normalized.get("episode_name"),
        "episode_show_name": normalized.get("episode_show_name"),
        "spotify_episode_uri": normalized.get("spotify_episode_uri"),
        "skipped": bool(normalized.get("skipped", False)),
        "offline": bool(normalized.get("offline", False)),
    }


def split_music_podcast(
    rows: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """content_type'a göre (music, podcast) ayır. unknown/audiobook atılır."""
    music = [r for r in rows if r.get("content_type") == "music"]
    podcast = [r for r in rows if r.get("content_type") == "podcast"]
    return music, podcast


def _spotify_id_from_uri(uri: str | None) -> str | None:
    """spotify:track:XXXX → XXXX."""
    if not uri or not uri.startswith("spotify:track:"):
        return None
    return uri.rsplit(":", 1)[-1]


def run_one_export(client: Any, settings: Any, job: dict[str, Any]) -> dict[str, Any]:
    """Tek bir export job'unu baştan sona işle. Sonuç dict döndürür.

    job: {"id", "user_id", "file_path"}
    Dönüş: {"outcome", "tracks", "events", "podcasts", "elapsed_ms"}
    """
    import httpx
    from app.services.spotify_artist import get_track_artist_ids
    from app.parser.account_data_parser import process_account_data
    from app.parser.technical_log_parser import process_technical_log
    from app.services.zip_detect import detect_zip_type

    t0 = time.time()
    job_id = job["id"]
    user_id = job["user_id"]
    path = job["file_path"]

    blob = client.storage.from_(settings.export_bucket).download(path)
    zf = zipfile.ZipFile(io.BytesIO(blob))
    zip_type = detect_zip_type(zf)
    logger.info("ZIP tipi: %s (job=%s)", zip_type, job_id)

    from datetime import datetime, timezone
    import_at = datetime.now(timezone.utc).isoformat()

    # Non-streaming → mevcut parser'lar (yalın akış dışında, dokunulmadan kullanılır)
    if zip_type in ("account_data", "technical_log"):
        if zip_type == "account_data":
            counts = process_account_data(zf, user_id=user_id, job_id=job_id, client=client, import_at=import_at)
        else:
            counts = process_technical_log(zf, user_id=user_id, job_id=job_id, client=client, import_at=import_at)
        _cleanup(client, settings.export_bucket, path)
        elapsed = int((time.time() - t0) * 1000)
        return {"outcome": "success", "tracks": 0, "events": 0, "podcasts": 0,
                "elapsed_ms": elapsed, "counts": counts}

    if zip_type == "unknown":
        return {"outcome": "error", "error": "unknown_zip", "elapsed_ms": int((time.time() - t0) * 1000)}

    # ── streaming_history (yalın akış) ──────────────────────────────────────────
    from app.pipeline.export_runner import _iter_streaming_events  # self-import güvenli
    raw_events = list(_iter_streaming_events(zf))
    cleaned = [strip_sensitive(e) for e in raw_events]
    valid = [e for e in cleaned if is_valid_play(e)]
    deduped = deduplicate(valid)
    ordered = sort_events_chronologically(deduped)
    normalized = [normalize_event(e, source="spotify_export") for e in ordered]

    music, podcast = split_music_podcast(normalized)

    # ── 1. Benzersiz track'ler için Spotify lookup (artist ID + metadata) ───────
    uniq_ids: dict[str, dict[str, Any]] = {}
    for ev in music:
        sid = _spotify_id_from_uri(ev.get("spotify_track_uri"))
        if sid and sid not in uniq_ids:
            uniq_ids[sid] = ev

    artist_id_map: dict[str, list[str]] = {}
    quota_hit = False
    if settings.spotify_client_id and settings.spotify_client_secret:
        with httpx.Client(limits=httpx.Limits(max_connections=10), timeout=httpx.Timeout(15.0)) as http:
            artist_id_map, quota_hit = get_track_artist_ids(
                list(uniq_ids.keys()),
                settings.spotify_client_id, settings.spotify_client_secret, http,
            )

    # ── 2. insert_tracks_batch RPC → {spotify_id: track_id} ─────────────────────
    track_payload = []
    for sid, ev in uniq_ids.items():
        track_payload.append({
            "spotify_id": sid,
            "title": ev.get("raw_track_name") or "Unknown",
            "artists": [ev.get("raw_artist_name")] if ev.get("raw_artist_name") else ["Unknown"],
            "spotify_artist_ids": artist_id_map.get(sid),
        })
    sid_to_track_id: dict[str, str] = {}
    if track_payload:
        res = client.rpc("insert_tracks_batch", {"p_tracks": track_payload}).execute()
        for row in (res.data or []):
            sid_to_track_id[row["spotify_id"]] = row["track_id"]

    # ── 3. play_events (yalın, track_id'li) batch upsert ────────────────────────
    play_rows = []
    for ev in music:
        sid = _spotify_id_from_uri(ev.get("spotify_track_uri"))
        tid = sid_to_track_id.get(sid) if sid else None
        if tid:
            play_rows.append(to_play_event_row(ev, user_id=user_id, track_id=tid))

    for batch in _chunked(play_rows, settings.batch_size):
        client.table("play_events").upsert(
            batch, on_conflict="user_id,played_at,track_id", ignore_duplicates=True,
        ).execute()

    # ── 4. podcast_events ───────────────────────────────────────────────────────
    podcast_rows = [to_podcast_event_row(ev, user_id=user_id) for ev in podcast]
    for batch in _chunked(podcast_rows, settings.batch_size):
        if batch:
            client.table("podcast_events").upsert(batch, ignore_duplicates=True).execute()

    _cleanup(client, settings.export_bucket, path)
    elapsed = int((time.time() - t0) * 1000)
    return {
        "outcome": "success",
        "tracks": len(sid_to_track_id),
        "events": len(play_rows),
        "podcasts": len(podcast_rows),
        "elapsed_ms": elapsed,
        "quota_hit_artist_ids": quota_hit,
    }


def _iter_streaming_events(zf: zipfile.ZipFile):
    """Streaming JSON event'lerini akış halinde ver (ijson)."""
    import ijson
    from app.jobs_compat import classify_zip_entry, _looks_like_streaming_json  # bkz. not
    for name in zf.namelist():
        entry_type = classify_zip_entry(name)
        if entry_type == "streaming":
            with zf.open(name) as fp:
                try:
                    for event in ijson.items(fp, "item"):
                        yield event
                except Exception:
                    logger.warning("Streaming dosyası okunamadı: %s", name)
        elif entry_type == "unknown_json":
            with zf.open(name) as fp:
                try:
                    parser = ijson.items(fp, "item")
                    first = next(parser, None)
                    if first is None or not _looks_like_streaming_json(first):
                        continue
                    yield first
                    for event in parser:
                        yield event
                except Exception:
                    logger.warning("Unknown JSON okunamadı: %s", name)


def _chunked(items: list[Any], size: int):
    for i in range(0, len(items), size):
        yield items[i:i + size]


def _cleanup(client: Any, bucket: str, path: str) -> None:
    try:
        client.storage.from_(bucket).remove([path])
    except Exception:  # noqa: BLE001
        logger.warning("Storage temizliği başarısız: %s", path)
```

> **Not (implementer için):** `classify_zip_entry` ve `_looks_like_streaming_json` şu an
> `app/jobs/process_export.py` içinde. Task 10'da `process_export.py` silinmeden ÖNCE bu iki
> saf fonksiyon `app/parser/spotify_export.py`'ye taşınacak ve buradaki import
> `from app.parser.spotify_export import classify_zip_entry, _looks_like_streaming_json`
> olarak güncellenecek. Bu task'ta önce o taşımayı yap (aşağıdaki Step 3b), `app.jobs_compat`
> satırını gerçek import'la değiştir.

- [ ] **Step 3b: classify_zip_entry + _looks_like_streaming_json'ı parser'a taşı**

`app/parser/spotify_export.py` sonuna ekle (process_export.py:47-86'dan kopyala, `_STREAMING_SIGNAL_KEYS` dahil), sonra export_runner'daki `from app.jobs_compat import ...` satırını
`from app.parser.spotify_export import classify_zip_entry, _looks_like_streaming_json` yap.

- [ ] **Step 4: Pass doğrula** — `cd worker && python -m pytest tests/test_export_runner.py tests/test_export_parser.py -v` → tüm PASS.
- [ ] **Step 5: Commit**

```bash
git add worker/app/pipeline/ worker/tests/test_export_runner.py worker/app/parser/spotify_export.py
git commit -m "feat(worker): export_runner — yalın play_events + podcast ayrımı + artist ID"
```

---

## Task 9: pipeline/genre_runner — cooldown-aware genre çekimi

**Files:**
- Create: `worker/app/pipeline/genre_runner.py`
- Test: `worker/tests/test_genre_runner.py`

**Interfaces:**
- Consumes: `app.services.cooldown` (Task 4), `app.services.spotify_artist` (Task 6).
- Produces: `run_one_genre_batch(client, settings, *, batch_limit: int = 50) -> dict` — `{outcome, processed, updated, remaining}`. outcome ∈ {success, blocked, empty}.

- [ ] **Step 1: Failing test yaz**

```python
# worker/tests/test_genre_runner.py
"""genre_runner cooldown kapısı testleri."""
from app.pipeline import genre_runner


class _Tbl:
    def __init__(self, rows):
        self._rows = rows
    def select(self, *a, **k): return self
    def is_(self, *a, **k): return self
    def not_(self): return self
    def order(self, *a, **k): return self
    def limit(self, *a, **k): return self
    def execute(self):
        class _R: pass
        r = _R(); r.data = self._rows; return r


class _Client:
    def __init__(self, blocked, rows=None):
        self._blocked = blocked
        self._rows = rows or []
    def rpc(self, name, params):
        class _R:
            def execute(self_inner):
                class _X: pass
                x = _X()
                if name == "cooldown_get":
                    x.data = self._blocked
                else:
                    x.data = None
                return x
        return _R()
    def table(self, *a, **k):
        return _Tbl(self._rows)


def test_blocked_returns_early(monkeypatch):
    from datetime import datetime, timedelta, timezone
    future = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    client = _Client(blocked=[{"blocked_until": future, "reason": "429", "hit_count": 1}])
    settings = type("S", (), {"spotify_client_id": "c", "spotify_client_secret": "s"})()
    result = genre_runner.run_one_genre_batch(client, settings)
    assert result["outcome"] == "blocked"


def test_empty_when_no_pending(monkeypatch):
    client = _Client(blocked=[], rows=[])
    settings = type("S", (), {"spotify_client_id": "c", "spotify_client_secret": "s"})()
    result = genre_runner.run_one_genre_batch(client, settings)
    assert result["outcome"] == "empty"
```

- [ ] **Step 2: Fail doğrula** — `cd worker && python -m pytest tests/test_genre_runner.py -v` → FAIL.
- [ ] **Step 3: genre_runner.py implementasyonu**

```python
# worker/app/pipeline/genre_runner.py
"""Genre enrichment akışı — cooldown-aware, Spotify artist genre (spec §5).

Akış:
  1. cooldown.is_blocked('spotify')? → evet ise erken çık (0 API çağrısı).
  2. spotify_artist_ids eksik track'ler için önce /tracks → artist ID topla.
  3. genres eksik ama artist ID'li track'ler için /artists → genre yaz.
  4. 429 → cooldown.set_cooldown, çık. Başarılı → genres yaz.
"""
from __future__ import annotations

import logging
from typing import Any

from app.services import cooldown

logger = logging.getLogger("rosso.worker.genre_runner")


def run_one_genre_batch(client: Any, settings: Any, *, batch_limit: int = 50) -> dict[str, Any]:
    """Tek bir genre batch'i işle. {outcome, processed, updated, remaining} döndür."""
    import httpx
    from app.services.spotify_artist import get_artist_genres

    if not (settings.spotify_client_id and settings.spotify_client_secret):
        return {"outcome": "empty", "processed": 0, "updated": 0, "remaining": 0,
                "note": "spotify_credentials_missing"}

    # ── 1. Cooldown kapısı ──────────────────────────────────────────────────────
    blocked, remaining = cooldown.is_blocked(client, "spotify")
    if blocked:
        logger.warning("Genre cron: Spotify kotası kapalı, %d dk kaldı — atlanıyor", remaining // 60)
        return {"outcome": "blocked", "processed": 0, "updated": 0, "remaining_cooldown_s": remaining}

    # ── 2. genres eksik + artist ID'li track'leri al ────────────────────────────
    res = (
        client.table("tracks")
        .select("id, spotify_artist_ids")
        .is_("genres", "null")
        .not_.is_("spotify_artist_ids", "null")
        .order("created_at")
        .limit(batch_limit)
        .execute()
    )
    tracks = res.data or []
    if not tracks:
        return {"outcome": "empty", "processed": 0, "updated": 0, "remaining": 0}

    # artist_id → onu kullanan track_id'ler
    artist_to_tracks: dict[str, list[str]] = {}
    for t in tracks:
        for aid in (t.get("spotify_artist_ids") or []):
            artist_to_tracks.setdefault(aid, []).append(t["id"])

    # ── 3. /artists genre çek ───────────────────────────────────────────────────
    updated = 0
    with httpx.Client(limits=httpx.Limits(max_connections=10), timeout=httpx.Timeout(15.0)) as http:
        genres_map, quota_hit = get_artist_genres(
            list(artist_to_tracks.keys()),
            settings.spotify_client_id, settings.spotify_client_secret, http,
        )

    if quota_hit:
        # Spotify Retry-After header'ı _with_retry içinde cap'lendi; burada konservatif
        # 6 saat damga vur (gerçek kota genelde uzun). set_cooldown zaten cap'ler.
        cooldown.set_cooldown(client, "spotify", retry_after_s=cooldown.MAX_COOLDOWN_S, reason="429_quota")

    # ── 4. track başına genre yaz (artist genre'larını birleştir) ───────────────
    track_genres: dict[str, list[str]] = {}
    for aid, genres in genres_map.items():
        for tid in artist_to_tracks.get(aid, []):
            existing = track_genres.setdefault(tid, [])
            for g in genres:
                if g not in existing:
                    existing.append(g)

    for tid, genres in track_genres.items():
        if genres:
            try:
                client.table("tracks").update({"genres": genres}).eq("id", tid).execute()
                updated += 1
            except Exception:  # noqa: BLE001
                logger.warning("genre güncelleme başarısız: track=%s", tid)

    outcome = "blocked" if quota_hit else "success"
    return {"outcome": outcome, "processed": len(tracks), "updated": updated, "remaining": 0}
```

- [ ] **Step 4: Pass doğrula** — `cd worker && python -m pytest tests/test_genre_runner.py -v` → 2 PASS.
- [ ] **Step 5: Commit**

```bash
git add worker/app/pipeline/genre_runner.py worker/tests/test_genre_runner.py
git commit -m "feat(worker): genre_runner — cooldown-aware Spotify artist genre"
```

---

## Task 10: cron entry'leri + eski kod temizliği

**Files:**
- Create: `worker/app/cron/__init__.py` (boş)
- Create: `worker/app/cron/export.py`
- Create: `worker/app/cron/enrichment.py`
- Create: `worker/app/health.py`
- Modify: `worker/Dockerfile`
- Delete: `worker/app/queue.py`, `worker/app/jobs/process_export.py`, `worker/app/jobs/metadata_enrichment.py`, `worker/app/services/isrc_backfill.py`, `worker/app/services/checkpoint.py`, `worker/app/services/spotify_batch.py`, `worker/main.py`
- Delete tests: `worker/tests/test_matcher.py` (matcher kullanılmıyorsa — kontrol et), eski isrc/metadata testleri

**Interfaces:**
- Consumes: `run_one_export` (Task 8), `run_one_genre_batch` (Task 9), `record_run` (Task 5).
- Produces: `app.cron.export:main()`, `app.cron.enrichment:main()` — Railway cron komutları.

- [ ] **Step 1: cron/export.py yaz**

```python
# worker/app/cron/export.py
"""Export cron entry — bekleyen 1 ZIP'i işle, çık. Railway: python -m app.cron.export."""
from __future__ import annotations

import logging
import sys

from app.config import get_settings
from app.db import get_client
from app.services import run_log
from app.pipeline.export_runner import run_one_export

logger = logging.getLogger("rosso.worker.cron.export")


def main() -> int:
    from datetime import datetime, timezone
    client = get_client()
    settings = get_settings()

    res = (
        client.table("export_jobs")
        .select("id, user_id, file_path, status")
        .eq("status", "queued")
        .order("created_at")
        .limit(1)
        .execute()
    )
    jobs = res.data or []
    if not jobs:
        logger.info('{"run":"export","status":"empty","msg":"bekleyen iş yok"}')
        run_log.record_run(client, "export", outcome="empty")
        return 0

    job = jobs[0]
    job_id = job["id"]
    client.table("export_jobs").update({
        "status": "processing",
        "started_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()

    try:
        result = run_one_export(client, settings, job)
        if result["outcome"] == "success":
            client.table("export_jobs").update({
                "status": "completed",
                "genre_pending": True,
                "completed_at": datetime.now(timezone.utc).isoformat(),
                "total_events": result.get("events", 0),
                "processed_events": result.get("events", 0),
            }).eq("id", job_id).execute()
            logger.info(
                '{"run":"export","status":"done","job":"%s","tracks":%d,"events":%d,"elapsed_ms":%d}',
                job_id, result.get("tracks", 0), result.get("events", 0), result.get("elapsed_ms", 0),
            )
            run_log.record_run(client, "export", job_id=job_id, outcome="success", stats=result)
        else:
            client.table("export_jobs").update({
                "status": "failed",
                "error_message": result.get("error", "unknown")[:500],
            }).eq("id", job_id).execute()
            run_log.record_run(client, "export", job_id=job_id, outcome="error", error=result.get("error"))
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Export başarısız: job=%s", job_id)
        client.table("export_jobs").update({
            "status": "failed", "error_message": str(exc)[:500],
        }).eq("id", job_id).execute()
        run_log.record_run(client, "export", job_id=job_id, outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

- [ ] **Step 2: cron/enrichment.py yaz**

```python
# worker/app/cron/enrichment.py
"""Enrichment cron entry — cooldown bak, 1 genre batch işle, çık.
Railway: python -m app.cron.enrichment."""
from __future__ import annotations

import logging
import sys

from app.config import get_settings
from app.db import get_client
from app.services import run_log
from app.pipeline.genre_runner import run_one_genre_batch

logger = logging.getLogger("rosso.worker.cron.enrichment")


def main() -> int:
    client = get_client()
    settings = get_settings()
    try:
        result = run_one_genre_batch(client, settings, batch_limit=50)
        logger.info(
            '{"run":"enrichment","status":"%s","processed":%d,"updated":%d}',
            result["outcome"], result.get("processed", 0), result.get("updated", 0),
        )
        run_log.record_run(client, "enrichment", outcome=result["outcome"], stats=result)
        return 0
    except Exception as exc:  # noqa: BLE001
        logger.exception("Enrichment başarısız")
        run_log.record_run(client, "enrichment", outcome="error", error=str(exc)[:500])
        return 1


if __name__ == "__main__":
    sys.exit(main())
```

- [ ] **Step 3: health.py yaz (loop'suz, hafif)**

```python
# worker/app/health.py
"""Hafif health servisi — Railway healthcheck. Worker loop YOK (cron ayrı).

Railway: uvicorn app.health:app --host 0.0.0.0 --port $PORT
"""
from __future__ import annotations

import logging
import os
import sys
from typing import Any

from fastapi import FastAPI
from fastapi.responses import JSONResponse


class _JSONFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        import json
        return json.dumps({
            "level": record.levelname, "logger": record.name, "msg": record.getMessage(),
        }, ensure_ascii=False)


def _setup_logging() -> None:
    h = logging.StreamHandler(sys.stdout)
    h.setFormatter(_JSONFormatter())
    root = logging.getLogger()
    root.setLevel(logging.INFO)
    root.handlers.clear()
    root.addHandler(h)
    for noisy in ("httpx", "httpcore", "uvicorn.access"):
        logging.getLogger(noisy).setLevel(logging.WARNING)


_setup_logging()
app = FastAPI(title="Rosso Worker Health", version="1.0.0")


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "service": "rosso-worker"}


@app.get("/health/ready")
def health_ready() -> JSONResponse:
    try:
        from app.db import get_client
        get_client().table("export_jobs").select("id").limit(1).execute()
        return JSONResponse({"status": "ready", "db": "ok"})
    except Exception as e:  # noqa: BLE001
        return JSONResponse({"status": "not_ready", "db": str(e)}, status_code=503)


# YT Music router korunur (Faz 5 OAuth)
try:
    from app.routers.ytmusic_router import router as yt_router
    app.include_router(yt_router)
except Exception as e:  # noqa: BLE001
    logging.getLogger("rosso.worker").error("YT Router yüklenemedi: %s", e)
```

- [ ] **Step 4: Dockerfile CMD güncelle**

```dockerfile
# worker/Dockerfile son satır:
CMD ["sh", "-c", "uvicorn app.health:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log --log-level warning"]
```

- [ ] **Step 5: Eski dosyaları sil**

```bash
cd worker
rm app/queue.py app/jobs/process_export.py app/jobs/metadata_enrichment.py
rm app/services/isrc_backfill.py app/services/checkpoint.py app/services/spotify_batch.py
rm main.py
# Eski testleri sil (artık geçersiz modüllere bağlı)
rm -f tests/test_matcher.py
```

> İmplementer notu: silmeden önce `grep -rl "process_export\|isrc_backfill\|app.queue\|spotify_batch\|metadata_enrichment\|app.services.checkpoint" worker/app worker/tests` çalıştır; kalan referans varsa düzelt. `app/matching/` ve `app/sync/` dosyaları YT/playlist için duruyor olabilir — onlara dokunma, sadece import hatası verenleri düzelt.

- [ ] **Step 6: Tüm test paketini çalıştır**

Run: `cd worker && python -m pytest -v`
Expected: tüm testler PASS (silinen modüllere bağlı test kalmamalı). Import hatası çıkarsa kalan referansı temizle.

- [ ] **Step 7: Commit**

```bash
git add -A worker/
git commit -m "feat(worker): cron entry'leri (export/enrichment) + health servisi, eski loop/pgmq/isrc kaldırıldı"
```

---

## Task 11: config sadeleştirme + Railway dökümantasyonu

**Files:**
- Modify: `worker/app/config.py`
- Create: `worker/RAILWAY.md`

**Interfaces:**
- Produces: Railway'de iki cron service nasıl kurulur belgesi (Efendim manuel kuracak).

- [ ] **Step 1: config.py'den ölü ayarları temizle**

`worker/app/config.py` içinde: Apple Music yorumları zaten temiz. `export_queue` ve pgmq ile ilgili `batch_size` korunur (export_runner kullanır). `lastfm_api_key` artık genre için kullanılmıyor ama YT/diğer için kalabilir — KALDIRMA, sadece yorumunu güncelle: `# lastfm: artık genre için kullanılmıyor (Spotify artist-genre'a geçildi)`. `export_queue: str` alanını kaldır (pgmq yok).

- [ ] **Step 2: RAILWAY.md yaz**

```markdown
# Railway Kurulum — Worker (Cron-Tabanlı)

Üç ayrı Railway servisi:

## 1. Health servisi (web)
- Start: `uvicorn app.health:app --host 0.0.0.0 --port $PORT`
- Healthcheck path: `/health`

## 2. Export cron
- Cron schedule: `*/2 * * * *` (her 2 dk)
- Start command: `python -m app.cron.export`

## 3. Enrichment cron
- Cron schedule: `*/15 * * * *` (her 15 dk)
- Start command: `python -m app.cron.enrichment`

## Ortak env değişkenleri (üçünde de)
- `SUPABASE_URL` = yeni proje URL (`jcnkhyqxvufctjzvxrcp`)
- `SUPABASE_SERVICE_ROLE_KEY` = yeni service_role key
- `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`
- `INTERNAL_API_TOKEN` (health/pipeline için, sadece health servisinde)

## Notlar
- Cron servisleri çalışıp çıkar; sürekli ayakta durmaz (Railway maliyeti düşük).
- Kota durumu DB'de (`api_cooldowns`); restart bilgi kaybetmez.
- ISRC backfill, Apple, Deezer KALDIRILDI.
```

- [ ] **Step 3: type-check / import kontrol**

Run: `cd worker && python -c "import app.cron.export, app.cron.enrichment, app.health"`
Expected: hata yok (tüm import zinciri sağlam).

- [ ] **Step 4: Commit**

```bash
git add worker/app/config.py worker/RAILWAY.md
git commit -m "docs(worker): Railway cron kurulum belgesi + config sadeleştirme"
```

---

## Task 12: Frontend — genre_pending UI + upload akışı (pgmq → DB)

**Files:**
- Modify: ZIP upload route'u (TS) — pgmq `export_queue_send` çağrısı kaldırılır, sadece `export_jobs` satırı eklenir.
- Modify: Export işleme UI — `genre_pending` durumunu göster.

**Interfaces:**
- Consumes: `export_jobs` tablosu (status, genre_pending).

- [ ] **Step 1: Upload route'unu bul**

Run: `grep -rl "export_queue_send\|export_processing" src/ app/ 2>/dev/null`
Beklenen: ZIP upload eden route dosyası.

- [ ] **Step 2: pgmq çağrısını kaldır**

Upload route'unda `export_queue_send` / pgmq mesaj gönderimi varsa SİL. ZIP yüklendikten sonra
sadece `export_jobs` tablosuna `status='queued'` satır eklensin (muhtemelen zaten ekliyor).
Cron bunu bulup işleyecek.

- [ ] **Step 3: genre_pending UI metni ekle**

Export durum bileşeninde: `status==='completed' && genre_pending` ise
"Hazır! Tür bilgileri arka planda zenginleşiyor" mesajı göster. Recap erişilebilir kalsın.

- [ ] **Step 4: Frontend lint + type-check**

Run: `npm run lint && npm run type-check`
Expected: 0 error.

- [ ] **Step 5: Commit**

```bash
git add -A src/ app/
git commit -m "feat(ui): genre_pending durumu + pgmq yerine DB-kuyruk upload akışı"
```

---

## Task 13: Migration — eski pgmq + tablo temizliği (opsiyonel, en sonda)

**Files:**
- Create: `supabase/migrations/0013_drop_legacy_queues.sql`

**Interfaces:** Yok (temizlik).

- [ ] **Step 1: Migration yaz**

```sql
-- ============================================================
-- 0013_drop_legacy_queues.sql
-- pgmq kuyrukları + queue RPC'leri kaldırıldı (cron + DB-state'e geçildi).
-- pipeline_events + system_logs → pipeline_runs ile birleşti.
-- ============================================================

-- Queue RPC wrapper'ları (varsa)
DROP FUNCTION IF EXISTS public.export_queue_read(INTEGER);
DROP FUNCTION IF EXISTS public.export_queue_delete(BIGINT);
DROP FUNCTION IF EXISTS public.export_queue_send(JSONB);
DROP FUNCTION IF EXISTS public.metadata_queue_read(INTEGER);
DROP FUNCTION IF EXISTS public.metadata_queue_delete(BIGINT);
DROP FUNCTION IF EXISTS public.metadata_queue_send(JSONB, INTEGER);

-- pgmq kuyrukları (varsa — pgmq.drop_queue mevcutsa)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'drop_queue' AND pronamespace = 'pgmq'::regnamespace) THEN
    PERFORM pgmq.drop_queue('export_processing');
    PERFORM pgmq.drop_queue('metadata_enrichment_queue');
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pgmq kuyruk drop atlandı: %', SQLERRM;
END $$;

-- enrichment_checkpoints artık kullanılmıyor (cursor yerine genres IS NULL filtresi)
DROP TABLE IF EXISTS enrichment_checkpoints;
```

> İmplementer notu: Bu migration'ı uygulamadan ÖNCE Task 12 (frontend pgmq kaldırma) canlıda
> olmalı, yoksa upload route 404 alır. Sıralama kritik.

- [ ] **Step 2: Uygula** (MCP `apply_migration`, name: `0013_drop_legacy_queues`)
- [ ] **Step 3: Doğrula** — `SELECT proname FROM pg_proc WHERE proname LIKE '%queue%';` → boş veya yalnızca pgmq iç fonksiyonları.
- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0013_drop_legacy_queues.sql
git commit -m "chore(db): pgmq kuyrukları + checkpoints + queue RPC'leri kaldırıldı"
```

---

## Doğrulama (tüm task'lar bitince)

- [ ] `cd worker && python -m pytest -v` → tüm testler PASS
- [ ] `cd worker && python -c "import app.cron.export, app.cron.enrichment, app.health"` → hata yok
- [ ] `npm run lint && npm run type-check` → 0 error
- [ ] MCP `get_advisors` (security + performance) → yeni tablolarda RLS uyarısı yok
- [ ] Manuel: bir Spotify ZIP yükle → export cron çalışır → play_events dolar (raw_* yok) → genre cron genre yazar
