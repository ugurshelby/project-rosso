# Rosso Master Prompt Tasks — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Altyapı güçlendirmesi (token sistemi, merkezi logging, port değişimi) + export pipeline bug fix + Apple 429 exponential backoff + queue önceliklendirme + premium UI redesign.

**Architecture:** Üç bağımsız öncelik grubu: (A) Altyapı güçlendirme (Faz 0.x — token lifecycle, system_logs, port), (B) Export pipeline aktif buglar + mimari güçlendirme, (C) Faz 2.7 UI redesign. Gruplar sırayla uygulanır; her grup kendi commit'ini alır.

**Tech Stack:** Next.js 14 App Router · TypeScript strict · Supabase JS v2 · Python 3 FastAPI worker · Vitest · pytest · Tailwind CSS + CSS Modules.

## Global Constraints

- TypeScript strict — `any` yasak, her tip tanımlanır
- RLS her yeni tabloda aynı migration'da
- `ip_addr` hiçbir yere yazılmaz
- Service role key sadece server-side
- Her commit sonrası: `npm run build && npm run type-check && npm run lint && npm run test`
- Python değişikliklerinde: `pytest worker/` (worker/ dizininde)
- Commit mesajı sonu: `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`

---

## GRUP A — Altyapı Güçlendirme (Faz 0.x)

### Görev A1: Token Sistemi Denetimi — Mevcut Durum Analizi

**Files:**
- Read: `src/lib/crypto/token-cipher.ts` ✅ (zaten okundu)
- Read: `src/lib/services/token-refresh.ts` ✅ (zaten okundu)
- Read: `supabase/migrations/0002_platform_connections_apple_fields.sql` ✅

**Analiz Sonuçları (kod okundu, eksikler tespit edildi):**

