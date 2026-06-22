# Task A6 Report — Wire system logger into error paths

**Status:** DONE  
**Commit:** 3d9869c  
**Date:** 2026-06-17

## Files Changed

### `src/app/api/export/upload/route.ts`
- Added `import { systemLog } from '@/lib/logging/system-logger'`
- Added `void systemLog(...)` after `[DB INSERT ERROR]` check (`errorCode: EXPORT_JOB_INSERT_FAILED`, severity: `error`)
- Added `void systemLog(...)` after `[STORAGE UPLOAD ERROR]` check (`errorCode: EXPORT_UPLOAD_FAILED`, severity: `error`, includes `relatedId`)
- Added `void systemLog(...)` after `[RPC QUEUE ERROR]` check (`errorCode: EXPORT_QUEUE_SEND_FAILED`, severity: `critical`, includes `relatedId`)
- All existing `console.error` calls preserved; logger calls use `void` (fire-and-forget)

### `worker/app/jobs/process_export.py`
- Added `log_event(operation="process_export", severity="critical", ...)` call inside the top-level `except Exception` block, before the `export_jobs` failure update
- Wrapped in its own `try/except` so a logger failure cannot mask the original exception

### `worker/app/services/ytmusic.py`
- Added `log_event(operation="ytmusic_api_call", platform="yt_music", severity="error", ...)` in the `else: raise` branch of `_yt_call`
- Wrapped in `try/except` to ensure the original exception is always re-raised

## Test Results

- **TypeScript type-check:** PASS (0 errors)
- **JS/TS tests (vitest):** 56/56 passed across 12 test files
- **Python tests (pytest):** 61/61 passed (includes `test_system_logger.py`)

## Concerns

None. The `void systemLog(...)` pattern is correct for fire-and-forget; TypeScript does not warn on it. The CRLF warning from git on `ytmusic.py` is cosmetic (Windows line endings) and does not affect functionality.
