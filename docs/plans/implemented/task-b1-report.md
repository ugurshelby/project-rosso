# Task B1 Report — process_export.py Bug Fixes

**Status:** DONE
**Commit:** e5ea0ef
**Branch:** feature/phase-5
**Date:** 2026-06-17

---

## Bug 1: ijson Import Fix

**File:** `worker/app/jobs/process_export.py`, line 83

**Before:**
```python
import json  # geç import — test ortamı ijson gerektirmesin
```

**After:**
```python
import ijson  # geç import — test ortamı ijson gerektirmesin
```

The function `_iter_streaming_events` called `ijson.items(fp, "item")` but imported `json` instead of `ijson`. This caused a `NameError: name 'ijson' is not defined` at runtime whenever the function was invoked.

---

## Bug 2: datetime String Fix

**File:** `worker/app/jobs/process_export.py`, lines 112–114 and 164–166

**Before:**
```python
{"status": "processing", "started_at": "now()"}
# ...
{"status": "completed", "completed_at": "now()"}
```

**After:**
```python
{"status": "processing", "started_at": datetime.now(timezone.utc).isoformat()}
# ...
{"status": "completed", "completed_at": datetime.now(timezone.utc).isoformat()}
```

Added `from datetime import datetime, timezone` as a local import at the top of `process_export()`.

Supabase/PostgREST does not evaluate `"now()"` as a SQL function — it is sent as a literal string to a `TIMESTAMPTZ` column, causing a type error or silent failure. Python's `datetime.now(timezone.utc).isoformat()` produces a valid ISO 8601 timestamp string (e.g. `2026-06-17T10:23:45.123456+00:00`) that PostgREST correctly coerces to `TIMESTAMPTZ`.

---

## ijson Dependency

`ijson>=3.3` was already declared in `worker/pyproject.toml` and `ijson-3.5.0` was already installed in the venv. No changes needed.

---

## Test Results

```
tests/test_process_export.py  10/10 passed
Full suite: 61/61 passed, 1 warning (deprecation in starlette testclient, unrelated)
Runtime: 4.33s
```

---

## Concerns

None. Both fixes are minimal and surgical. The lazy import pattern (`import ijson` inside the function body) is preserved — only the module name was corrected.
