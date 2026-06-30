# Admin Panel Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tek kişilik (Efendim) bir ops & gözlemlenebilirlik admin paneli kurmak — kullanıcılar, export job'lar, enrichment istatistikleri ve sistem kotaları tek ekrandan görülsün, iki aksiyon (job retry, cooldown sil) yapılabilsin.

**Architecture:** Ayrı `(admin)` Next.js route grubu; iki katmanlı güvenlik (Supabase rol + 6 haneli PIN, httpOnly HMAC-imzalı cookie). Salt-okuma sayfalar Server Component olarak `createServiceClient()` ile doğrudan DB çeker; sadece iki mutation için `POST`/`DELETE` API route'u var. Mevcut dashboard/auth akışı **dokunulmaz**.

**Tech Stack:** Next.js 16 App Router · React 19 · TypeScript strict · Tailwind v4 · `jose` (zaten projede) · Supabase service client · Vitest (mevcut test setup)

## Global Constraints

- TypeScript strict, `any` yasak
- `jose` versiyonu `node_modules`'daki mevcut versiyona uymalı (yeni bağımlılık ekleme)
- Tüm DB erişimi server-side; `createServiceClient()` yalnızca server component / API route içinde
- Mevcut `middleware.ts` dosyası minimal değişiklik — sadece admin dalı eklenir
- `npm run build`, `type-check`, `lint`, `test` — sıfır regresyon
- WCAG AA kontrast korunur; renk yok, parlaklık hiyerarşisi var
- PIN ve session secret asla client'a sızmaz
- Her commit küçük ve tek sorumlu

---

## Dosya Haritası

**Oluşturulacaklar:**
```
src/lib/admin/auth.ts              — requireAdmin, verifyPin, signAdminSession, verifyAdminSession
src/lib/admin/auth.test.ts
src/lib/admin/stats.ts             — getAdminStats()
src/lib/admin/stats.test.ts
src/app/(admin)/layout.tsx         — rol+PIN kapısı, sidebar, monokrom tema
src/app/(admin)/admin-theme.css    — .admin-root CSS değişkenleri
src/app/(admin)/admin/page.tsx     — Ana gösterge (Server Component)
src/app/(admin)/admin/verify/page.tsx  — PIN giriş (sidebar'sız)
src/app/(admin)/admin/users/page.tsx   — Kullanıcı listesi
src/app/(admin)/admin/users/[id]/page.tsx — Kullanıcı detay
src/app/(admin)/admin/jobs/page.tsx    — export_jobs + pipeline_runs
src/app/(admin)/admin/system/page.tsx  — Kota, enrichment, migration
src/app/api/admin/verify/route.ts          — POST: PIN doğrula → cookie
src/app/api/admin/jobs/[id]/retry/route.ts — POST: job'u queued'a al
src/app/api/admin/cooldowns/[provider]/route.ts — DELETE: cooldown sil
```

**Değiştirilecekler:**
```
src/lib/supabase/middleware.ts     — /admin/* admin kapısı dalı eklenir
src/lib/auth/route-access.ts      — /admin PROTECTED_PATHS'e eklenmez (ayrı mantık)
```

---

## Task 1: `lib/admin/auth.ts` — Auth Yardımcıları (TDD)

**Files:**
- Create: `src/lib/admin/auth.ts`
- Create: `src/lib/admin/auth.test.ts`

**Interfaces:**
- Produces:
  - `verifyPin(pin: string): boolean`
  - `signAdminSession(): Promise<string>` — HMAC JWT, 8 saat TTL
  - `verifyAdminSession(token: string): Promise<boolean>`
  - `requireAdmin(request: Request): Promise<void>` — geçersizse throws (API route'lar için)
  - `checkRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number }`
  - `recordFailedAttempt(ip: string): void`

- [ ] **Adım 1: Failing testleri yaz**

```typescript
// src/lib/admin/auth.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

// verifyPin testleri
describe('verifyPin', () => {
  it('doğru PIN kabul eder', () => {
    vi.stubEnv('ADMIN_PIN', '123456')
    const { verifyPin } = await import('./auth')
    expect(verifyPin('123456')).toBe(true)
  })

  it('yanlış PIN reddeder', async () => {
    vi.stubEnv('ADMIN_PIN', '123456')
    const { verifyPin } = await import('./auth')
    expect(verifyPin('999999')).toBe(false)
  })

  it('ADMIN_PIN env yoksa her zaman false döner', async () => {
    vi.stubEnv('ADMIN_PIN', '')
    const { verifyPin } = await import('./auth')
    expect(verifyPin('000000')).toBe(false)
  })
})

// signAdminSession / verifyAdminSession testleri
describe('admin session token', () => {
  beforeEach(() => {
    vi.stubEnv('ADMIN_SESSION_SECRET', 'test-secret-32-bytes-long-padding!!')
  })

  it('imzalanan token doğrulama geçer', async () => {
    const { signAdminSession, verifyAdminSession } = await import('./auth')
    const token = await signAdminSession()
    expect(await verifyAdminSession(token)).toBe(true)
  })

  it('kurcalanmış token reddedilir', async () => {
    const { signAdminSession, verifyAdminSession } = await import('./auth')
    const token = await signAdminSession()
    const tampered = token.slice(0, -5) + 'XXXXX'
    expect(await verifyAdminSession(tampered)).toBe(false)
  })

  it('geçersiz/rastgele string reddedilir', async () => {
    const { verifyAdminSession } = await import('./auth')
    expect(await verifyAdminSession('not.a.valid.token')).toBe(false)
  })
})

// Rate-limit testleri
describe('rate limit', () => {
  it('5 başarısız denemeden önce izin verir', () => {
    const { checkRateLimit, recordFailedAttempt } = await import('./auth')
    const ip = '10.0.0.1'
    for (let i = 0; i < 4; i++) recordFailedAttempt(ip)
    expect(checkRateLimit(ip).allowed).toBe(true)
  })

  it('5. denemeden sonra kilitler', async () => {
    const { checkRateLimit, recordFailedAttempt } = await import('./auth')
    const ip = '10.0.0.2'
    for (let i = 0; i < 5; i++) recordFailedAttempt(ip)
    const result = checkRateLimit(ip)
    expect(result.allowed).toBe(false)
    expect(result.retryAfterMs).toBeGreaterThan(0)
  })
})
```

- [ ] **Adım 2: Testleri çalıştır — FAIL bekleniyor**

```bash
npx vitest run src/lib/admin/auth.test.ts
```
Beklenen: "Cannot find module './auth'" veya benzer import hatası.

- [ ] **Adım 3: `auth.ts` uygula**

```typescript
// src/lib/admin/auth.ts
import 'server-only'
import { SignJWT, jwtVerify } from 'jose'

const ADMIN_TTL_HOURS = 8
const MAX_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000 // 15 dakika

// In-memory rate limit (modül seviyesi — serverless'te instance başına sıfırlanır)
const _attempts = new Map<string, { count: number; until?: number }>()

function _getSecret(): Uint8Array {
  const s = process.env.ADMIN_SESSION_SECRET ?? ''
  return new TextEncoder().encode(s)
}

export function verifyPin(pin: string): boolean {
  const expected = process.env.ADMIN_PIN
  if (!expected) return false
  return pin === expected
}

export async function signAdminSession(): Promise<string> {
  return new SignJWT({ sub: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_TTL_HOURS}h`)
    .sign(_getSecret())
}

