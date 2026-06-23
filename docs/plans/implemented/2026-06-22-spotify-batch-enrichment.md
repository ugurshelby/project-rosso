# Spotify Batch Enrichment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace per-track Spotify `/search` lookup with batch `GET /v1/tracks?ids=` so export processing stops blowing the Dev-Mode quota, and backfill `play_events.track_id` from the already-present `spotify_track_uri`.

**Architecture:** A new isolated `spotify_batch.py` service fetches metadata for unique Spotify IDs in 50-id groups (reusing the existing token/retry/circuit-breaker from `spotify_lookup.py`). `process_export` collects unique IDs from `spotify_track_uri`, upserts the returned tracks, then calls a new set-based backfill RPC to link events. The dead `/search` code is removed.

**Tech Stack:** Python 3.13, httpx, supabase-py, pytest. Postgres (Supabase) migrations.

## Global Constraints

- TypeScript/Python strict typing — no `any`/untyped; full type hints on params and returns.
- DB changes only via migration files under `supabase/migrations/` (project rules §2).
- `track_id` stays nullable; unmatched events are never deleted (project rules §3).
- One platform failure must not crash the job — fail-safe / graceful degradation (project rules §2).
- Worker tests run via `./venv/Scripts/python.exe -m pytest` from `worker/`.
- Commit messages end with: `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.
- Reuse existing helpers — do NOT duplicate token/retry logic.

## File Structure

- Create `worker/app/services/spotify_batch.py` — batch `/tracks?ids=` fetch, returns `{spotify_id: metadata}`. Pure I/O, no DB.
- Create `worker/tests/test_spotify_batch.py` — unit tests for the batch service.
- Create `supabase/migrations/0013_backfill_play_events_track_ids.sql` — backfill RPC.
- Modify `worker/app/jobs/process_export.py` — swap `/search` loop for batch + upsert + backfill RPC.
- Modify `worker/app/services/spotify_lookup.py` — delete `search_track`, `lookup_and_upsert` (keep token/retry/`upsert_track`/`SpotifyQuotaExhausted`).
- Modify `worker/tests/test_spotify_lookup.py` — remove tests for deleted functions.

---

### Task 1: `spotify_batch.get_tracks_by_ids` — batch metadata fetch

**Files:**
- Create: `worker/app/services/spotify_batch.py`
- Test: `worker/tests/test_spotify_batch.py`

**Interfaces:**
- Consumes (from `app.services.spotify_lookup`): `_get_access_token(client_id: str, client_secret: str, http_client) -> str | None`, `_with_retry(fn) -> Any`, `SpotifyQuotaExhausted`.
- Produces: `get_tracks_by_ids(spotify_ids: list[str], client_id: str, client_secret: str, http_client) -> dict[str, dict[str, Any]]` returning `{spotify_id: {"spotify_id", "isrc", "title", "artists", "duration_ms", "album"}}`. On `SpotifyQuotaExhausted` mid-run, returns whatever was collected so far (circuit-breaker).

- [ ] **Step 1: Write the failing tests**

```python
# worker/tests/test_spotify_batch.py
"""Spotify batch /tracks?ids= servisi testleri (I/O'suz)."""
from unittest.mock import MagicMock, patch
import pytest

from app.services.spotify_batch import get_tracks_by_ids, _chunk_ids


def _track_obj(tid: str, isrc: str = "USRC1700001") -> dict:
    return {
        "id": tid,
        "name": "Test Track",
        "external_ids": {"isrc": isrc},
        "artists": [{"name": "Artist A"}],
        "duration_ms": 180000,
        "album": {"name": "Test Album"},
    }


def _mock_http_tracks(tracks: list[dict]) -> MagicMock:
    http = MagicMock()
    resp = MagicMock()
    resp.json.return_value = {"tracks": tracks}
    resp.raise_for_status = MagicMock()
    http.get.return_value = resp
    return http


def test_chunk_ids_groups_by_50():
    ids = [str(i) for i in range(120)]
    chunks = list(_chunk_ids(ids, 50))
    assert [len(c) for c in chunks] == [50, 50, 20]


def test_get_tracks_by_ids_returns_metadata_keyed_by_id():
    http = _mock_http_tracks([_track_obj("abc"), _track_obj("def")])
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    out = get_tracks_by_ids(["abc", "def"], "cid", "csec", http)

    assert set(out.keys()) == {"abc", "def"}
    assert out["abc"]["isrc"] == "USRC1700001"
    assert out["abc"]["artists"] == ["Artist A"]
    assert out["abc"]["spotify_id"] == "abc"