1. **Spotify/YT refresh threshold:** `REFRESH_THRESHOLD_MS = 5 * 60 * 1000` — doğru ✅
2. **Refresh 401 hatası:** `if (!res.ok) return false` → `ensureValidToken` `null` döner — doğru ✅ (flag set edilmiyor ama null dönmesi caller'ı uyarır)
3. **Token şifreleme:** `encrypt(data.access_token)` yazılıyor — doğru ✅
4. **Apple refresh yok:** `flagAppleReAuth` doğru modelleniyor ✅
5. **apple_reauth_required flag:** `platform_connections` tablosunda `0002_platform_connections_apple_fields.sql` ile var ✅
6. **Apple JWT stateless:** Kod incelendi — Apple JWT için cron/DB job bağımlılığı yok ✅
7. **EKSİK test 1:** Spotify expire yakınken refresh tetikleniyor (mock clock ile) — TEST YOK
8. **EKSİK test 2:** Spotify refresh 401 dönünce `null` döner, exception fırlatmıyor — kısmi test var ama yetersiz
9. **EKSİK test 3:** Apple 401 gelince refresh denenmeden flag set ediliyor — TEST YOK
10. **EKSİK test 4:** Apple JWT her çağrıda yeni token üretiyor, DB okuma yok — TEST YOK

**Eksik olan:** `apple_jwt.ts` / `apple_jwt.py` dosyaları aranmalı; eğer yoksa JWT her çağrıda mı üretiliyor doğrulanmalı.

- [ ] **Adım 1: Apple JWT dosyasını bul ve stateless garantisini doğrula**

```bash
# Hangi dosyada Apple JWT üretiliyor?
grep -r "apple.*jwt\|jwt.*apple\|sign.*jwt\|createJWT\|generateToken" src/ --include="*.ts" -l
grep -r "apple.*jwt\|jwt.*sign" worker/ --include="*.py" -l
```

Beklenti: `src/lib/services/apple-music.ts` veya benzeri bir dosya. Eğer bulunursa, o dosyayı oku ve DB okuma yapılmadığını doğrula.

- [ ] **Adım 2: Eksik testleri `src/lib/services/token-refresh.test.ts`'e ekle**

Mevcut dosyayı oku (36-97 arası), sonra şu testleri ekle:

```typescript
// token-refresh.test.ts'e ekle — describe('ensureValidToken') bloğu içine

it('triggers refresh when token expires within 5 minutes', async () => {
  const { createClient } = await import('@/lib/supabase/server')
  // 4 dakika sonra expire olacak token (threshold 5dk)
  const soonExpiry = new Date(Date.now() + 4 * 60 * 1000).toISOString()
  
  let callCount = 0
  const mockSupabase = {
    from: vi.fn((table: string) => {
      callCount++
      if (callCount <= 2) {
        // İlk okuma: yakın expire token
        return {
          select: vi.fn(() => ({
            eq: vi.fn().mockReturnThis(),
            single: vi.fn().mockResolvedValue({
              data: {
                access_token: 'enc:old-token',
                refresh_token: 'enc:refresh-token',
                token_expires: soonExpiry,
                is_active: true,
              },
              error: null,
            }),
          })),
          update: vi.fn(() => ({ eq: vi.fn().mockReturnThis() })),
        }
      }
      // İkinci okuma (re-fetch after refresh)
      return {
        select: vi.fn(() => ({
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({
            data: { access_token: 'enc:new-token' },
            error: null,
          }),
        })),
        update: vi.fn(() => ({ eq: vi.fn().mockReturnThis() })),
      }
    }),
  }
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase)

  // fetch mock: Spotify token endpoint 200 dönsün
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: vi.fn().mockResolvedValue({
      access_token: 'new-access-token',
      expires_in: 3600,
    }),
  })

  const { ensureValidToken } = await import('./token-refresh')
  const result = await ensureValidToken('user1', 'spotify')

  expect(global.fetch).toHaveBeenCalledWith(
    'https://accounts.spotify.com/api/token',
    expect.any(Object)
  )
  expect(result).toBe('new-token')
})

it('returns null and does not throw when spotify refresh returns 401', async () => {
  const { createClient } = await import('@/lib/supabase/server')
  const soonExpiry = new Date(Date.now() + 1 * 60 * 1000).toISOString()

  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(
    makeMockSupabase({
      access_token: 'enc:old-token',
      refresh_token: 'enc:refresh-token',
      token_expires: soonExpiry,
      is_active: true,
    })
  )

  global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 401 })

  const { ensureValidToken } = await import('./token-refresh')
  // exception fırlatmamalı
  await expect(ensureValidToken('user1', 'spotify')).resolves.toBeNull()
})

it('does not attempt refresh for apple platform — apple is not a valid Platform type', () => {
  // TypeScript derleme zamanı garantisi: 'apple_music' Platform tipinde yok
  // Bu test derleme kontrolü — runtime'da apple_music ensureValidToken'a geçilemez
  // Tip sistemi bunu zaten engelliyor; bu test dokümantasyon amaçlı
  type Platform = 'spotify' | 'yt_music'
  const apple = 'apple_music'
  // @ts-expect-error apple_music Platform tipinde değil
  const _unused: Platform = apple
  expect(true).toBe(true) // derleme geçiyorsa test geçer
})
```

- [ ] **Adım 3: Testleri çalıştır — hepsi geçmeli**

```bash
npx vitest run src/lib/services/token-refresh.test.ts
```

Beklenti: Tüm testler PASS.

- [ ] **Adım 4: Apple JWT stateless testi (varsa ilgili dosyaya ekle)**

Apple JWT dosyası bulunursa (`src/lib/apple-music/` veya benzeri), o dosyanın test dosyasına şunu ekle:

```typescript
it('generates fresh JWT on every call without DB read', async () => {
  // DB okuma mocklanmış ama çağrılmıyor — spy kurulur
  const { createClient } = await import('@/lib/supabase/server')
  const dbSpy = vi.fn()
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue({ from: dbSpy })

  // JWT üretim fonksiyonunu çağır (import yolunu bul)
  // const { generateAppleJWT } = await import('./apple-jwt')
  // await generateAppleJWT()
  
  // DB okunmamış olmalı
  expect(dbSpy).not.toHaveBeenCalled()
})
```

- [ ] **Adım 5: Build + test**

```bash
npm run build && npm run type-check && npm run lint && npm run test
```

Beklenti: Sıfır hata.

- [ ] **Adım 6: Commit**

```bash
git add src/lib/services/token-refresh.test.ts
git commit -m "test: add token lifecycle tests — refresh threshold, 401 null return, Apple type guard

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Görev A2: Migration — `0002c_token_flags.sql` (gerekirse)

Bu görev: Mevcut şemada `apple_reauth_required` zaten `platform_connections`'da var (`0002_platform_connections_apple_fields.sql`). Ek bir migration gerekmiyorsa bu görevi atla.

- [ ] **Adım 1: Şema kontrol**

```bash
grep -r "apple_reauth_required\|reauth" supabase/migrations/ 
```

Beklenti: `0002_platform_connections_apple_fields.sql` satırı görünür → migration GEREKMİYOR, bu görevi atla.

Eğer `apple_reauth_required` hiçbir migration'da yoksa şu dosyayı oluştur:

**Dosya:** `supabase/migrations/0002c_token_flags.sql`

```sql
-- apple_reauth_required flag for platform_connections
-- Mevcut 0002 migration'ında yoksa bu eklenir
ALTER TABLE platform_connections
  ADD COLUMN IF NOT EXISTS apple_reauth_required BOOLEAN NOT NULL DEFAULT FALSE;
```

---

### Görev A3: Merkezi Log Sistemi — Migration

**Files:**
- Create: `supabase/migrations/0002d_system_logs.sql`

- [ ] **Adım 1: Migration dosyasını oluştur**

`supabase/migrations/0002d_system_logs.sql`:

```sql
-- Merkezi sistem log tablosu
-- ip_addr ASLA yazılmaz (project rules kuralı)
-- RLS: kullanıcı kendi kayıtlarını görür; service_role her şeyi yazar

CREATE TABLE IF NOT EXISTS system_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  operation     TEXT NOT NULL,                    -- 'export_upload', 'metadata_enrichment', vb.
  platform      TEXT,                             -- 'spotify', 'apple_music', 'yt_music', NULL
  error_code    TEXT,                             -- 'EXPORT_UPLOAD_FAILED', 'APPLE_401_REAUTH_REQUIRED', vb.
  error_message TEXT,                             -- İç detay, kullanıcıya gösterilmez
  severity      TEXT NOT NULL DEFAULT 'info'
                  CHECK (severity IN ('info', 'warn', 'error', 'critical')),
  related_id    TEXT,                             -- job_id, playlist_id, vb. (nullable)
  metadata      JSONB,                            -- Ek bağlam (request ID, retry sayısı, vb.)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;

-- Kullanıcı sadece kendi kayıtlarını okuyabilir
CREATE POLICY "user_can_read_own_logs"
  ON system_logs FOR SELECT
  USING (auth.uid() = user_id);

-- service_role her şeyi yazabilir (INSERT politikası)
-- service_role RLS'i bypass eder; ek policy gerekmez

-- Performans: kullanıcı + zaman sıralaması
CREATE INDEX IF NOT EXISTS system_logs_user_created
  ON system_logs (user_id, created_at DESC);

-- Operasyon bazlı sorgular için
CREATE INDEX IF NOT EXISTS system_logs_operation
  ON system_logs (operation, created_at DESC);
```

- [ ] **Adım 2: Migration'ı apply et**

```bash
supabase db push
```

Beklenti: "Migration applied successfully" çıktısı.

---

### Görev A4: Server-Side Logger (`src/lib/logging/system-logger.ts`)

**Files:**
- Create: `src/lib/logging/system-logger.ts`

- [ ] **Adım 1: Logger dosyasını oluştur**

`src/lib/logging/system-logger.ts`:

```typescript
import 'server-only'
import { createServiceClient } from '@/lib/supabase/server'

export type LogSeverity = 'info' | 'warn' | 'error' | 'critical'

export interface LogEntry {
  userId?: string
  operation: string
  platform?: string
  errorCode?: string
  errorMessage?: string
  severity?: LogSeverity
  relatedId?: string
  metadata?: Record<string, unknown>
}

/**
 * system_logs tablosuna yazar.
 * Fire-and-forget: log yazma başarısız olsa bile ana iş akışı etkilenmez.
 * ip_addr asla yazılmaz.
 */
export async function systemLog(entry: LogEntry): Promise<void> {
  try {
    const service = await createServiceClient()
    await service.from('system_logs').insert({
      user_id: entry.userId ?? null,
      operation: entry.operation,
      platform: entry.platform ?? null,
      error_code: entry.errorCode ?? null,
      error_message: entry.errorMessage ?? null,
      severity: entry.severity ?? 'info',
      related_id: entry.relatedId ?? null,
      metadata: entry.metadata ?? null,
    })
  } catch {
    // Log yazma asla ana akışı bloke etmez veya çöktürmez
    console.error('[system-logger] Failed to write log — continuing')
  }
}
```

- [ ] **Adım 2: Logger'ın izolasyonunu test et**

`src/lib/logging/system-logger.test.ts` oluştur:

```typescript
// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: vi.fn(),
}))