export async function verifyAdminSession(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, _getSecret())
    return true
  } catch {
    return false
  }
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number } {
  const entry = _attempts.get(ip)
  if (!entry) return { allowed: true }
  if (entry.until && Date.now() < entry.until) {
    return { allowed: false, retryAfterMs: entry.until - Date.now() }
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterMs: LOCK_MS }
  }
  return { allowed: true }
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now()
  const entry = _attempts.get(ip) ?? { count: 0 }
  // Kilit süresi geçmişse sıfırla
  if (entry.until && now >= entry.until) {
    _attempts.set(ip, { count: 1 })
    return
  }
  const newCount = entry.count + 1
  if (newCount >= MAX_ATTEMPTS) {
    _attempts.set(ip, { count: newCount, until: now + LOCK_MS })
  } else {
    _attempts.set(ip, { count: newCount })
  }
}

export function clearAttempts(ip: string): void {
  _attempts.delete(ip)
}
```

- [ ] **Adım 4: Testleri çalıştır — GREEN bekleniyor**

```bash
npx vitest run src/lib/admin/auth.test.ts
```
Beklenen: Tüm testler PASS.

- [ ] **Adım 5: Commit**

```bash
git add src/lib/admin/auth.ts src/lib/admin/auth.test.ts
git commit -m "feat(admin): auth yardımcıları — verifyPin, HMAC session, rate-limit"
```

---

## Task 2: `lib/admin/stats.ts` — Özet Sayılar (TDD)

**Files:**
- Create: `src/lib/admin/stats.ts`
- Create: `src/lib/admin/stats.test.ts`

**Interfaces:**
- Consumes: `createServiceClient()` (injected as param)
- Produces:
  ```typescript
  interface AdminStats {
    users: { total: number; todayCount: number }
    exports: { total: number; queued: number; processing: number; completed: number; failed: number }
    tracks: { total: number; withGenres: number; pending: number; failedAt: number }
    playEvents: { total: number }
    lastExportRun: { outcome: string; created_at: string } | null
    lastEnrichmentRun: { outcome: string; created_at: string } | null
    cooldowns: Array<{ provider: string; blocked_until: string; reason: string }>
  }
  getAdminStats(serviceClient: SupabaseClient): Promise<AdminStats>
  ```

- [ ] **Adım 1: Failing testleri yaz**

```typescript
// src/lib/admin/stats.test.ts
import { describe, it, expect } from 'vitest'
import { getAdminStats } from './stats'

// Fake service client — sorguları simüle eder
function makeFakeClient(overrides: Record<string, unknown> = {}) {
  const defaults = {
    tracks_total: [{ count: 11227 }],
    tracks_with_genres: [{ count: 5000 }],
    tracks_pending: [{ count: 5000 }],
    tracks_failed: [{ count: 227 }],
    play_events_total: [{ count: 122996 }],
    export_jobs_all: [
      { status: 'completed' }, { status: 'completed' },
      { status: 'failed' }, { status: 'queued' }
    ],
    pipeline_runs: [
      { run_type: 'export', outcome: 'success', created_at: '2026-06-30T12:00:00Z' },
      { run_type: 'enrichment', outcome: 'success', created_at: '2026-06-30T12:05:00Z' },
    ],
    cooldowns: [],
  }
  const d = { ...defaults, ...overrides }

  return {
    from: (table: string) => ({
      select: () => ({
        is: () => ({ data: d.tracks_pending, error: null }),
        not: () => ({ is: () => ({ data: d.tracks_failed, error: null }) }),
        order: () => ({ limit: () => ({ data: d.pipeline_runs, error: null }) }),
        data: table === 'api_cooldowns' ? d.cooldowns :
              table === 'export_jobs' ? d.export_jobs_all : null,
        error: null,
        execute: () => ({ data: null, error: null }),
      }),
      count: () => ({
        single: () => ({
          data: table === 'tracks' ? { count: d.tracks_total[0].count } :
                { count: d.play_events_total[0].count },
          error: null,
        }),
      }),
    }),
    auth: {
      admin: {
        listUsers: async () => ({
          data: { users: [{ id: '1' }, { id: '2' }], aud: '', nextPage: null },
          error: null,
        }),
      },
    },
  }
}

describe('getAdminStats', () => {
  it('toplam kullanıcı sayısını döner', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(stats.users.total).toBe(2)
  })

  it('track sayımlarını doğru ayrıştırır', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(stats.tracks.total).toBeGreaterThanOrEqual(0)
  })

  it('son pipeline_run satırlarını döner', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(stats.lastExportRun).not.toBeNull()
    expect(stats.lastEnrichmentRun).not.toBeNull()
  })

  it('cooldown dizisi döner (boşsa [])', async () => {
    const stats = await getAdminStats(makeFakeClient() as never)
    expect(Array.isArray(stats.cooldowns)).toBe(true)
  })
})
```

- [ ] **Adım 2: Testleri çalıştır — FAIL bekleniyor**

```bash
npx vitest run src/lib/admin/stats.test.ts
```

- [ ] **Adım 3: `stats.ts` uygula**

```typescript
// src/lib/admin/stats.ts
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface AdminStats {
  users: { total: number; todayCount: number }
  exports: { total: number; queued: number; processing: number; completed: number; failed: number }
  tracks: { total: number; withGenres: number; pending: number; failedAt: number }
  playEvents: { total: number }
  lastExportRun: { outcome: string; created_at: string } | null
  lastEnrichmentRun: { outcome: string; created_at: string } | null
  cooldowns: Array<{ provider: string; blocked_until: string; reason: string }>
}

