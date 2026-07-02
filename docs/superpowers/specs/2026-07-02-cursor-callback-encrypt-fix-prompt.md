# Cursor'a Verilecek Prompt — Callback Token Encrypt Fix + Faz 2 Ön Bilgi

**Amaç:** Bu dosya, Cursor Agent moduna (Composer 2.5 veya Sonnet 5 — MAX
Mode kapalı yeterli) verilecek **kendi başına yeterli** prompt'u içerir.
Aşağıdaki `---` arası blok olduğu gibi Cursor'a yapıştırılabilir.

**Kapsam:** Faz 0-1 (Task 1-6) sonrası keşfedilen bir güvenlik açığının
düzeltilmesi — Spotify ve YT Music callback route'ları OAuth token'larını
**şifrelemeden düz metin** kaydediyor. Bu plan dosyasında yoktu, ayrı bir
tur olarak veriliyor. Faz 2 (Task 7-10) BU turda YOK — düzeltme bitip
onaylandıktan sonra ayrı bir prompt gelecek.

---

## KOPYALANACAK PROMPT

---

Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma) çalışıyorsun. `.cursor/rules/CURSOR.mdc`
dosyasındaki çalışma anayasasına uy (Türkçe, sade, plan-önce, sıfır
regresyon, küçük anlamlı commit'ler).

### Önce bilgi: TOKEN_ENCRYPTION_KEY artık mevcut

Önceki turda (Task 1 ön doğrulama) `TOKEN_ENCRYPTION_KEY`'i Railway'de
bulamamıştın. Bu artık çözüldü: Efendim bu key'i **3 ortama da** ekledi —
yerel `.env.local`, Vercel (Production + Preview), Railway (worker'ın 3
servisi). Sen bu key'i tekrar kontrol etmene gerek yok, zaten var kabul et.

### Bulunan gerçek bug (senin kapsamının dışındaydı, şimdi düzeltiyoruz)

`worker/app/services/token_cipher.py` (Python) ve
`src/lib/crypto/token-cipher.ts` (TS) — ikisi de AES-256-GCM ile
`encrypt()`/`decrypt()` sağlıyor, `TOKEN_ENCRYPTION_KEY` kullanıyor.

`src/lib/services/token-refresh.ts` bu token'ları DB'den okurken her zaman
`decrypt()` çağırıyor (satır 15, 67, 180). Ama iki callback route —
`src/app/api/spotify/callback/route.ts` (satır 70-71) ve
`src/app/api/yt-music/callback/route.ts` (satır 69-70) — token'ları
**hiç şifrelemeden**, doğrudan Spotify/Google'dan gelen ham `access_token`/
`refresh_token` string'ini `platform_connections` tablosuna yazıyor.

**Sonuç:** Kullanıcı Spotify/YT Music bağladığında token düz metin
kaydediliyor. Sonra `token-refresh.ts` veya worker'daki
`get_valid_spotify_token()` bu veriyi okuyup `decrypt()` çağırınca:
- TS tarafı: `decrypt()` `ciphertext.split(':')` bekliyor (`iv:tag:data`
  formatı), düz metin bu formatta olmadığı için **throw eder** →
  token refresh akışı çöker.
- Python tarafı: `decrypt_token()` `try/except` ile sessizce ciphertext'i
  olduğu gibi döndürüyor (bkz. `token_cipher.py:31-32`) — bu durumda
  düz metin zaten doğru döner (tesadüfen çalışır), ama bu güvenlik açığı
  hâlâ geçerli: token'lar DB'de şifresiz duruyor.

Bu, "Spotify bağladım ama yeni dinlediklerim gelmiyor" şikayetinin kök
nedenlerinden biri — token refresh sessizce başarısız oluyor.

### Görevin — TDD ile düzelt

**Sadece bu 2 dosyayı düzelt, başka hiçbir şeye dokunma:**
- `src/app/api/spotify/callback/route.ts`
- `src/app/api/yt-music/callback/route.ts`

Her ikisi için de aynı desen: DB'ye yazmadan önce `access_token` ve
(varsa) `refresh_token`'ı `@/lib/crypto/token-cipher`'daki `encrypt()`
ile şifrele.

#### Adım 1 — Spotify callback için başarısız test yaz

Dosya yok, oluştur: `src/app/api/spotify/callback/route.test.ts`

Mevcut desen için referans:
`src/app/api/spotify/connect/route.test.ts` dosyasını oku (mock yapısı,
`vi.mock` kullanımı, test client deseni için).

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET } from './route'
import { encrypt, decrypt } from '@/lib/crypto/token-cipher'

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(async () => ({ id: 'user-123' })),
}))