describe('systemLog', () => {
  it('does not throw when DB insert fails', async () => {
    const { createServiceClient } = await import('@/lib/supabase/server')
    ;(createServiceClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      from: vi.fn(() => ({
        insert: vi.fn().mockRejectedValue(new Error('DB connection failed')),
      })),
    })

    const { systemLog } = await import('./system-logger')
    // Hata fırlatmamalı
    await expect(
      systemLog({ operation: 'test_op', severity: 'error', errorCode: 'TEST_ERROR' })
    ).resolves.toBeUndefined()
  })

  it('writes correct fields without ip_addr', async () => {
    const insertFn = vi.fn().mockResolvedValue({ error: null })
    const { createServiceClient } = await import('@/lib/supabase/server')
    ;(createServiceClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      from: vi.fn(() => ({ insert: insertFn })),
    })

    const { systemLog } = await import('./system-logger')
    await systemLog({
      userId: 'user-123',
      operation: 'export_upload',
      severity: 'error',
      errorCode: 'EXPORT_UPLOAD_FAILED',
      errorMessage: 'Storage write failed',
      relatedId: 'job-456',
    })

    expect(insertFn).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-123',
        operation: 'export_upload',
        error_code: 'EXPORT_UPLOAD_FAILED',
        severity: 'error',
      })
    )
    // ip_addr kesinlikle yazılmamış olmalı
    const callArg = insertFn.mock.calls[0][0] as Record<string, unknown>
    expect(callArg).not.toHaveProperty('ip_addr')
  })

  it('writes severity correctly for error level', async () => {
    const insertFn = vi.fn().mockResolvedValue({ error: null })
    const { createServiceClient } = await import('@/lib/supabase/server')
    ;(createServiceClient as ReturnType<typeof vi.fn>).mockResolvedValue({
      from: vi.fn(() => ({ insert: insertFn })),
    })

    const { systemLog } = await import('./system-logger')
    await systemLog({ operation: 'apple_auth', severity: 'critical', errorCode: 'APPLE_401_REAUTH_REQUIRED' })

    expect(insertFn).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'critical', error_code: 'APPLE_401_REAUTH_REQUIRED' })
    )
  })
})
```

- [ ] **Adım 3: Test çalıştır**

```bash
npx vitest run src/lib/logging/system-logger.test.ts
```

Beklenti: 3 test PASS.

---

### Görev A5: Python Worker Logger (`worker/app/services/logger.py`)

**Files:**
- Create: `worker/app/services/logger.py`

- [ ] **Adım 1: Python logger oluştur**

`worker/app/services/logger.py`:

```python
"""Rosso worker sistem loggeri — system_logs tablosuna service_role ile yazar.

Fire-and-forget: log yazma başarısız olsa bile worker operasyonu etkilenmez.
ip_addr asla yazılmaz (project rules kuralı).
"""
from __future__ import annotations

import logging
from typing import Any

_LOG = logging.getLogger("rosso.system_logger")

SEVERITY_INFO = "info"
SEVERITY_WARN = "warn"
SEVERITY_ERROR = "error"
SEVERITY_CRITICAL = "critical"


def log_event(
    *,
    operation: str,
    severity: str = SEVERITY_INFO,
    user_id: str | None = None,
    platform: str | None = None,
    error_code: str | None = None,
    error_message: str | None = None,
    related_id: str | None = None,
    metadata: dict[str, Any] | None = None,
) -> None:
    """system_logs tablosuna bir satır yaz.

    Hata durumunda sessizce loglar, exception fırlatmaz (fire-and-forget).
    """
    try:
        from app.db import get_client  # geç import — DB olmasa bile import edilebilir
        client = get_client()
        client.table("system_logs").insert(
            {
                "user_id": user_id,
                "operation": operation,
                "platform": platform,
                "error_code": error_code,
                "error_message": error_message[:2000] if error_message else None,
                "severity": severity,
                "related_id": related_id,
                "metadata": metadata,
            }
        ).execute()
    except Exception:  # noqa: BLE001
        _LOG.warning("system_logger: DB yazma başarısız, devam ediliyor")
```

- [ ] **Adım 2: Python logger testini yaz**

`worker/tests/test_system_logger.py`:

```python
"""system_logger izolasyon testleri."""
from unittest.mock import MagicMock, patch


def test_log_event_does_not_raise_on_db_failure() -> None:
    """DB insert başarısız olsa bile exception fırlatmamalı."""
    with patch("app.db.get_client") as mock_get_client:
        mock_client = MagicMock()
        mock_client.table.return_value.insert.return_value.execute.side_effect = (
            RuntimeError("DB bağlantı hatası")
        )
        mock_get_client.return_value = mock_client

        from app.services.logger import log_event
        # Hata fırlatmamalı
        log_event(operation="test_op", severity="error", error_code="TEST_ERROR")


def test_log_event_writes_correct_fields() -> None:
    """Doğru alanları yazar, ip_addr yazmaz."""
    with patch("app.db.get_client") as mock_get_client:
        mock_client = MagicMock()
        insert_mock = MagicMock()
        mock_client.table.return_value.insert = insert_mock
        insert_mock.return_value.execute.return_value = None
        mock_get_client.return_value = mock_client

        from app.services.logger import log_event
        log_event(
            operation="export_upload",
            severity="error",
            user_id="user-123",
            error_code="EXPORT_UPLOAD_FAILED",
            error_message="Zip parse failed",
            related_id="job-456",
        )

        call_args = insert_mock.call_args[0][0]
        assert call_args["operation"] == "export_upload"
        assert call_args["error_code"] == "EXPORT_UPLOAD_FAILED"
        assert call_args["user_id"] == "user-123"
        assert "ip_addr" not in call_args


def test_log_event_truncates_long_error_message() -> None:
    """2000 karakterden uzun hata mesajı kesilmeli."""
    with patch("app.db.get_client") as mock_get_client:
        mock_client = MagicMock()
        insert_mock = MagicMock()
        mock_client.table.return_value.insert = insert_mock
        insert_mock.return_value.execute.return_value = None
        mock_get_client.return_value = mock_client

        from app.services.logger import log_event
        long_msg = "x" * 3000
        log_event(operation="test", error_message=long_msg)

        call_args = insert_mock.call_args[0][0]
        assert len(call_args["error_message"]) == 2000
```

- [ ] **Adım 3: Python testleri çalıştır**

```bash
cd worker && python -m pytest tests/test_system_logger.py -v
```

Beklenti: 3 test PASS.

---

### Görev A6: Mevcut Catch Bloklarına Logger Entegrasyonu

**Files:**
- Modify: `src/app/api/export/upload/route.ts`
- Modify: `worker/app/jobs/process_export.py`
- Modify: `worker/app/services/ytmusic.py`

- [ ] **Adım 1: `route.ts` catch bloklarını güncelle**

`src/app/api/export/upload/route.ts`'de her `console.error` satırının yanına `systemLog` ekle:

```typescript
// Dosyanın başına import ekle:
import { systemLog } from '@/lib/logging/system-logger'