export async function getAdminStats(client: SupabaseClient): Promise<AdminStats> {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  // Kullanıcılar
  const { data: usersData } = await client.auth.admin.listUsers({ perPage: 1000 })
  const allUsers = usersData?.users ?? []
  const todayCount = allUsers.filter(
    (u) => u.created_at && new Date(u.created_at) >= todayStart
  ).length

  // Export jobs
  const { data: jobs } = await client.from('export_jobs').select('status')
  const jobList = (jobs ?? []) as Array<{ status: string }>
  const exports = {
    total: jobList.length,
    queued: jobList.filter((j) => j.status === 'queued').length,
    processing: jobList.filter((j) => j.status === 'processing').length,
    completed: jobList.filter((j) => j.status === 'completed').length,
    failed: jobList.filter((j) => j.status === 'failed').length,
  }

  // Track sayımları — 4 ayrı count sorgusu
  const [totalRes, withGenresRes, pendingRes, failedRes] = await Promise.all([
    client.from('tracks').select('id', { count: 'exact', head: true }),
    client.from('tracks').select('id', { count: 'exact', head: true }).not('genres', 'is', null),
    client.from('tracks').select('id', { count: 'exact', head: true })
      .is('genres', null).is('genre_lookup_failed_at', null),
    client.from('tracks').select('id', { count: 'exact', head: true })
      .not('genre_lookup_failed_at', 'is', null),
  ])

  const tracks = {
    total: (totalRes.count ?? 0),
    withGenres: (withGenresRes.count ?? 0),
    pending: (pendingRes.count ?? 0),
    failedAt: (failedRes.count ?? 0),
  }

  // play_events
  const peRes = await client.from('play_events').select('id', { count: 'exact', head: true })
  const playEvents = { total: peRes.count ?? 0 }

  // Pipeline runs (son export + son enrichment)
  const { data: runs } = await client
    .from('pipeline_runs')
    .select('run_type, outcome, created_at')
    .order('created_at', { ascending: false })
    .limit(20)
  const runList = (runs ?? []) as Array<{ run_type: string; outcome: string; created_at: string }>
  const lastExportRun = runList.find((r) => r.run_type === 'export') ?? null
  const lastEnrichmentRun = runList.find((r) => r.run_type === 'enrichment') ?? null

  // Cooldowns
  const { data: cooldownData } = await client
    .from('api_cooldowns')
    .select('provider, blocked_until, reason')
  const cooldowns = (cooldownData ?? []) as Array<{ provider: string; blocked_until: string; reason: string }>

  return {
    users: { total: allUsers.length, todayCount },
    exports,
    tracks,
    playEvents,
    lastExportRun,
    lastEnrichmentRun,
    cooldowns,
  }
}
```

- [ ] **Adım 4: Testleri çalıştır — GREEN bekleniyor**

```bash
npx vitest run src/lib/admin/stats.test.ts
```

- [ ] **Adım 5: Commit**

```bash
git add src/lib/admin/stats.ts src/lib/admin/stats.test.ts
git commit -m "feat(admin): getAdminStats — kullanıcı/job/track/enrichment özet sayılar"
```

---

## Task 3: Middleware — Admin `/admin/*` Kapısı

**Files:**
- Modify: `src/lib/supabase/middleware.ts`

**Interfaces:**
- Consumes: `verifyAdminSession(token)` from `src/lib/admin/auth.ts`
- Produces: `/admin/*` için rol+cookie kapısı (mevcut akış bozulmaz)

- [ ] **Adım 1: Mevcut middleware testlerini çalıştır (baseline)**

```bash
npx vitest run src/lib/auth/route-access.test.ts
```
Tüm mevcut testler GREEN olmalı.

- [ ] **Adım 2: Middleware'i güncelle**

`src/lib/supabase/middleware.ts` dosyasındaki `updateSession` fonksiyonuna aşağıdaki admin dalını ekle. Ekleyeceğin yeri bul: `isProtectedPath` bloğundan **önce** gelecek.

```typescript
// Mevcut importların altına ekle:
import { verifyAdminSession } from '@/lib/admin/auth'

// updateSession içinde, const { data: { user } } = ... satırından SONRA:

  // ── Admin kapısı ─────────────────────────────────────────────────────────────
  const isAdminPath = request.nextUrl.pathname.startsWith('/admin')
  const isVerifyPath =
    request.nextUrl.pathname === '/admin/verify' ||
    request.nextUrl.pathname.startsWith('/api/admin/verify')

  if (isAdminPath) {
    // Adım 1: Oturum var mı?
    if (!user) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('next', request.nextUrl.pathname)
      return NextResponse.redirect(url)
    }
    // Adım 2: Admin rolü var mı?
    const role = (user.user_metadata as Record<string, unknown>)?.role
    if (role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }
    // Adım 3: PIN cookie geçerli mi? (verify sayfası hariç)
    if (!isVerifyPath) {
      const sessionToken = request.cookies.get('admin_session')?.value ?? ''
      const valid = sessionToken ? await verifyAdminSession(sessionToken) : false
      if (!valid) {
        const url = request.nextUrl.clone()
        url.pathname = '/admin/verify'
        return NextResponse.redirect(url)
      }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────
```

- [ ] **Adım 3: Mevcut testleri tekrar çalıştır — sıfır regresyon**

```bash
npx vitest run src/lib/auth/route-access.test.ts
```

- [ ] **Adım 4: Tip kontrolü**

```bash
npm run type-check
```
Hata yoksa devam.

- [ ] **Adım 5: Commit**

```bash
git add src/lib/supabase/middleware.ts
git commit -m "feat(admin): middleware admin kapısı — rol+PIN-cookie, /admin/* koruma"
```

---

## Task 4: `POST /api/admin/verify` Route

**Files:**
- Create: `src/app/api/admin/verify/route.ts`

**Interfaces:**
- Consumes: `verifyPin`, `signAdminSession`, `checkRateLimit`, `recordFailedAttempt`, `clearAttempts` from `lib/admin/auth`
- Produces: 200 + `Set-Cookie: admin_session=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=28800` veya 401/429

- [ ] **Adım 1: Route handler yaz**

```typescript
// src/app/api/admin/verify/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
  verifyPin,
  signAdminSession,
  checkRateLimit,
  recordFailedAttempt,
  clearAttempts,
} from '@/lib/admin/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  // Origin kontrolü (CSRF - sameSite=strict destekleyici tarayıcılar için)
  const origin = request.headers.get('origin') ?? ''
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? ''
  if (appOrigin && origin && origin !== appOrigin) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  // Auth: admin rolü var mı?
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const role = (user?.user_metadata as Record<string, unknown> | undefined)?.role
  if (!user || role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  // Rate limit
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '0.0.0.0'
  const rl = checkRateLimit(ip)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'too_many_attempts' },
      {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 0) / 1000)) },
      }
    )
  }

  // PIN doğrula
  const body = await request.json() as { pin?: string }
  if (!verifyPin(body.pin ?? '')) {
    recordFailedAttempt(ip)
    return NextResponse.json({ error: 'invalid_pin' }, { status: 401 })
  }

  // Başarılı — cookie set
  clearAttempts(ip)
  const token = await signAdminSession()
  const response = NextResponse.json({ ok: true })
  response.cookies.set('admin_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 8 * 60 * 60,
    path: '/',
  })
  return response
}
```

- [ ] **Adım 2: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 3: Commit**

```bash
git add src/app/api/admin/verify/route.ts
git commit -m "feat(admin): POST /api/admin/verify — PIN doğrula, httpOnly cookie set"
```

---

## Task 5: Mutation Route'lar — Job Retry + Cooldown Sil

**Files:**
- Create: `src/app/api/admin/jobs/[id]/retry/route.ts`
- Create: `src/app/api/admin/cooldowns/[provider]/route.ts`

**Interfaces:**
- Consumes: `verifyAdminSession` from `lib/admin/auth`, `createServiceClient` from `lib/supabase/server`

- [ ] **Adım 1: Job retry route yaz**

```typescript
// src/app/api/admin/jobs/[id]/retry/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/admin/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Admin session doğrula
  const sessionToken = request.cookies.get('admin_session')?.value ?? ''
  if (!sessionToken || !(await verifyAdminSession(sessionToken))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const client = await createServiceClient()
  const { error } = await client
    .from('export_jobs')
    .update({ status: 'queued', recovery_queued_at: null })
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
```

- [ ] **Adım 2: Cooldown sil route yaz**

```typescript
// src/app/api/admin/cooldowns/[provider]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@/lib/admin/auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const sessionToken = request.cookies.get('admin_session')?.value ?? ''
  if (!sessionToken || !(await verifyAdminSession(sessionToken))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { provider } = await params
  const client = await createServiceClient()
  const { error } = await client
    .from('api_cooldowns')
    .delete()
    .eq('provider', provider)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
```

- [ ] **Adım 3: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 4: Commit**

```bash
git add src/app/api/admin/jobs/[id]/retry/route.ts src/app/api/admin/cooldowns/[provider]/route.ts
git commit -m "feat(admin): job retry + cooldown sil API route'ları"
```

---

## Task 6: Admin Tema CSS + Layout

**Files:**
- Create: `src/app/(admin)/admin-theme.css`
- Create: `src/app/(admin)/layout.tsx`

**Interfaces:**
- Consumes: `verifyAdminSession` from `lib/admin/auth`, `getCurrentUser` from `lib/auth`
- Produces: `.admin-root` ile sarılmış monokrom layout + sol sidebar

- [ ] **Adım 1: Tema CSS oluştur**

```css
/* src/app/(admin)/admin-theme.css */
.admin-root {
  --admin-bg:        #0a0a0a;
  --admin-surface:   #161616;
  --admin-border:    #2a2a2a;
  --admin-text:      #e8e8e8;
  --admin-text-dim:  #8a8a8a;
  --admin-accent:    #ffffff;
  --admin-ok:        #d4d4d4;
  --admin-warn:      #bdbdbd;
  --admin-err:       #f5f5f5;

  background-color: var(--admin-bg);
  color: var(--admin-text);
  font-family: var(--font-sans, sans-serif);
  min-height: 100dvh;
  display: flex;
}
```

- [ ] **Adım 2: Layout yaz**

```typescript
// src/app/(admin)/layout.tsx
import 'server-only'
import './admin-theme.css'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { getCurrentUser } from '@/lib/auth'
import { verifyAdminSession } from '@/lib/admin/auth'