def test_get_tracks_by_ids_skips_null_entries():
    # Spotify returns null for unknown ids
    http = _mock_http_tracks([_track_obj("abc"), None])
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    out = get_tracks_by_ids(["abc", "bad"], "cid", "csec", http)
    assert set(out.keys()) == {"abc"}


def test_get_tracks_by_ids_returns_partial_on_quota_exhausted():
    from app.services.spotify_lookup import SpotifyQuotaExhausted
    import app.services.spotify_lookup as mod
    mod._token_cache["access_token"] = "fake-token"
    mod._token_cache["expires_at"] = 9999999999.0

    ok = MagicMock()
    ok.json.return_value = {"tracks": [_track_obj("a1")]}
    ok.raise_for_status = MagicMock()

    http = MagicMock()
    # first 50-group succeeds, second raises quota exhausted
    http.get.side_effect = [ok, SpotifyQuotaExhausted("cap")]

    ids = [f"a{i}" for i in range(60)]  # 2 groups
    out = get_tracks_by_ids(ids, "cid", "csec", http)

    assert "a1" in out  # first group collected
    # second group dropped, no crash


def test_get_tracks_by_ids_empty_input_returns_empty():
    http = MagicMock()
    out = get_tracks_by_ids([], "cid", "csec", http)
    assert out == {}
    http.get.assert_not_called()
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `./venv/Scripts/python.exe -m pytest tests/test_spotify_batch.py -q`
Expected: FAIL with `ModuleNotFoundError: No module named 'app.services.spotify_batch'`

- [ ] **Step 3: Write minimal implementation**

```python
# worker/app/services/spotify_batch.py
"""Spotify batch track lookup — GET /v1/tracks?ids= (50'li gruplar).

Spotify export'unda her event'in spotify_track_uri'si var → ID zaten biliniyor.
/search yerine bu batch endpoint kullanılır: 1463 eşsiz track ≈ 30 istek.
Token/retry/circuit-breaker spotify_lookup'tan yeniden kullanılır (DRY).
"""
from __future__ import annotations

import logging
from typing import Any, Iterator

from app.services.spotify_lookup import (
    _get_access_token,
    _with_retry,
    SpotifyQuotaExhausted,
)

logger = logging.getLogger("rosso.worker.spotify_batch")

_TRACKS_BATCH_SIZE = 50  # Spotify /tracks?ids= maksimum 50 ID kabul eder


def _chunk_ids(ids: list[str], size: int) -> Iterator[list[str]]:
    """ID listesini `size` boyutlu gruplara böl."""
    for i in range(0, len(ids), size):
        yield ids[i : i + size]


def _track_to_metadata(item: dict[str, Any]) -> dict[str, Any]:
    """Spotify /tracks öğesini tracks tablosu metadata'sına dönüştür."""
    isrc: str | None = (item.get("external_ids") or {}).get("isrc")
    return {
        "spotify_id": item["id"],
        "isrc": isrc,
        "title": item["name"],
        "artists": [a["name"] for a in item.get("artists", [])],
        "duration_ms": item.get("duration_ms"),
        "album": (item.get("album") or {}).get("name"),
    }


def get_tracks_by_ids(
    spotify_ids: list[str],
    client_id: str,
    client_secret: str,
    http_client: Any,
) -> dict[str, dict[str, Any]]:
    """Eşsiz Spotify ID'lerini 50'li gruplarla /tracks?ids= ile çek.

    Dönüş: {spotify_id: metadata}. Kota tükenirse (SpotifyQuotaExhausted) o ana
    dek toplanan sonuç döndürülür — kalan gruplar atlanır (circuit-breaker).
    """
    if not spotify_ids:
        return {}

    token = _get_access_token(client_id, client_secret, http_client)
    if not token:
        logger.warning("Spotify token alınamadı — batch lookup atlanıyor")
        return {}

    results: dict[str, dict[str, Any]] = {}

    for group in _chunk_ids(spotify_ids, _TRACKS_BATCH_SIZE):
        def _do_get() -> Any:
            resp = http_client.get(
                "https://api.spotify.com/v1/tracks",
                headers={"Authorization": f"Bearer {token}"},
                params={"ids": ",".join(group), "market": "US"},
                timeout=10,
            )
            resp.raise_for_status()
            return resp

        try:
            resp = _with_retry(_do_get)
        except SpotifyQuotaExhausted:
            logger.warning(
                "Spotify kotası tükendi — batch durdu, %d track toplandı", len(results)
            )
            break
        if resp is None:
            continue
        for item in resp.json().get("tracks", []):
            if not item:
                continue  # Spotify bilinmeyen ID'leri null döndürür
            meta = _track_to_metadata(item)
            results[meta["spotify_id"]] = meta

    return results
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `./venv/Scripts/python.exe -m pytest tests/test_spotify_batch.py -q`
Expected: PASS (5 passed)

- [ ] **Step 5: Commit**

```bash
git add worker/app/services/spotify_batch.py worker/tests/test_spotify_batch.py
git commit -m "feat(worker): spotify_batch.get_tracks_by_ids (batch /tracks?ids=)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: Backfill RPC migration

