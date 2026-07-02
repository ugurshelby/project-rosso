# Cursor'a Verilecek Prompt — Faz 4 (Task 14-15, Playlist CRUD + Yeni Scope)

**Amaç:** Bu dosya, Cursor Agent moduna verilecek **kendi başına yeterli**
prompt'u içerir. Aşağıdaki `---` arası blok olduğu gibi Cursor'a
yapıştırılabilir.

**Kapsam:** Sadece Faz 4 (Task 14-15) — Spotify OAuth scope genişletmesi
(playlist yazma izni) + track ekle/çıkar API route'u. **Task 16 ve
sonrasına DOKUNMA.**

**Ön koşul (tamamlandı, diskte doğrulandı):** Faz 0-3 bitti — 4 commit
(Faz 3), taban **288 test PASS** (worker tarafı). `spotify_playlists.py`,
`playlist_refresh_runner.py`, `playlist_refresh` cron'u hazır.

**ÖNEMLİ RİSK UYARISI:** Bu faz, Efendim'in Spotify bağlantısını yeniden
onaylamasını (re-consent) GEREKTİRİYOR — Task 14 OAuth scope'unu genişletir,
mevcut bağlı kullanıcılar yeni izin ekranı görecek. Task 15 kullanıcı
verisini (gerçek Spotify playlist'i) doğrudan değiştiren bir yazma
endpoint'i — dikkatli uygulanmalı.

---

## KOPYALANACAK PROMPT

---

Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma) çalışıyorsun. `.cursor/rules/CURSOR.mdc`
dosyasındaki çalışma anayasasına uy (Türkçe, sade, plan-önce, sıfır
regresyon, küçük anlamlı commit'ler).

**Görevin:** `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md`
dosyasındaki implementasyon planından **SADECE Task 14 ve Task 15**'i
(Faz 4: Playlist CRUD + Yeni Scope) uygula. **Task 16 ve sonrasına
DOKUNMA.**

### Önce oku (bu sırayla)

1. `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md` — Task
   14-15'i tam oku (satır 2035-2391). "Global Constraints" bölümü tüm
   plana uygulanıyor.
2. `src/app/api/spotify/connect/route.ts` — mevcut `SPOTIFY_SCOPES`
   tanımını gör (Task 14'te genişletilecek).
3. `src/app/api/spotify/connect/route.test.ts` — mevcut testin tam
   yapısını oku (import/mock deseni, `describe` bloğu) — Task 14'ün yeni
   testi bu dosyaya eklenecek, mevcut yapıya uymalı.
4. `src/lib/services/token-refresh.ts` — `ensureValidToken(userId, platform)`
   imzasını doğrula (Task 15'te kullanılacak, plan doğru varsayıyor).
5. **`src/lib/security/rate-limit.ts` — DİKKAT, planda BİR UYUMSUZLUK
   VAR, aşağıdaki "Bilinen Düzeltme" bölümüne bak.**
6. `.cursor/rules/CURSOR.mdc` — çalışma kuralların.

### BİLİNEN DÜZELTME — planın kodu bu noktada YANLIŞ, düzelterek uygula

Plandaki Task 15 kod bloğu `checkRateLimit(key)` tek parametreyle
çağrılıyor ve dönüş tipini `{ allowed, retryAfterMs }` varsayıyor. **Gerçek
fonksiyon imzası farklı:**

```typescript
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
}
```

Yani plandaki her `checkRateLimit(\`playlist-write:${user.id}\`)` çağrısını
`checkRateLimit(\`playlist-write:${user.id}\`, LIMIT, WINDOW_MS)` şeklinde
3 parametreyle çağır. Makul değerler: `LIMIT = 20`, `WINDOW_MS = 60_000`
(dakikada 20 yazma işlemi — playlist track ekleme/çıkarma için güvenli bir
üst sınır, projede başka bir yerde `checkRateLimit` kullanımı varsa onun
değerlerine bak ve tutarlı ol). Dönüş tipi kontrolünü de
`if (!rateLimit.allowed)` olarak bırak (bu kısım zaten doğru), sadece
`retryAfterMs` alanına referans varsa kaldır (gerçek tipte yok).

Ayrıca plandaki test dosyasında (Step 1) `checkRateLimit.mockReturnValue({
allowed: false, retryAfterMs: 5000 })` şeklindeki mock'ları da
`{ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 }` gerçek
tipine uydur.

### Uygulama kuralları

- **TDD, adım adım:** (1) başarısız test → (2) FAIL doğrula → (3) minimal
  implementasyon (yukarıdaki düzeltmeyle) → (4) PASS doğrula → (5) commit.
- **Task 14, Step 1:** Mevcut `route.test.ts` dosyasını DEĞİŞTİRME, sadece
  yeni bir test EKLE (dosyanın gerçek yapısını okuyup ona uygun yerleştir).
- **Task 15'teki RLS notu:** `playlists` tablosu update'i sorunsuz (RLS
  zaten kullanıcı kendi playlist'ini güncelleyebiliyor). Ama bu task'a
  "yeni track ekleme" (Rosso kataloğunda olmayan bir Spotify track'i
  `tracks` tablosuna INSERT etme) EKLEME — plan bunu bilerek kapsam dışı
  bırakıyor, `createServiceClient()` gerektirecek bir genişletme, şimdi
  YOK.
- **Her task sonunda commit at** — plan Step 5'lerdeki commit mesajlarını
  kullan (`Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`).
- **Sıfır regresyon:** Her task sonrası `npm run test` (TS tarafı, worker
  değil — bu faz tamamen TS/Next.js), taban test sayısı düşmemeli
  (Faz 0'daki callback fix sonrası 174'tü, o zamandan beri artmış
  olabilir — çalıştırıp gerçek tabanı gör).
- **`npm run type-check` de çalıştır** — checkRateLimit imza düzeltmesi
  tip hatası bırakmamalı.

### Task 14-15 kapsamı (özet, tam detay + düzeltilmiş kod plan dosyasında)

- **Task 14:** `src/app/api/spotify/connect/route.ts`'deki `SPOTIFY_SCOPES`
  listesine `playlist-modify-public`, `playlist-modify-private`,
  `playlist-read-collaborative`, `user-read-recently-played` eklenir.
  Test: yeni scope'ların OAuth redirect URL'inde olduğunu doğrular.
- **Task 15 `[FABLE 5 ÖNERİLİR — ama standart modelle de dikkatli
  uygulanabilir, plan zaten net]`:** `src/app/api/playlists/[id]/tracks/route.ts`
  (yeni) — `POST` (track ekle), `DELETE` (track çıkar, `snapshot_id` ile
  concurrent-change koruması). Her ikisi de: auth kontrolü →
  rate-limit → `ensureValidToken` → DB'den `platform_id`/`snapshot_id` oku
  → Spotify API çağrısı → `playlists.snapshot_id` güncelle.

### Bittiğinde bana raporla

Şu formatta: Ne yaptım (task 14-15 durumu, checkRateLimit düzeltmesini
nasıl uyguladığını özellikle belirt) → Sonuç (test sayısı, kaç commit,
type-check durumu) → Sıradaki adım (Faz 5'e — Task 16, nightly_sync
aktivasyonu — geçmeye hazır mıyız).

**Not:** Task 14'ün commit mesajı "Mevcut bağlı kullanıcılar yeniden onay
(re-consent) ekranı görecek" diyor — bu gerçek bir kullanıcı etkisi,
raporunda bunu Efendim'e tekrar hatırlat.

---

## Efendim İçin Not

Bu prompt'u Cursor'a **Agent modunda** yapıştırın. Model **Composer 2.5**
veya **Sonnet 5** yeterli — `checkRateLimit` imza uyuşmazlığı net bir
şekilde prompt'ta çözümüyle birlikte belirtildi, Cursor'un kendi başına
keşfetmesine gerek yok.

**Bu faz sonrası kullanıcı etkisi:** Task 14 tamamlanınca, Spotify OAuth
scope'u genişleyecek. **Sizin Spotify bağlantınızı üçüncü kez yeniden
bağlamanız gerekecek** (ilk seferinde callback fix için, bu seferki
playlist yazma izni için) — yeni scope'lar önceki bağlantıya otomatik
eklenmiyor, OAuth akışı yeniden çalıştırılmalı.

**Task 15 (playlist yazma) canlı test önerisi:** Bu endpoint gerçek
Spotify playlist'inizi değiştirir. Cursor raporu gelince, gerçek bir API
çağrısı yapmadan önce (örn. Postman/curl ile POST/DELETE denemeden önce)
kodu birlikte gözden geçirelim — düşük riskli bir test playlist'i
üzerinde deneyin, ana playlist'lerinizde değil.

Rapor gelince buraya (Claude Code oturumuna) yapıştırın — birlikte gözden
geçirip Faz 5 (Task 16, nightly_sync aktivasyonu) için yeni bir Cursor
prompt'u hazırlarım.