const upsertMock = vi.fn(async () => ({ error: null }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => ({ upsert: upsertMock }),
  })),
}))

vi.mock('@/lib/platform-auth', () => ({
  getAppOrigin: () => 'http://127.0.0.1:3847',
  oauthCookieOptions: () => ({ httpOnly: true, path: '/' }),
}))

const originalFetch = global.fetch

describe('GET /api/spotify/callback', () => {
  beforeEach(() => {
    upsertMock.mockClear()
    process.env.SPOTIFY_CLIENT_ID = 'test-client-id'
    process.env.SPOTIFY_CLIENT_SECRET = 'test-client-secret'
    process.env.TOKEN_ENCRYPTION_KEY = 'a'.repeat(32)
    global.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        access_token: 'raw-access-token',
        refresh_token: 'raw-refresh-token',
        expires_in: 3600,
      }),
    })) as unknown as typeof fetch
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  it('encrypts access_token and refresh_token before saving to DB', async () => {
    const req = new Request(
      'http://127.0.0.1:3847/api/spotify/callback?code=abc&state=xyz',
      { headers: { cookie: 'spotify_oauth_state=xyz' } },
    )
    await GET(req as never)

    expect(upsertMock).toHaveBeenCalledTimes(1)
    const savedRow = upsertMock.mock.calls[0][0]

    // Düz metin DEĞİL — şifreli olmalı
    expect(savedRow.access_token).not.toBe('raw-access-token')
    expect(savedRow.refresh_token).not.toBe('raw-refresh-token')

    // Ve decrypt edilince orijinal değere dönmeli
    expect(decrypt(savedRow.access_token)).toBe('raw-access-token')
    expect(decrypt(savedRow.refresh_token)).toBe('raw-refresh-token')
  })
})
```

Not: `req.cookies.get(...)` Next.js `NextRequest` tipine ihtiyaç duyar —
eğer `new Request(...)` testte cookie okumayı desteklemiyorsa, mevcut
`connect/route.test.ts` içindeki test request oluşturma desenini birebir
kullan (muhtemelen `next/server`'dan `NextRequest` import ediyordur).

#### Adım 2 — Testi çalıştır, FAIL olduğunu doğrula

Run: `npm run test -- src/app/api/spotify/callback/route.test.ts`
Expected: FAIL — `savedRow.access_token` hâlâ `'raw-access-token'` olacak
(çünkü henüz encrypt() çağrılmıyor).

#### Adım 3 — Minimal düzeltme

`src/app/api/spotify/callback/route.ts` içinde:

```typescript
import { getAppOrigin, oauthCookieOptions } from '@/lib/platform-auth'
import { encrypt } from '@/lib/crypto/token-cipher'
```

satır 70-71'i:

```typescript
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
```

şuna çevir:

```typescript
        access_token: encrypt(tokens.access_token),
        refresh_token: encrypt(tokens.refresh_token),