**Files:**
- Create: `supabase/migrations/0013_backfill_play_events_track_ids.sql`
- Apply via `mcp__supabase__apply_migration` (name: `0013_backfill_play_events_track_ids`).

**Interfaces:**
- Produces: Postgres function `public.backfill_play_events_track_ids(p_user_id uuid) returns integer` — links `play_events.track_id` to `tracks.id` where `tracks.spotify_id = split_part(play_events.spotify_track_uri, ':', 3)`, scoped to the user and only NULL track_ids. Returns count updated. Worker calls via `client.rpc("backfill_play_events_track_ids", {"p_user_id": user_id}).execute()`.

- [ ] **Step 1: Write the migration file**

```sql
-- supabase/migrations/0013_backfill_play_events_track_ids.sql
-- ── Backfill play_events.track_id from spotify_track_uri (2026-06-22) ──────────
-- Spotify export event'lerinin %99.8'i spotify_track_uri taşır
-- (örn. spotify:track:6DXLO8...). Batch /tracks?ids= tracks tablosunu doldurduktan
-- sonra bu set-based UPDATE event'leri track'lere bağlar. /search'e gerek kalmaz.

CREATE OR REPLACE FUNCTION public.backfill_play_events_track_ids(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.play_events pe
  SET track_id = t.id
  FROM public.tracks t
  WHERE pe.user_id = p_user_id
    AND pe.track_id IS NULL
    AND pe.spotify_track_uri IS NOT NULL
    AND t.spotify_id = split_part(pe.spotify_track_uri, ':', 3);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- Yalnızca worker (service_role) çağırır — anon/authenticated/PUBLIC erişemez.
REVOKE EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.backfill_play_events_track_ids(uuid) TO service_role;
```

- [ ] **Step 2: Apply the migration**

Use `mcp__supabase__apply_migration` with name `0013_backfill_play_events_track_ids` and the SQL body above (without the comment header is fine; keep the function + grants).

- [ ] **Step 3: Verify the function exists with correct grants**

Run via `mcp__supabase__execute_sql`:
```sql
SELECT p.proname,
  (SELECT string_agg(DISTINCT g.grantee, ', ' ORDER BY g.grantee)
   FROM information_schema.routine_privileges g
   WHERE g.specific_schema='public' AND g.routine_name=p.proname
     AND g.privilege_type='EXECUTE') AS grantees
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.proname='backfill_play_events_track_ids';
```
Expected: `grantees` = `postgres, service_role` (no anon/authenticated/PUBLIC).

- [ ] **Step 4: Verify behavior with a smoke test**

Run via `mcp__supabase__execute_sql` (read-only check that the function runs without error against current data — current user has events but tracks is empty, so expect 0):
```sql
SELECT public.backfill_play_events_track_ids(
  (SELECT id FROM auth.users LIMIT 1)
) AS updated;
```
Expected: returns an integer (0 while tracks empty). No error.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/0013_backfill_play_events_track_ids.sql
git commit -m "feat(db): backfill_play_events_track_ids RPC (migration 0013)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: Wire batch + backfill into `process_export`, remove `/search` loop

**Files:**
- Modify: `worker/app/jobs/process_export.py` (import block ~209-214; lookup loop ~307-360; `_lookup_cache`/circuit init ~237-246)

**Interfaces:**
- Consumes: `get_tracks_by_ids(...)` (Task 1), `upsert_track(track_data, supabase_client)` (existing in `spotify_lookup`), `backfill_play_events_track_ids` RPC (Task 2), `_spotify_id_from_uri(uri)` (existing in `app.matching.matcher`).
- Produces: same `process_export(message)` signature; `matched_events` now reflects backfill count.

- [ ] **Step 1: Replace the import block**

Find (around lines 209-214):
```python
    import os as _os
    import httpx
    from app.services.spotify_lookup import (
        lookup_and_upsert as _spotify_lookup,
        SpotifyQuotaExhausted,
    )
```
Replace with:
```python
    import os as _os
    import httpx
    from app.services.spotify_batch import get_tracks_by_ids
    from app.services.spotify_lookup import upsert_track
    from app.matching.matcher import _spotify_id_from_uri
```