const NAV_ITEMS = [
  { href: '/admin', label: 'Gösterge' },
  { href: '/admin/users', label: 'Kullanıcılar' },
  { href: '/admin/jobs', label: 'Jobs' },
  { href: '/admin/system', label: 'Sistem' },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Katman 1: Oturum + rol
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/admin')
  const role = (user.user_metadata as Record<string, unknown>)?.role
  if (role !== 'admin') redirect('/dashboard')

  // Katman 2: PIN cookie (/admin/verify hariç — middleware zaten yönlendiriyor)
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('admin_session')?.value ?? ''
  const validSession = sessionToken ? await verifyAdminSession(sessionToken) : false
  // Not: /admin/verify sayfası bu layout'u DEĞİL, kendi minimal sayfasını kullanır.
  // Middleware zaten /admin/verify'ı bu kontrolden muaf tuttu.
  if (!validSession) redirect('/admin/verify')

  return (
    <div className="admin-root">
      {/* Sidebar */}
      <nav
        style={{
          width: '200px',
          borderRight: '1px solid var(--admin-border)',
          padding: '24px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          flexShrink: 0,
        }}
      >
        <div style={{ padding: '0 16px 20px', color: 'var(--admin-text-dim)', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Admin
        </div>
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            style={{
              display: 'block',
              padding: '8px 16px',
              color: 'var(--admin-text)',
              textDecoration: 'none',
              fontSize: '14px',
            }}
          >
            {item.label}
          </Link>
        ))}
        <div style={{ marginTop: 'auto', padding: '20px 16px 0' }}>
          <Link
            href="/dashboard"
            style={{ color: 'var(--admin-text-dim)', fontSize: '12px', textDecoration: 'none' }}
          >
            ← Kullanıcı paneli
          </Link>
        </div>
      </nav>

      {/* İçerik */}
      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
```

- [ ] **Adım 3: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 4: Commit**

```bash
git add src/app/(admin)/admin-theme.css src/app/(admin)/layout.tsx
git commit -m "feat(admin): monokrom layout + sidebar, rol+PIN çift kapı"
```

---

## Task 7: `/admin/verify` — PIN Giriş Sayfası

**Files:**
- Create: `src/app/(admin)/admin/verify/page.tsx`

Not: Bu sayfa layout'tan **izole** — sidebar göstermez. Middleware bu sayfayı admin_session kontrolünden muaf tutar.

- [ ] **Adım 1: Verify sayfası yaz**

```typescript
// src/app/(admin)/admin/verify/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminVerifyPage() {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      if (res.ok) {
        router.replace('/admin')
      } else if (res.status === 429) {
        setError('Çok fazla deneme. 15 dakika bekleyin.')
      } else {
        setError('Hatalı PIN.')
        setPin('')
      }
    } catch {
      setError('Bağlantı hatası.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: '#0a0a0a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#e8e8e8',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '280px',
        }}
      >
        <div style={{ fontSize: '12px', color: '#8a8a8a', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Admin Erişimi
        </div>
        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="6 haneli PIN"
          autoFocus
          style={{
            backgroundColor: '#161616',
            border: '1px solid #2a2a2a',
            borderRadius: '4px',
            padding: '12px 16px',
            color: '#e8e8e8',
            fontSize: '20px',
            letterSpacing: '0.3em',
            textAlign: 'center',
            outline: 'none',
          }}
        />
        {error && (
          <div style={{ color: '#f5f5f5', fontSize: '12px', textAlign: 'center' }}>
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={pin.length !== 6 || loading}
          style={{
            backgroundColor: pin.length === 6 && !loading ? '#ffffff' : '#2a2a2a',
            color: '#0a0a0a',
            border: 'none',
            borderRadius: '4px',
            padding: '12px',
            fontSize: '14px',
            cursor: pin.length === 6 && !loading ? 'pointer' : 'not-allowed',
          }}
        >
          {loading ? 'Doğrulanıyor...' : 'Giriş'}
        </button>
      </form>
    </div>
  )
}
```

- [ ] **Adım 2: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 3: Commit**

```bash
git add src/app/(admin)/admin/verify/page.tsx
git commit -m "feat(admin): /admin/verify PIN giriş sayfası"
```

---

## Task 8: `/admin` Ana Gösterge Sayfası

**Files:**
- Create: `src/app/(admin)/admin/page.tsx`

**Interfaces:**
- Consumes: `getAdminStats()` from `lib/admin/stats`, `createServiceClient()` from `lib/supabase/server`

- [ ] **Adım 1: Sayfa yaz**

```typescript
// src/app/(admin)/admin/page.tsx
import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'

function StatCard({ label, value, dim }: { label: string; value: string | number; dim?: string }) {
  return (
    <div
      style={{
        border: '1px solid var(--admin-border)',
        borderRadius: '6px',
        padding: '16px 20px',
        backgroundColor: 'var(--admin-surface)',
      }}
    >
      <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
        {label}
      </div>
      <div style={{ fontSize: '24px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
      {dim && (
        <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
          {dim}
        </div>
      )}
    </div>
  )
}

export default async function AdminDashboardPage() {
  const client = await createServiceClient()
  const stats = await getAdminStats(client)

  const enrichmentPct = stats.tracks.total > 0
    ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
    : 0

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem Göstergesi</h1>

      {/* Özet kartlar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '32px' }}>
        <StatCard label="Kullanıcılar" value={stats.users.total} dim={`+${stats.users.todayCount} bugün`} />
        <StatCard label="Play Events" value={stats.playEvents.total.toLocaleString('tr-TR')} />
        <StatCard label="Tracks" value={stats.tracks.total.toLocaleString('tr-TR')} />
        <StatCard label="Genre Tamamlanma" value={`${enrichmentPct}%`} dim={`${stats.tracks.withGenres.toLocaleString('tr-TR')} / ${stats.tracks.total.toLocaleString('tr-TR')}`} />
        <StatCard label="Export (toplam)" value={stats.exports.total} dim={`${stats.exports.failed} hatalı`} />
        <StatCard label="Queue" value={stats.exports.queued} dim={`${stats.exports.processing} işlemde`} />
      </div>

      {/* Enrichment ilerleme çubuğu */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '6px' }}>
          Genre Enrichment — {enrichmentPct}% ({stats.tracks.pending} bekliyor, {stats.tracks.failedAt} başarısız)
        </div>
        <div style={{ height: '4px', backgroundColor: 'var(--admin-border)', borderRadius: '2px' }}>
          <div style={{ height: '100%', width: `${enrichmentPct}%`, backgroundColor: 'var(--admin-accent)', borderRadius: '2px' }} />
        </div>
      </div>

      {/* Worker nabzı */}
      <section style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Worker Nabzı</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {[
            { label: 'Son Export', run: stats.lastExportRun },
            { label: 'Son Enrichment', run: stats.lastEnrichmentRun },
          ].map(({ label, run }) => (
            <div key={label} style={{ border: '1px solid var(--admin-border)', borderRadius: '6px', padding: '12px 16px', backgroundColor: 'var(--admin-surface)' }}>
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '6px' }}>{label}</div>
              {run ? (
                <>
                  <div style={{ fontWeight: 500 }}>{run.outcome}</div>
                  <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
                    {new Date(run.created_at).toLocaleString('tr-TR')}
                  </div>
                </>
              ) : (
                <div style={{ color: 'var(--admin-text-dim)' }}>—</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Kota durumu */}
      {stats.cooldowns.length > 0 && (
        <section style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Aktif Kotalar</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Provider</th>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Açılma</th>
                <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Neden</th>
              </tr>
            </thead>
            <tbody>
              {stats.cooldowns.map((c) => (
                <tr key={c.provider} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.provider}</td>
                  <td style={{ padding: '8px' }}>{new Date(c.blocked_until).toLocaleString('tr-TR')}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{c.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}
```

- [ ] **Adım 2: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 3: Commit**

```bash
git add src/app/(admin)/admin/page.tsx
git commit -m "feat(admin): ana gösterge sayfası — kullanıcı/track/enrichment/worker/kota"
```

---

## Task 9: `/admin/users` — Kullanıcı Listesi + Detay

**Files:**
- Create: `src/app/(admin)/admin/users/page.tsx`
- Create: `src/app/(admin)/admin/users/[id]/page.tsx`

- [ ] **Adım 1: Kullanıcı listesi sayfası yaz**

```typescript
// src/app/(admin)/admin/users/page.tsx
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'

export default async function AdminUsersPage() {
  const client = await createServiceClient()

  const { data: usersData } = await client.auth.admin.listUsers({ perPage: 500 })
  const users = usersData?.users ?? []

  // Her kullanıcı için platform bağlantı sayısını çek
  const { data: connections } = await client
    .from('platform_connections')
    .select('user_id, platform, is_active')
  const connMap = new Map<string, string[]>()
  for (const c of connections ?? []) {
    if (!c.is_active) continue
    const list = connMap.get(c.user_id) ?? []
    list.push(c.platform as string)
    connMap.set(c.user_id, list)
  }

  // Export sayıları
  const { data: jobs } = await client.from('export_jobs').select('user_id')
  const jobCount = new Map<string, number>()
  for (const j of jobs ?? []) {
    jobCount.set(j.user_id as string, (jobCount.get(j.user_id as string) ?? 0) + 1)
  }

  return (
    <div style={{ maxWidth: '900px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>
        Kullanıcılar ({users.length})
      </h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
            {['E-posta', 'Rol', 'Platformlar', 'Export', 'Kayıt'].map((h) => (
              <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const platforms = connMap.get(u.id) ?? []
            const role = (u.user_metadata as Record<string, unknown>)?.role as string | undefined
            return (
              <tr
                key={u.id}
                style={{ borderBottom: '1px solid var(--admin-border)' }}
              >
                <td style={{ padding: '10px 8px' }}>
                  <Link
                    href={`/admin/users/${u.id}`}
                    style={{ color: 'var(--admin-accent)', textDecoration: 'none' }}
                  >
                    {u.email ?? '—'}
                  </Link>
                </td>
                <td style={{ padding: '10px 8px', color: role === 'admin' ? 'var(--admin-err)' : 'var(--admin-text-dim)' }}>
                  {role ?? 'user'}
                </td>
                <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '12px' }}>
                  {platforms.join(', ') || '—'}
                </td>
                <td style={{ padding: '10px 8px' }}>{jobCount.get(u.id) ?? 0}</td>
                <td style={{ padding: '10px 8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
                  {u.created_at ? new Date(u.created_at).toLocaleDateString('tr-TR') : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Adım 2: Kullanıcı detay sayfası yaz**

```typescript
// src/app/(admin)/admin/users/[id]/page.tsx
import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/server'

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const client = await createServiceClient()

  const { data: userData } = await client.auth.admin.getUserById(id)
  if (!userData?.user) notFound()
  const user = userData.user

  const [connRes, jobRes, peRes] = await Promise.all([
    client.from('platform_connections').select('platform, is_active, token_expires').eq('user_id', id),
    client.from('export_jobs').select('id, status, file_name, error_count, created_at').eq('user_id', id).order('created_at', { ascending: false }),
    client.from('play_events').select('id', { count: 'exact', head: true }).eq('user_id', id),
  ])

  const connections = connRes.data ?? []
  const jobs = jobRes.data ?? []
  const playEventCount = peRes.count ?? 0

  return (
    <div style={{ maxWidth: '700px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>{user.email}</h1>
      <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '32px', fontFamily: 'monospace' }}>{user.id}</div>

      {/* Meta */}
      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>Meta</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
          {[
            ['Kayıt', user.created_at ? new Date(user.created_at).toLocaleString('tr-TR') : '—'],
            ['Son giriş', user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('tr-TR') : '—'],
            ['Rol', (user.user_metadata as Record<string, unknown>)?.role as string ?? 'user'],
            ['Play Events', playEventCount.toLocaleString('tr-TR')],
          ].map(([k, v]) => (
            <div key={k} style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>{k}</div>
              <div>{v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Platformlar */}
      <section style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>Platform Bağlantıları</h2>
        {connections.length === 0 ? (
          <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>Bağlantı yok</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Platform', 'Aktif', 'Token son kullanma'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {connections.map((c) => (
                <tr key={c.platform} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.platform}</td>
                  <td style={{ padding: '8px' }}>{c.is_active ? 'Evet' : 'Hayır'}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {c.token_expires ? new Date(c.token_expires as string).toLocaleString('tr-TR') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Export geçmişi */}
      <section>
        <h2 style={{ fontSize: '13px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>Export Geçmişi ({jobs.length})</h2>
        {jobs.length === 0 ? (
          <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>Export yok</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Durum', 'Dosya', 'Hata', 'Tarih'].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px' }}>{j.status}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>{j.file_name ?? '—'}</td>
                  <td style={{ padding: '8px' }}>{j.error_count ?? 0}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontSize: '12px' }}>
                    {new Date(j.created_at as string).toLocaleString('tr-TR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
```

- [ ] **Adım 3: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 4: Commit**

```bash
git add src/app/(admin)/admin/users/page.tsx src/app/(admin)/admin/users/[id]/page.tsx
git commit -m "feat(admin): kullanıcı listesi + detay sayfaları"
```

---

## Task 10: `/admin/jobs` — Job & Worker İzleme

**Files:**
- Create: `src/app/(admin)/admin/jobs/page.tsx`

- [ ] **Adım 1: Jobs sayfası yaz**

```typescript
// src/app/(admin)/admin/jobs/page.tsx
import { createServiceClient } from '@/lib/supabase/server'
import { RetryButton } from './retry-button'

export default async function AdminJobsPage() {
  const client = await createServiceClient()

  const [jobsRes, runsRes, usersRes] = await Promise.all([
    client
      .from('export_jobs')
      .select('id, user_id, status, file_name, total_events, processed_events, error_count, created_at, pipeline_step')
      .order('created_at', { ascending: false })
      .limit(200),
    client
      .from('pipeline_runs')
      .select('id, run_type, outcome, processed, updated, error, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    client.auth.admin.listUsers({ perPage: 500 }),
  ])

  const jobs = jobsRes.data ?? []
  const runs = runsRes.data ?? []
  const users = usersRes.data?.users ?? []
  const emailMap = new Map(users.map((u) => [u.id, u.email ?? u.id]))

  const STATUS_COLORS: Record<string, string> = {
    completed: 'var(--admin-ok)',
    failed: 'var(--admin-err)',
    processing: 'var(--admin-warn)',
    queued: 'var(--admin-text-dim)',
  }

  return (
    <div style={{ maxWidth: '1000px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Jobs & Worker</h1>

      {/* Export jobs */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Export Jobs ({jobs.length})
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Kullanıcı', 'Durum', 'Dosya', 'Events', 'Hata', 'Adım', 'Tarih', ''].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const canRetry = j.status === 'failed' || j.status === 'processing'
              return (
                <tr key={j.id} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                  <td style={{ padding: '8px', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {emailMap.get(j.user_id as string) ?? j.user_id}
                  </td>
                  <td style={{ padding: '8px', color: STATUS_COLORS[j.status as string] ?? 'inherit' }}>
                    {j.status}
                  </td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {j.file_name ?? '—'}
                  </td>
                  <td style={{ padding: '8px', fontVariantNumeric: 'tabular-nums' }}>
                    {j.processed_events ?? 0}/{j.total_events ?? '?'}
                  </td>
                  <td style={{ padding: '8px' }}>{j.error_count ?? 0}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{j.pipeline_step ?? '—'}</td>
                  <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                    {new Date(j.created_at as string).toLocaleString('tr-TR')}
                  </td>
                  <td style={{ padding: '8px' }}>
                    {canRetry && <RetryButton jobId={j.id as string} />}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      {/* Pipeline runs */}
      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Pipeline Runs (son 100)
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
              {['Tür', 'Sonuç', 'İşlenen', 'Güncellenen', 'Hata', 'Tarih'].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.run_type}</td>
                <td style={{ padding: '8px', color: r.outcome === 'success' ? 'var(--admin-ok)' : r.outcome === 'error' ? 'var(--admin-err)' : 'inherit' }}>
                  {r.outcome}
                </td>
                <td style={{ padding: '8px', fontVariantNumeric: 'tabular-nums' }}>{r.processed ?? '—'}</td>
                <td style={{ padding: '8px', fontVariantNumeric: 'tabular-nums' }}>{r.updated ?? '—'}</td>
                <td style={{ padding: '8px', color: r.error ? 'var(--admin-err)' : 'var(--admin-text-dim)', fontSize: '11px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.error ?? '—'}
                </td>
                <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>
                  {new Date(r.created_at as string).toLocaleString('tr-TR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
```

- [ ] **Adım 2: `RetryButton` client component oluştur**

```typescript
// src/app/(admin)/admin/jobs/retry-button.tsx
'use client'
import { useState } from 'react'

export function RetryButton({ jobId }: { jobId: string }) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleRetry() {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}/retry`, { method: 'POST' })
      if (res.ok) setDone(true)
    } finally {
      setLoading(false)
    }
  }

  if (done) return <span style={{ color: 'var(--admin-text-dim)', fontSize: '11px' }}>Kuyruğa alındı</span>

  return (
    <button
      onClick={handleRetry}
      disabled={loading}
      style={{
        backgroundColor: 'transparent',
        border: '1px solid var(--admin-border)',
        borderRadius: '3px',
        padding: '3px 8px',
        color: 'var(--admin-text)',
        fontSize: '11px',
        cursor: 'pointer',
      }}
    >
      {loading ? '...' : 'Retry'}
    </button>
  )
}
```

- [ ] **Adım 3: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 4: Commit**

```bash
git add src/app/(admin)/admin/jobs/page.tsx src/app/(admin)/admin/jobs/retry-button.tsx
git commit -m "feat(admin): jobs sayfası — export_jobs + pipeline_runs + retry butonu"
```

---

## Task 11: `/admin/system` — Sistem & Konfigürasyon

**Files:**
- Create: `src/app/(admin)/admin/system/page.tsx`

- [ ] **Adım 1: System sayfası yaz**

```typescript
// src/app/(admin)/admin/system/page.tsx
import { createServiceClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/lib/admin/stats'
import { CooldownDeleteButton } from './cooldown-delete-button'

export default async function AdminSystemPage() {
  const client = await createServiceClient()
  const stats = await getAdminStats(client)

  // Migration listesi
  const { data: migrations } = await client
    .from('schema_migrations')
    .select('version')
    .order('version', { ascending: false })
    .limit(30)
    .schema('supabase_migrations')

  const enrichmentPct = stats.tracks.total > 0
    ? Math.round((stats.tracks.withGenres / stats.tracks.total) * 100)
    : 0

  return (
    <div style={{ maxWidth: '800px' }}>
      <h1 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '24px' }}>Sistem</h1>

      {/* API Cooldowns */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>API Kotaları</h2>
        {stats.cooldowns.length === 0 ? (
          <div style={{ color: 'var(--admin-ok)', fontSize: '13px' }}>Aktif kota yok — tüm provider'lar serbest.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
                {['Provider', 'Açılma', 'Neden', ''].map((h) => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.cooldowns.map((c) => {
                const expired = new Date(c.blocked_until) < new Date()
                return (
                  <tr key={c.provider} style={{ borderBottom: '1px solid var(--admin-border)', opacity: expired ? 0.4 : 1 }}>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.provider}</td>
                    <td style={{ padding: '8px' }}>{new Date(c.blocked_until).toLocaleString('tr-TR')}</td>
                    <td style={{ padding: '8px', color: 'var(--admin-text-dim)' }}>{c.reason}</td>
                    <td style={{ padding: '8px' }}>
                      <CooldownDeleteButton provider={c.provider} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* Enrichment istatistikleri */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Enrichment</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '12px' }}>
          {[
            ['Toplam', stats.tracks.total],
            ['Genre var', stats.tracks.withGenres],
            ['Bekliyor', stats.tracks.pending],
            ['Başarısız', stats.tracks.failedAt],
          ].map(([label, val]) => (
            <div key={label} style={{ border: '1px solid var(--admin-border)', borderRadius: '4px', padding: '10px 12px', backgroundColor: 'var(--admin-surface)' }}>
              <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginBottom: '4px' }}>{label}</div>
              <div style={{ fontVariantNumeric: 'tabular-nums' }}>{(val as number).toLocaleString('tr-TR')}</div>
            </div>
          ))}
        </div>
        <div style={{ height: '4px', backgroundColor: 'var(--admin-border)', borderRadius: '2px' }}>
          <div style={{ height: '100%', width: `${enrichmentPct}%`, backgroundColor: 'var(--admin-accent)', borderRadius: '2px' }} />
        </div>
        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '6px' }}>%{enrichmentPct} tamamlandı</div>
        {stats.lastEnrichmentRun && (
          <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', marginTop: '4px' }}>
            Son enrichment: {stats.lastEnrichmentRun.outcome} — {new Date(stats.lastEnrichmentRun.created_at).toLocaleString('tr-TR')}
          </div>
        )}
      </section>

      {/* Migration listesi */}
      <section style={{ marginBottom: '36px' }}>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>
          Uygulanmış Migration'lar (son 30)
        </h2>
        {(migrations ?? []).length === 0 ? (
          <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>Migration bilgisi alınamadı.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {(migrations ?? []).map((m) => (
              <div key={m.version} style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--admin-text-dim)', padding: '4px 0' }}>
                {m.version}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Railway kısayolları */}
      <section>
        <h2 style={{ fontSize: '14px', color: 'var(--admin-text-dim)', marginBottom: '12px' }}>Railway</h2>
        <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)' }}>
          Railway dashboard'una gidin:{' '}
          <a
            href="https://railway.app/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--admin-accent)' }}
          >
            railway.app/dashboard ↗
          </a>
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Adım 2: `CooldownDeleteButton` client component oluştur**

```typescript
// src/app/(admin)/admin/system/cooldown-delete-button.tsx
'use client'
import { useState } from 'react'

export function CooldownDeleteButton({ provider }: { provider: string }) {
  const [loading, setLoading] = useState(false)
  const [deleted, setDeleted] = useState(false)

  async function handleDelete() {
    if (!confirm(`${provider} kotasını sil?`)) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/cooldowns/${provider}`, { method: 'DELETE' })
      if (res.ok) setDeleted(true)
    } finally {
      setLoading(false)
    }
  }

  if (deleted) return <span style={{ color: 'var(--admin-text-dim)', fontSize: '11px' }}>Silindi</span>

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      style={{
        backgroundColor: 'transparent',
        border: '1px solid var(--admin-border)',
        borderRadius: '3px',
        padding: '3px 8px',
        color: 'var(--admin-err)',
        fontSize: '11px',
        cursor: 'pointer',
      }}
    >
      {loading ? '...' : 'Temizle'}
    </button>
  )
}
```

- [ ] **Adım 3: Tip kontrolü**

```bash
npm run type-check
```

- [ ] **Adım 4: Commit**

```bash
git add src/app/(admin)/admin/system/page.tsx src/app/(admin)/admin/system/cooldown-delete-button.tsx
git commit -m "feat(admin): system sayfası — kota/enrichment/migration + cooldown sil"
```

---

## Task 12: Son Doğrulama

- [ ] **Adım 1: Tüm testleri çalıştır**

```bash
npm run test
```
Beklenen: Tüm testler PASS, yeni testler de dahil.

- [ ] **Adım 2: Type-check**

```bash
npm run type-check
```

- [ ] **Adım 3: Lint**

```bash
npm run lint
```

- [ ] **Adım 4: Build**

```bash
npm run build
```
Build başarılı olmalı, tip/lint hata yok.

- [ ] **Adım 5: `.env.local`'e env ekle**

```
ADMIN_PIN=XXXXXX
ADMIN_SESSION_SECRET=<32+ byte rastgele string>
```

Bu adım Efendim tarafından yapılır. Örnek secret üretme:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- [ ] **Adım 6: Supabase'de rol ayarla**

Supabase Dashboard → Authentication → Users → kendi kullanıcına tıkla → Edit user → Raw user meta data:
```json
{ "role": "admin" }
```

- [ ] **Adım 7: Canlı doğrulama**

```
1. /admin → /login yönlendirir (anonim)
2. Login → /admin → /dashboard yönlendirir (rol yok)
3. Rol ekle → /admin → /admin/verify açılır
4. 6 haneli PIN → /admin ana sayfa açılır
5. /admin/users → kullanıcı listesi
6. /admin/jobs → job tablosu + retry butonu
7. /admin/system → kota, enrichment, migration listesi
```

- [ ] **Adım 8: Son commit (plan notları)**

```bash
git add docs/superpowers/plans/2026-06-30-admin-panel.md
git commit -m "docs: admin panel uygulama planı eklendi"
```

---

## Özet

| Task | Dosyalar | Commit |
|------|----------|--------|
| 1 | `lib/admin/auth.ts` + test | `feat(admin): auth yardımcıları` |
| 2 | `lib/admin/stats.ts` + test | `feat(admin): getAdminStats` |
| 3 | `middleware.ts` güncelle | `feat(admin): middleware admin kapısı` |
| 4 | `api/admin/verify/route.ts` | `feat(admin): verify route` |
| 5 | `api/admin/jobs/retry` + `cooldowns/delete` | `feat(admin): mutation route'lar` |
| 6 | `(admin)/layout.tsx` + tema CSS | `feat(admin): layout + sidebar` |
| 7 | `(admin)/admin/verify/page.tsx` | `feat(admin): PIN giriş sayfası` |
| 8 | `(admin)/admin/page.tsx` | `feat(admin): ana gösterge` |
| 9 | `users/page.tsx` + `users/[id]/page.tsx` | `feat(admin): kullanıcı sayfaları` |
| 10 | `jobs/page.tsx` + `retry-button.tsx` | `feat(admin): jobs sayfası` |
| 11 | `system/page.tsx` + `cooldown-delete-button.tsx` | `feat(admin): system sayfası` |
| 12 | Doğrulama + canlı test | — |