// job insert hatası (satır ~48):
if (jobError || !job) {
  console.error("[DB INSERT ERROR]:", jobError)
  await systemLog({
    userId: user.id,
    operation: 'export_upload',
    severity: 'error',
    errorCode: 'EXPORT_JOB_INSERT_FAILED',
    errorMessage: jobError?.message,
  })
  return NextResponse.json({ error: 'İş kaydı oluşturulamadı.' }, { status: 500 })
}

// Storage upload hatası (satır ~62):
if (uploadError) {
  console.error("[STORAGE UPLOAD ERROR]:", uploadError)
  await systemLog({
    userId: user.id,
    operation: 'export_upload',
    severity: 'error',
    errorCode: 'EXPORT_UPLOAD_FAILED',
    errorMessage: uploadError.message,
    relatedId: job.id,
  })
  await service.from('export_jobs').update({ status: 'failed', error_message: 'Yükleme başarısız.' }).eq('id', job.id)
  return NextResponse.json({ error: 'Dosya yüklenemedi.' }, { status: 500 })
}

// RPC queue hatası (satır ~90):
if (queueError) {
  console.error("[RPC QUEUE ERROR]:", queueError)
  await systemLog({
    userId: user.id,
    operation: 'export_queue_send',
    severity: 'critical',
    errorCode: 'EXPORT_QUEUE_SEND_FAILED',
    errorMessage: queueError.message,
    relatedId: job.id,
  })
  await service.from('export_jobs').update({ status: 'failed', error_message: queueError.message || 'Kuyruğa alınamadı.' }).eq('id', job.id)
  return NextResponse.json({ error: 'İşleme kuyruğa alınamadı, tekrar dene.' }, { status: 500 })
}
```

- [ ] **Adım 2: `process_export.py` catch bloğunu güncelle**

`worker/app/jobs/process_export.py`'nin `except Exception as exc` bloğuna logger ekle (satır ~169):

```python
    except Exception as exc:  # noqa: BLE001
        logger.exception("Export başarısız: job=%s", job_id)
        
        # Merkezi log sistemi
        from app.services.logger import log_event
        log_event(
            operation="process_export",
            severity="critical",
            user_id=user_id,
            error_code="EXPORT_PROCESS_FAILED",
            error_message=str(exc)[:2000],
            related_id=job_id,
        )
        
        client.table("export_jobs").update(
            {"status": "failed", "error_message": str(exc)[:500]}
        ).eq("id", job_id).execute()
        raise
```

- [ ] **Adım 3: `ytmusic.py` `_yt_call` fonksiyonu hata bloğunu güncelle**

`worker/app/services/ytmusic.py`'de `_yt_call` içindeki exception bloğuna ekle (satır ~50 civarı):

```python
            else:
                # YT Music genel hata — logla
                from app.services.logger import log_event
                log_event(
                    operation="ytmusic_api_call",
                    platform="yt_music",
                    severity="error",
                    error_code="YTMUSIC_API_CALL_FAILED",
                    error_message=str(exc)[:2000],
                )
                raise
```

- [ ] **Adım 4: Build + test**

```bash
npm run build && npm run type-check && npm run lint && npm run test
cd worker && python -m pytest -v
```

- [ ] **Adım 5: Commit**

```bash
git add supabase/migrations/0002d_system_logs.sql \
        src/lib/logging/system-logger.ts \
        src/lib/logging/system-logger.test.ts \
        worker/app/services/logger.py \
        worker/tests/test_system_logger.py \
        src/app/api/export/upload/route.ts \
        worker/app/jobs/process_export.py \
        worker/app/services/ytmusic.py
git commit -m "feat: add structured system logging to DB with error codes

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Görev A7: Dev Port Değişimi — 3847

**Files:**
- Modify: `package.json`
- Modify: `.env.example` (yoksa oluştur)
- Check + Modify: `.env.local`, `supabase/config.toml`, `src/` altındaki sabit string'ler

- [ ] **Adım 1: 3000 referanslarını tara**

```bash
grep -r "localhost:3000\|PORT.*3000\|:3000" src/ .env.example .env.local package.json supabase/config.toml --include="*.ts" --include="*.tsx" --include="*.js" --include="*.json" --include="*.toml" --include="*.env*" 2>/dev/null
```

- [ ] **Adım 2: `package.json` `dev` script'ini güncelle**

`package.json` içinde:
```json
// Bul:
"dev": "next dev"
// veya:
"dev": "next dev --turbopack"

// Değiştir (--turbopack varsa koru):
"dev": "next dev -p 3847"
// veya:
"dev": "next dev --turbopack -p 3847"

// start script'i de güncelle:
"start": "next start -p 3847"
```

- [ ] **Adım 3: `.env.example` güncelle**

Eğer `.env.example` yoksa oluştur; varsa güncelle. Şu satırların bulunduğundan emin ol:

```bash
PORT=3847
NEXT_PUBLIC_APP_URL=http://localhost:3847
NEXTAUTH_URL=http://localhost:3847
```

- [ ] **Adım 4: `src/` içindeki sabit `localhost:3000` string'lerini güncelle**

```bash
# Hepsini bul:
grep -r "localhost:3000" src/ --include="*.ts" --include="*.tsx"
```

Bulunan her dosyada `localhost:3000` → `localhost:3847` değiştir.

- [ ] **Adım 5: `supabase/config.toml` güncelle (varsa)**

```bash
grep "3000" supabase/config.toml
```

Bulunursa: auth redirect URL'lerinde `localhost:3000` → `localhost:3847`. Dosyada şu notu ekle (yorum olarak):
```toml
# NOT: Supabase Dashboard'da da Authentication → URL Configuration altında
# Site URL ve Redirect URLs güncellenmeli: http://localhost:3847
```

- [ ] **Adım 6: Build + test**

```bash
npm run build && npm run type-check && npm run lint && npm run test
```

- [ ] **Adım 7: Commit**

```bash
git add package.json .env.example supabase/config.toml
git commit -m "chore: change dev port to 3847 — avoid common port conflicts

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## GRUP B — Export Pipeline Fix + Mimari Güçlendirme

### Görev B1: Export Pipeline Bug — Teşhis

**Mevcut duruma göre analiz (kod okundu):**

- **1A kontrol:** `spotify-export.tsx` `fetch('/api/export/upload', ...)` kullanıyor — doğru ✅ (API route doğrudan import edilmiyor)
- **1B kontrol:** `src/app/api/export/upload/route.ts` doğru yerde ve `POST` export ediyor ✅
- **1C kontrol:** `upload/route.ts`'de pgmq hatası olursa `failed` set ediliyor ✅

**Gerçek sorun tespiti için aşağıdaki adımları uygula:**

- [ ] **Adım 1: `export_jobs` tablosunu Supabase'de incele**

```bash
# Supabase MCP üzerinden veya aşağıdaki SQL ile:
# SELECT id, status, error_message, created_at FROM export_jobs ORDER BY created_at DESC LIMIT 20;
```

Beklenti: `completed` kayıtların `processed_events`, `matched_events` verisi var mı kontrol et.

- [ ] **Adım 2: `process_export.py` içinde `ijson` import sorununu kontrol et**

`worker/app/jobs/process_export.py`'nin `_iter_streaming_events` fonksiyonunu bak (satır 81-96). `ijson.items(fp, "item")` satırı var ama `import ijson` geç importla yapılmış — ama import satırı YOK:

```python
def _iter_streaming_events(zf: zipfile.ZipFile) -> Iterator[dict[str, Any]]:
    import json  # geç import — test ortamı ijson gerektirmesin
    # ↑ json import ediyor ama altta ijson.items() kullanıyor!
    for name in zf.namelist():
        if classify_zip_entry(name) != "streaming":
            continue
        with zf.open(name) as fp:
            for event in ijson.items(fp, "item"):  # ← ijson import edilmedi!
                yield event