- [ ] **Step 2: Remove the per-track lookup cache + circuit flag init**

Find (around lines 237-246):
```python
    # Job içi lookup cache: (track_name, artist) → track_id veya None
    # Aynı kombinasyonu tekrar API'ye sormayı önler (rate limit koruması)
    _lookup_cache: dict[tuple[str, str], str | None] = {}

    # Circuit breaker: Spotify kotası bir kez tükendiğinde (cap'i aşan 429),
    # bu job boyunca lookup'ı tamamen bırak. Aksi halde kalan binlerce track için
    # boşuna istek atılır → HTTP/2 bağlantı çöküşü (last_stream_id) + log spam.
    _spotify_circuit_open = False
```
Delete this entire block (batch flow does not need a per-track cache; the circuit-breaker now lives inside `get_tracks_by_ids`).

- [ ] **Step 3: Replace the batch-processing loop body**

Find the whole `for batch in chunked(rows, settings.batch_size):` loop (around lines 307-376) where each row does `match_track` → `/search` lookup → `play_events.insert`. Replace the **per-row Spotify lookup** (the `elif _spotify_enabled and not _spotify_circuit_open ...` block, ~lines 327-360) so the loop ONLY does local matching + insert. The new body of the inner `for row in batch:` becomes:

```python
            for row in batch:
                result = match_track(
                    {
                        "spotify_track_uri": row.get("spotify_track_uri"),
                        "raw_track_name": row.get("raw_track_name"),
                        "raw_artist_name": row.get("raw_artist_name"),
                    },
                    repo,
                )
                # Yerel katalogda bulunduysa bağla; bulunamazsa track_id=None bırak.
                # Spotify eşleştirmesi artık batch + backfill ile job sonunda yapılır.
                row["track_id"] = result.track_id if result.track_id else None
                if result.track_id:
                    matched += 1
                if row.get("skipped"):
                    skipped += 1
```

Keep the existing `client.table("play_events").insert(batch)` + progress update + heartbeat lines that follow.

- [ ] **Step 4: Add batch enrichment + backfill AFTER the loop, BEFORE `_cleanup_storage`**

Find (around line 378, right after the `for batch ...` loop ends and before `# İşlenen ZIP'i Storage'dan sil`):
```python
        # İşlenen ZIP'i Storage'dan sil (ham kişisel veri tutulmaz)
        _cleanup_storage(client, settings.export_bucket, path)
```
Insert BEFORE it:
```python
        # ── Spotify batch enrichment (G.2 yeni): URI'lerden eşsiz ID → /tracks?ids= ──
        if _spotify_enabled:
            unique_ids: list[str] = []
            seen: set[str] = set()
            for r in rows:
                sid = _spotify_id_from_uri(r.get("spotify_track_uri"))
                if sid and sid not in seen:
                    seen.add(sid)
                    unique_ids.append(sid)

            if unique_ids:
                logger.info("Spotify batch: %d eşsiz track çekiliyor", len(unique_ids))
                fetched = get_tracks_by_ids(
                    unique_ids,
                    settings.spotify_client_id,
                    settings.spotify_client_secret,
                    _http,
                )
                for meta in fetched.values():
                    upsert_track(meta, client)

                # Set-based backfill: play_events.track_id'leri yeni track'lere bağla
                try:
                    res = client.rpc(
                        "backfill_play_events_track_ids", {"p_user_id": user_id}
                    ).execute()
                    backfilled = res.data if isinstance(res.data, int) else 0
                    matched += backfilled or 0
                    logger.info("Backfill: %s event track'e bağlandı", backfilled)
                except Exception:  # noqa: BLE001
                    logger.warning("Backfill RPC başarısız (job=%s)", job_id)

```

- [ ] **Step 5: Run the full worker suite**

Run: `./venv/Scripts/python.exe -m pytest -q`
Expected: existing tests still pass EXCEPT the now-broken `test_spotify_lookup.py` tests that reference `search_track`/`lookup_and_upsert` (fixed in Task 4). If only those fail, proceed to Task 4. Note: `process_export` is I/O-heavy and not unit-tested directly; the batch logic is covered by Task 1 + the live verification in Task 5.

- [ ] **Step 6: Commit**