```

#### Adım 4 — Testi çalıştır, PASS olduğunu doğrula

Run: `npm run test -- src/app/api/spotify/callback/route.test.ts`
Expected: PASS

#### Adım 5 — Commit

```bash
git add src/app/api/spotify/callback/route.ts src/app/api/spotify/callback/route.test.ts
git commit -m "fix(auth): Spotify callback token'ları artık şifrelenerek kaydediliyor"
```

#### Adım 6 — Aynı deseni YT Music callback için tekrarla

`src/app/api/yt-music/callback/route.test.ts` oluştur (Adım 1'deki testin
birebir aynısı, sadece mock URL'i
`http://127.0.0.1:3847/api/yt-music/callback?code=abc&state=xyz`,
cookie `yt_oauth_state=xyz`, `refresh_token` opsiyonel olduğu için hem
"refresh_token var" hem "refresh_token yok (`null`)" durumunu test et —
`null` durumunda `encrypt()` çağrılmamalı, `null` olarak kalmalı).

`src/app/api/yt-music/callback/route.ts` satır 69-70'i:

```typescript
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
```

şuna çevir:

```typescript
        access_token: encrypt(tokens.access_token),
        refresh_token: tokens.refresh_token ? encrypt(tokens.refresh_token) : null,
```

`encrypt` import'unu ekle. Test FAIL → PASS döngüsünü burada da uygula,
sonra commit:

```bash
git add src/app/api/yt-music/callback/route.ts src/app/api/yt-music/callback/route.test.ts
git commit -m "fix(auth): YT Music callback token'ları artık şifrelenerek kaydediliyor"
```

### Sıfır regresyon kontrolü

Her commit sonrası: `npm run test` (tüm suite) çalıştır, mevcut testlerin
PASS sayısının düşmediğini doğrula. `npm run type-check` de çalıştır —
yeni `encrypt()` importu tip hatası vermemeli.

### ÖNEMLİ — Dokunma

- Bu turda **sadece 2 dosya + 2 yeni test dosyası**. `nightly_sync.py`,
  `spotify_token.py`, migration dosyası, `strategy.py` — hiçbirine
  dokunma, onlar zaten tamamlandı.
- Mevcut kullanıcıların DB'de zaten düz-metin kayıtlı token'ları var —
  bu prompt onları geriye dönük düzeltmiyor (migration/backfill kapsamda
  DEĞİL). Bu ayrı bir konu, şimdilik atlanıyor — mevcut kullanıcılar
  zaten yeniden bağlanana kadar sorunlu kalacak, bu bilinen bir sınırlama.

### Bittiğinde bana raporla

Şu formatta: Ne yaptım (2 dosya + testler) → Sonuç (toplam test sayısı,
kaç commit, type-check durumu) → Sıradaki adım (Faz 2'ye geçmeye hazır
mıyız).

---

## Efendim İçin Not

Bu prompt'u Cursor'a **Agent modunda** yapıştırın. Model **Composer 2.5**
veya **Sonnet 5** yeterli — küçük, net kapsamlı bir düzeltme.

**Bilinen sınırlama (Cursor'a da not edildi):** Bu düzeltme sadece
BUNDAN SONRA bağlanacak kullanıcılar için geçerli. Daha önce Spotify/YT
Music bağlamış olan kullanıcıların (muhtemelen sadece siz, Development
Mode limiti nedeniyle) token'ları hâlâ düz metin duruyor — worker
tarafında `decrypt_token()` sessizce fallback yaptığı için şu an
çalışıyor gibi görünse de, TS tarafında (`token-refresh.ts`) bu kayıtlar
için `decrypt()` **throw edecek**. Pratik çözüm: düzeltme sonrası
Spotify/YT Music'i **ayarlardan çıkarıp yeniden bağlayın** — böylece yeni
token şifreli kaydedilir. Bunu istemezseniz ayrı bir migration/backfill
görevi ekleyebiliriz, ama tek kullanıcı için yeniden bağlanmak daha
basit.

Rapor gelince buraya (Claude Code oturumuna) yapıştırın — birlikte
gözden geçirip Faz 2 (Task 7-10, Spotify recently-played) için yeni bir
Cursor prompt'u hazırlarım.