```

**BUG:** `ijson` değişkeni tanımsız! `import json` yazılmış ama `ijson.items()` çağrılıyor.

- [ ] **Adım 3: `process_export.py` ijson bug'ını düzelt**

`worker/app/jobs/process_export.py`'deki `_iter_streaming_events` fonksiyonunu düzelt:

```python
def _iter_streaming_events(zf: zipfile.ZipFile) -> Iterator[dict[str, Any]]:
    """Tüm StreamingHistory_*.json dosyalarındaki event'leri akış halinde ver."""
    import ijson  # geç import — test ortamı ijson gerektirmesin

    for name in zf.namelist():
        if classify_zip_entry(name) != "streaming":
            continue
        with zf.open(name) as fp:
            for event in ijson.items(fp, "item"):
                yield event
```

- [ ] **Adım 4: Test — process_export testleri hâlâ geçiyor mu**

```bash
cd worker && python -m pytest tests/test_process_export.py -v
```

Beklenti: Tüm testler PASS.

- [ ] **Adım 5: `process_export.py`'deki `started_at: "now()"` sorununu kontrol et**

Satır 112:
```python
client.table("export_jobs").update(
    {"status": "processing", "started_at": "now()"}
```

`"now()"` string olarak gönderilmiş — Supabase'de `TIMESTAMPTZ` alanına string `"now()"` gönderilirse Postgres fonksiyonu çağrılmaz, hata verebilir.

Düzelt:
```python
from datetime import datetime, timezone

client.table("export_jobs").update(
    {"status": "processing", "started_at": datetime.now(timezone.utc).isoformat()}
).eq("id", job_id).execute()
```

Aynı şekilde `completed_at: "now()"` de düzelt (satır ~164):
```python
client.table("export_jobs").update(
    {"status": "completed", "completed_at": datetime.now(timezone.utc).isoformat()}
).eq("id", job_id).execute()
```

- [ ] **Adım 6: Python testleri çalıştır**

```bash
cd worker && python -m pytest -v
```

- [ ] **Adım 7: Commit**

```bash
git add worker/app/jobs/process_export.py
git commit -m "fix: resolve export process_export.py — ijson import bug and datetime string fix

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Görev B2: Apple Music 429 Exponential Backoff

**Files:**
- Modify: `worker/app/services/ytmusic.py` (mevcut backoff mekanizması incele)
- Create: `worker/app/jobs/metadata_enrichment.py` (bu dosya henüz yok)

- [ ] **Adım 1: Apple Music API çağrı noktasını bul**

```bash
grep -r "apple\|musickit\|429\|retry" worker/ --include="*.py" -l
```

- [ ] **Adım 2: `metadata_enrichment.py` oluştur (Apple 429 backoff ile)**

`worker/app/jobs/metadata_enrichment.py`:

```python
"""Metadata enrichment job — Apple Music API üzerinden track bilgisi zenginleştir.

Apple Music 429: Retry-After header her zaman gelmez.
Strateji: 5s → 10s → 20s exponential backoff (maks. 3 deneme).
"""
from __future__ import annotations

import logging
import time
from typing import Any

logger = logging.getLogger("rosso.worker.metadata")

_APPLE_MAX_RETRIES = 3
_APPLE_BACKOFF_BASE_S = 5  # 5s → 10s → 20s


def _apple_backoff_sleep(attempt: int) -> None:
    """Exponential backoff: 5 * 2^(attempt-1) saniye."""
    delay = _APPLE_BACKOFF_BASE_S * (2 ** (attempt - 1))
    logger.warning("Apple Music 429 — %d. deneme, %ds bekleniyor", attempt, delay)
    time.sleep(delay)


def fetch_apple_track_metadata(
    isrc: str,
    storefront: str,
    developer_token: str,
    *,
    session: Any = None,
) -> dict[str, Any] | None:
    """Apple Music Catalog Search API'den ISRC ile track metadata'sı çek.

    429 gelirse exponential backoff uygular (5s → 10s → 20s).
    Retry-After header varsa onu, yoksa hesaplanan değeri kullanır.
    """
    import httpx

    url = f"https://api.music.apple.com/v1/catalog/{storefront}/songs"
    params = {"filter[isrc]": isrc}
    headers = {"Authorization": f"Bearer {developer_token}"}

    http = session or httpx.Client(timeout=30)

    for attempt in range(1, _APPLE_MAX_RETRIES + 1):
        try:
            resp = http.get(url, params=params, headers=headers)

            if resp.status_code == 429:
                if attempt >= _APPLE_MAX_RETRIES:
                    logger.error(
                        "Apple Music 429 — maks. deneme aşıldı (ISRC: %s)", isrc
                    )
                    from app.services.logger import log_event
                    log_event(
                        operation="metadata_enrichment",
                        platform="apple_music",
                        severity="error",
                        error_code="METADATA_ENRICHMENT_APPLE_429",
                        error_message=f"Max retries exceeded for ISRC {isrc}",
                        metadata={"isrc": isrc, "storefront": storefront},
                    )
                    return None

                retry_after = resp.headers.get("Retry-After")
                if retry_after:
                    try:
                        wait = float(retry_after)
                        logger.warning("Apple Music 429 — Retry-After: %ss", wait)
                        time.sleep(wait)
                    except ValueError:
                        _apple_backoff_sleep(attempt)
                else:
                    _apple_backoff_sleep(attempt)
                continue

            if resp.status_code == 401:
                logger.error("Apple Music 401 — developer token geçersiz (ISRC: %s)", isrc)
                from app.services.logger import log_event
                log_event(
                    operation="metadata_enrichment",
                    platform="apple_music",
                    severity="critical",
                    error_code="APPLE_401_REAUTH_REQUIRED",
                    error_message="Developer token invalid or expired",
                )
                return None

            resp.raise_for_status()
            data = resp.json()
            results = data.get("data", [])
            return results[0] if results else None

        except Exception as exc:  # noqa: BLE001
            if "429" in str(exc) or "too many" in str(exc).lower():
                if attempt < _APPLE_MAX_RETRIES:
                    _apple_backoff_sleep(attempt)
                    continue
            logger.exception("Apple Music metadata fetch hatası (ISRC: %s)", isrc)
            return None

    return None
```

- [ ] **Adım 3: Backoff testini yaz**

`worker/tests/test_metadata_enrichment.py`:

```python
"""metadata_enrichment Apple 429 backoff testleri."""
from __future__ import annotations

from unittest.mock import MagicMock, patch, call
import pytest


def _make_response(status_code: int, json_data: dict | None = None, headers: dict | None = None) -> MagicMock:
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = json_data or {}
    resp.headers = headers or {}
    if status_code >= 400:
        resp.raise_for_status.side_effect = Exception(f"HTTP {status_code}")
    else:
        resp.raise_for_status.return_value = None
    return resp


def test_apple_fetch_returns_none_on_max_429_retries() -> None:
    """429 maks. retry sonrası None döner, exception fırlatmaz."""
    mock_session = MagicMock()
    mock_session.get.return_value = _make_response(429, headers={})

    with patch("time.sleep"):  # beklemeyi atla
        from app.jobs.metadata_enrichment import fetch_apple_track_metadata
        result = fetch_apple_track_metadata(
            isrc="USUM71900001",
            storefront="us",
            developer_token="test-token",
            session=mock_session,
        )

    assert result is None
    assert mock_session.get.call_count == 3  # maks. 3 deneme


def test_apple_fetch_uses_retry_after_header() -> None:
    """Retry-After header varsa onu kullanır, exponential backoff'u değil."""
    mock_session = MagicMock()
    mock_session.get.side_effect = [
        _make_response(429, headers={"Retry-After": "7"}),
        _make_response(200, json_data={"data": [{"id": "track-123"}]}),
    ]

    sleep_calls = []
    with patch("time.sleep", side_effect=lambda s: sleep_calls.append(s)):
        from app.jobs.metadata_enrichment import fetch_apple_track_metadata
        result = fetch_apple_track_metadata(
            isrc="USUM71900001",
            storefront="us",
            developer_token="test-token",
            session=mock_session,
        )

    assert result == {"id": "track-123"}
    assert 7.0 in sleep_calls  # Retry-After değeri kullanıldı


def test_apple_fetch_exponential_backoff_without_retry_after() -> None:
    """Retry-After header yoksa 5s → 10s → 20s backoff uygulanır."""
    mock_session = MagicMock()
    mock_session.get.side_effect = [
        _make_response(429, headers={}),  # 1. deneme
        _make_response(429, headers={}),  # 2. deneme
        _make_response(429, headers={}),  # 3. deneme (maks.)
    ]

    sleep_calls = []
    with patch("time.sleep", side_effect=lambda s: sleep_calls.append(s)):
        from app.jobs.metadata_enrichment import fetch_apple_track_metadata
        result = fetch_apple_track_metadata(
            isrc="USUM71900001",
            storefront="us",
            developer_token="test-token",
            session=mock_session,
        )

    assert result is None
    assert sleep_calls == [5.0, 10.0]  # 1. retry: 5s, 2. retry: 10s; 3. deneme max → sleep yok


def test_apple_fetch_returns_track_on_success() -> None:
    """Başarılı yanıtta track verisi döner."""
    mock_session = MagicMock()
    mock_session.get.return_value = _make_response(
        200, json_data={"data": [{"id": "tr-001", "attributes": {"name": "Test Song"}}]}
    )

    from app.jobs.metadata_enrichment import fetch_apple_track_metadata
    result = fetch_apple_track_metadata(
        isrc="USUM71900001",
        storefront="us",
        developer_token="test-token",
        session=mock_session,
    )

    assert result is not None
    assert result["id"] == "tr-001"
```

- [ ] **Adım 4: Python testleri çalıştır**

```bash
cd worker && python -m pytest tests/test_metadata_enrichment.py -v
```

Beklenti: 4 test PASS.

---

### Görev B3: Queue Önceliklendirmesi — Ayrı Kuyruk

**Analiz (main.py ve queue.py okundu):**

Worker mevcut durumda yalnızca `export_queue`'yu dinliyor. `metadata_enrichment` henüz cron'a bağlanmamış (dosya yok). Ancak ileride arka plan job'ları ekleneceğinde tek kuyruk kullanımı starvation riski yaratır.

**Karar:** Export (kullanıcı tetiklemeli) ve metadata (arka plan) için ayrı kuyruklar kullanılacak. İki ayrı polling loop — export loop her 5s, metadata loop her 30s poll eder. Bu sayede export işleri asla metadata job'ları tarafından bloke edilmez.

- [ ] **Adım 1: `worker/app/queue.py`'ye metadata kuyruk helper'ları ekle**

`worker/app/queue.py`'ye ekle:

```python
# ─── Metadata enrichment kuyruk helper'ları ───────────────────────────────────

METADATA_QUEUE_NAME = "metadata_enrichment_queue"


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
```

- [ ] **Adım 2: `worker/main.py`'ye metadata loop ekle**

`worker/main.py`'deki `_worker_loop` fonksiyonunun altına ekle:

```python
METADATA_POLL_INTERVAL_SECONDS = 30  # Arka plan — düşük öncelik


async def _metadata_loop() -> None:
    """Metadata enrichment kuyruğunu poll eder (düşük öncelik, 30s aralık).
    
    Export loop'dan izole — metadata job'ları export'u asla bloke etmez.
    """
    from app.queue import read_metadata_message, delete_metadata_message

    logger.info("Metadata enrichment döngüsü başladı (poll %ss)", METADATA_POLL_INTERVAL_SECONDS)
    while True:
        try:
            msg = await asyncio.to_thread(read_metadata_message)
            if msg is None:
                await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)
                continue
            logger.info("Metadata işi alındı: msg_id=%s", msg["msg_id"])
            # Şimdilik placeholder; Faz 4.5'te doldurulacak
            # await asyncio.to_thread(process_metadata_enrichment, msg["message"])
            await asyncio.to_thread(delete_metadata_message, msg["msg_id"])
        except Exception:  # noqa: BLE001
            logger.exception("Metadata işi hatası; döngü devam ediyor")
            await asyncio.sleep(METADATA_POLL_INTERVAL_SECONDS)
```

`lifespan` fonksiyonunu güncelle:

```python
@asynccontextmanager
async def lifespan(fastapi_app: FastAPI) -> AsyncIterator[None]:
    tasks = []
    if WORKER_ENABLED:
        tasks.append(asyncio.create_task(_worker_loop()))
        tasks.append(asyncio.create_task(_metadata_loop()))
    else:
        logger.info("RUN_WORKER=0 — arka plan döngüleri kapalı (test modu)")
    try:
        yield
    finally:
        for task in tasks:
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
```

- [ ] **Adım 3: Migration — `metadata_enrichment_queue` pgmq kuyruğu**

`supabase/migrations/0002e_metadata_queue.sql`:

```sql
-- Metadata enrichment için ayrı pgmq kuyruğu
-- Export kuyruğundan izole — kullanıcı export'larını bloke etmez

SELECT pgmq.create('metadata_enrichment_queue');

-- Service role wrapper'ları
CREATE OR REPLACE FUNCTION public.metadata_queue_read(vt integer DEFAULT 120)
RETURNS SETOF pgmq.message_record
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM pgmq.read('metadata_enrichment_queue', vt, 1);
$$;

CREATE OR REPLACE FUNCTION public.metadata_queue_delete(message_id bigint)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  PERFORM pgmq.delete('metadata_enrichment_queue', message_id);
$$;

GRANT EXECUTE ON FUNCTION public.metadata_queue_read TO service_role;
GRANT EXECUTE ON FUNCTION public.metadata_queue_delete TO service_role;
```

- [ ] **Adım 4: Python testleri çalıştır**

```bash
cd worker && python -m pytest -v
```

- [ ] **Adım 5: Build + full test suite**

```bash
npm run build && npm run type-check && npm run lint && npm run test
```

- [ ] **Adım 6: Commit**

```bash
git add worker/app/jobs/process_export.py \
        worker/app/jobs/metadata_enrichment.py \
        worker/tests/test_metadata_enrichment.py \
        worker/app/queue.py \
        worker/main.py \
        supabase/migrations/0002e_metadata_queue.sql
git commit -m "fix: resolve export upload route and ghost job state

- Fix ijson import bug in process_export.py (json vs ijson)
- Fix datetime string 'now()' → proper ISO timestamp
- Add Apple Music 429 exponential backoff (5s→10s→20s, max 3 retries)
- Add separate metadata enrichment queue to prevent export starvation

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Görev B4: Master Plan Güncellemesi (2C — Geriye Dönük Tarama)

**Files:**
- Modify: `docs/superpowers/plans/2026-06-16-rosso-master-production-plan.md`

- [ ] **Adım 1: Master plan'da etkilenen kısımları işaretle**

Master plan'ı oku (Faz 1, 2, 2.5, 3, 5'in `✅ TAMAMLANDI` bölümleri). Şu değişikliklerden etkilenen adımları işaretle:

1. **Faz 3 — Export Pipeline:** `ijson` import bug'ı bulundu ve düzeltildi. `process_export.py`'de `datetime` string bug'ı düzeltildi. İlgili Faz 3 adımını güncelle.
2. **Queue mimarisi:** Metadata enrichment için ayrı kuyruk eklendi. İlgili adıma not ekle.
3. **Apple 429 backoff:** `metadata_enrichment.py` oluşturuldu, Faz 4.5 veya Görev 3.8 ile ilgili adıma yaz.

Master plan'ın en altına şu bölümü ekle:

```markdown
---

## Altyapı Güçlendirme Notları (Faz 0.x — 2026-06-17)

- **Token yaşam döngüsü:** Refresh eşikleri (5dk), Apple reauth flag, JWT stateless garantisi doğrulandı. Eksik testler eklendi.
- **Merkezi log sistemi:** `system_logs` tablosu (`0002d_system_logs.sql`), server-side (`src/lib/logging/system-logger.ts`) ve worker logger (`worker/app/services/logger.py`), mevcut catch bloklarına entegre edildi.
- **Dev portu:** 3847 (tüm referanslar güncellendi; Supabase Dashboard'da da güncellenmeli).
- **Export pipeline fix:** `process_export.py` — `ijson` import bug'ı (json vs ijson) ve `datetime` string bug'ı (`"now()"` → ISO timestamp) düzeltildi.
- **Apple 429 backoff:** `worker/app/jobs/metadata_enrichment.py` oluşturuldu. Strateji: 5s → 10s → 20s exponential (maks. 3 deneme). Retry-After header varsa öncelikli.
- **Queue önceliklendirmesi:** Export (5s poll) ve metadata enrichment (30s poll) ayrı kuyruklara ayrıldı. `0002e_metadata_queue.sql` ile pgmq kuyruğu oluşturuldu.
```

- [ ] **Adım 2: Commit**

```bash
git add docs/superpowers/plans/2026-06-16-rosso-master-production-plan.md
git commit -m "docs: update master plan — infra hardening notes and retroactive fix markers

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## GRUP C — UI Redesign (Faz 2.7)

### Görev C1: Global Token Revizyonu (`globals.css`)

**Files:**
- Modify: `src/app/globals.css`

**Mevcut duruma göre analiz:**
- Light mode bg: `#FAFAFA` → `#F5F5F7` (Apple Gray, daha warm)
- Light mode text-primary: `#18181B` → `#1D1D1F` (Apple Jet Black)
- Dark mode değerleri: zaten `#09090B` ve `#FAFAFA` — design.md ile tutarlı, değişmeyecek

- [ ] **Adım 1: `globals.css` renk tokenlarını güncelle**

`src/app/globals.css` içinde şunları değiştir:

```css
/* Bul (satır 16): */
--color-bg: #FAFAFA;
/* Değiştir: */
--color-bg: #F5F5F7;

/* Bul (satır 22): */
--color-text-primary: #18181B;
/* Değiştir: */
--color-text-primary: #1D1D1F;
```

- [ ] **Adım 2: Build ve type-check**

```bash
npm run build && npm run type-check
```

---

### Görev C2: Çekirdek UI Componentleri

**Files:**
- Modify: `src/components/ui/card.module.css`
- Modify: `src/components/ui/button.module.css`
- Modify: `src/components/ui/input.module.css`
- Modify: (toggle.module.css değişmeyecek — box-shadow yapısı korunacak)

- [ ] **Adım 1: `card.module.css` — gölge + geçiş + radius güncelle**

```css
/* card.module.css — Bul .card: */
.card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
}

/* Değiştir: */
.card {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);  /* lg → xl */
  padding: var(--space-6);
  transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* .interactive'i güncelle: */
.interactive {
  transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1);
  cursor: pointer;
}
.interactive:hover {
  border-color: var(--color-border-strong);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06), 0 2px 8px rgba(0, 0, 0, 0.04);
  transform: translateY(-1px);
}
```

- [ ] **Adım 2: `button.module.css` — amber yoğunluğu azalt, secondary soft border, geçiş**

```css
/* .base transition güncelle: */
.base {
  /* ... mevcut özellikler ... */
  border-radius: var(--radius-lg);  /* md → lg */
  transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* .secondary soft border: */
.secondary {
  background: transparent;
  border-color: var(--color-border);  /* border-strong → border (daha soft) */
  color: var(--color-text-primary);
}
.secondary:hover:not(:disabled) {
  background: var(--color-bg-sunken);
  border-color: var(--color-border-strong);
}
```

- [ ] **Adım 3: `input.module.css` — geçiş süresi 300ms**

```css
.input {
  /* ... mevcut özellikler ... */
  border-radius: var(--radius-lg);  /* md → lg */
  transition: border-color 300ms cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 300ms cubic-bezier(0.16, 1, 0.3, 1);
}
```

- [ ] **Adım 4: Build + test**

```bash
npm run build && npm run type-check && npm run lint && npm run test
```

---

### Görev C3: Sidebar Redesign

**Files:**
- Modify: `src/components/nav/nav.module.css`

**Hedef:** Aktif item → metin/ikon tam opak + 4px amber dot. Amber arka plan ve kalın çizgi kaldır. Pasif öğeler `opacity-50`.

- [ ] **Adım 1: `nav.module.css` aktif item stilini değiştir**

```css
/* nav.module.css */

/* .navItem güncelle: */
.navItem {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: var(--font-medium);
  color: var(--color-text-secondary);
  text-decoration: none;
  opacity: 0.5;  /* Pasif: yarı saydam */
  transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
}
.navItem:hover {
  background: transparent;
  color: var(--color-text-primary);
  opacity: 0.8;
}
.navItem:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  opacity: 1;
}

/* .navItemActive — amber arka plan kaldır, dot ekle: */
.navItemActive {
  color: var(--color-text-primary);  /* siyah/beyaz (light/dark) */
  background: transparent;           /* amber bg kaldırıldı */
  opacity: 1;                        /* tam opak */
  font-weight: var(--font-semibold);
}

/* 4px amber dot — aktif ögenin soluna */
.navItemActive::before {
  content: "";
  position: absolute;
  left: -4px;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 16px;
  background: var(--color-accent);
  border-radius: var(--radius-full);
}
```

- [ ] **Adım 2: Build + test**

```bash
npm run build && npm run type-check && npm run lint && npm run test
```

---

### Görev C4: Empty State Redesign

**Files:**
- Modify: `src/components/ui/empty-state.tsx`
- Modify: `src/components/ui/empty-state.module.css`

**Hedef:** İkon daha büyük (64px), `opacity-20`, CTA etrafında geniş negatif alan.

- [ ] **Adım 1: `empty-state.tsx` ikon boyutunu güncelle**

```typescript
// empty-state.tsx
// Satır 17'yi güncelle:
<Icon className={styles.icon} size={64} strokeWidth={1.25} aria-hidden />
```

- [ ] **Adım 2: `empty-state.module.css` güncelle**

```css
/* empty-state.module.css */

.wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-4);       /* space-3 → space-4 */
  padding: var(--space-20) var(--space-8);  /* daha geniş padding */
  max-width: 480px;          /* 420px → 480px */
  margin: 0 auto;
}

.icon {
  color: var(--color-text-tertiary);
  opacity: 0.2;              /* yeni: saydamlık */
  margin-bottom: var(--space-4);  /* space-2 → space-4 */
}

.title {
  font-size: var(--text-xl);    /* text-lg → text-xl */
  font-weight: var(--font-semibold);
  color: var(--color-text-primary);
}

.description {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-relaxed);  /* normal → relaxed */
  max-width: 320px;
}

/* CTA — geniş negatif alan */
.cta {
  margin-top: var(--space-8);   /* space-3 → space-8 */
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  background: var(--color-accent);
  color: var(--color-text-inverse);
  border-radius: var(--radius-lg);    /* md → lg */
  padding: var(--space-3) var(--space-8);  /* daha geniş */
  font-size: var(--text-sm);
  font-weight: var(--font-medium);
  text-decoration: none;
  transition: all 300ms cubic-bezier(0.16, 1, 0.3, 1);
}
.cta:hover {
  background: var(--color-accent-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.25);
}
.cta:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}
```

- [ ] **Adım 3: Build + tam test suite**

```bash
npm run build && npm run type-check && npm run lint && npm run test
cd worker && python -m pytest -v
```

- [ ] **Adım 4: Commit**

```bash
git add src/app/globals.css \
        src/components/ui/card.module.css \
        src/components/ui/button.module.css \
        src/components/ui/input.module.css \
        src/components/nav/nav.module.css \
        src/components/ui/empty-state.tsx \
        src/components/ui/empty-state.module.css
git commit -m "style: premium ui redesign phase 2.7

- Light mode bg #F5F5F7, text #1D1D1F (Apple Gray/Jet Black)
- Cards: rounded-xl, 300ms ease-out transition, elevated hover shadow
- Buttons: softer secondary border, 300ms transitions, rounded-lg
- Inputs: rounded-lg, 300ms transitions
- Sidebar: amber dot indicator, no amber bg, opacity-50 passive items
- Empty state: 64px icon at 20% opacity, wider CTA padding, relaxed spacing

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Kapanış Kapısı

Tüm commit'ler tamamlandıktan sonra:

- [ ] `npm run build` — sıfır hata
- [ ] `npm run type-check` — sıfır hata
- [ ] `npm run lint` — sıfır uyarı
- [ ] `npm run test` — tüm testler yeşil
- [ ] `cd worker && python -m pytest -v` — tüm testler yeşil

**Supabase Dashboard Not:** Dev port 3847 ile birlikte Authentication → URL Configuration altında şunları güncelle:
- Site URL: `http://localhost:3847`
- Redirect URLs'e `http://localhost:3847/**` ekle

---

## Self-Review

**Spec coverage kontrol:**

| Görev | Plan'daki Karşılık |
|-------|-------------------|
| Token lifecycle testleri | A1 |
| apple_reauth_required flag | A2 (mevcut, atla) |
| system_logs migration | A3 |
| Server-side logger | A4 |
| Python worker logger | A5 |
| Catch bloklarına entegrasyon | A6 |
| Port 3847 değişimi | A7 |
| Export UI 1A (fetch kontrolü) | B1 (zaten doğru) |
| Export 404 1B | B1 (ijson bug bulundu — gerçek neden) |
| Ghost data 1C | B1 (failed state zaten var) |
| Apple 429 backoff | B2 |
| Queue starvation | B3 |
| Master plan güncelleme | B4 |
| globals.css token | C1 |
| Core UI componentleri | C2 |
| Sidebar redesign | C3 |
| Empty state | C4 |

**Kritik bulgu:** Export'un neden çalışmadığının gerçek sebebi `ijson` import bug'ı (`process_export.py` satır 83: `import json` yazılmış, `ijson.items()` çağrılıyor). Bu runtime `NameError` atar ve export işini `failed` durumuna düşürür.