```bash
git add worker/app/jobs/process_export.py
git commit -m "feat(worker): batch /tracks?ids= + backfill in process_export, drop /search loop

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: Delete dead `/search` code + its tests

**Files:**
- Modify: `worker/app/services/spotify_lookup.py` (delete `search_track` ~112-163, `lookup_and_upsert` ~196-end)
- Modify: `worker/tests/test_spotify_lookup.py` (delete tests calling those functions)

**Interfaces:**
- Keeps: `_get_access_token`, `_with_retry`, `SpotifyQuotaExhausted`, `_MAX_RETRY_AFTER`, `upsert_track`. Removes: `search_track`, `lookup_and_upsert`.

- [ ] **Step 1: Delete `search_track` and `lookup_and_upsert` from `spotify_lookup.py`**

Remove the entire `def search_track(...)` function (from line ~112 `def search_track(` through its `return None` at ~163) and the entire `def lookup_and_upsert(...)` function (from `def lookup_and_upsert(` ~196 to end of file). Leave `upsert_track`, the retry/token helpers, and `SpotifyQuotaExhausted` intact. Remove the now-unused `import base64`? — keep it; `_get_access_token` uses it. Verify no other references:

Run: `grep -rn "search_track\|lookup_and_upsert" worker/app/`
Expected: no matches in `app/` (only possibly in tests, handled next).

- [ ] **Step 2: Delete the obsolete tests in `test_spotify_lookup.py`**

Remove these test functions (they call deleted symbols):
- `test_search_track_returns_metadata`
- `test_search_track_returns_none_when_no_results`
- `test_search_track_returns_none_on_http_error`
- `test_lookup_and_upsert_full_pipeline`
- `test_lookup_and_upsert_returns_none_when_search_fails`
- `test_lookup_raises_quota_exhausted_on_over_cap_429`
- `test_lookup_returns_none_on_normal_not_found`

Also remove `search_track` and `lookup_and_upsert` from the top-of-file import:
```python
from app.services.spotify_lookup import (
    search_track,        # DELETE
    upsert_track,
    lookup_and_upsert,   # DELETE
    _with_retry,
)
```
becomes:
```python
from app.services.spotify_lookup import (
    upsert_track,
    _with_retry,
)
```
KEEP all `_with_retry` / cap tests (`test_retry_*`, `test_retry_after_*`) and `upsert_track` tests — those exercise retained code.

- [ ] **Step 3: Run the full worker suite**

Run: `./venv/Scripts/python.exe -m pytest -q`
Expected: PASS (no failures, no import errors). Count drops by the 7 removed tests + adds the 5 batch tests.

- [ ] **Step 4: Commit**

```bash
git add worker/app/services/spotify_lookup.py worker/tests/test_spotify_lookup.py
git commit -m "refactor(worker): remove dead Spotify /search lookup code

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: Live verification (real ZIP)

**Files:** none (manual/runtime verification).

**Interfaces:** none.

- [ ] **Step 1: Confirm worker deploy carries the new code**

After pushing, confirm Railway redeployed (worker logs show "Worker döngüleri başlatıldı" with a new deployment id). The user performs the push + re-upload of the Spotify ZIP via the app.

- [ ] **Step 2: Watch the job to completion**

Via `mcp__supabase__execute_sql`, poll:
```sql
SELECT status, total_events, processed_events, matched_events, skipped_events,
       error_count, error_message,
       (SELECT count(*) FROM public.tracks) AS tracks,
       (SELECT count(*) FROM public.play_events WHERE track_id IS NOT NULL) AS linked
FROM public.export_jobs ORDER BY created_at DESC LIMIT 1;
```
Expected on success: `status=completed`, `tracks > 0` (~1400s for the sample ZIP), `matched_events > 0`, `linked > 0`, `error_message` null. Spotify request count stays tiny (~30), so no 429 storm.

- [ ] **Step 3: Spot-check a linked event**

```sql
SELECT pe.spotify_track_uri, t.spotify_id, t.title, t.isrc
FROM public.play_events pe JOIN public.tracks t ON t.id = pe.track_id
LIMIT 5;
```
Expected: `split_part(spotify_track_uri,':',3) = spotify_id` for each row (backfill correctness).

- [ ] **Step 4: Update the daily log**

Append results (tracks count, matched_events, request count, any quota behavior) to `logs/2026-06-22.md`, then commit.

---

## Notes

- Genre enrichment is unchanged — `metadata_enrichment.py` (Apple Music ISRC batch) already fills `genres` for tracks with NULL genres in the background.
- The circuit-breaker lives in `get_tracks_by_ids` now; if Spotify quota is still exhausted from prior testing, the batch returns partial/empty, events stay `track_id=None`, and the job still completes (no crash). Re-running after quota resets backfills them.
