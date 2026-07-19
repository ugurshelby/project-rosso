# Admin Paneli — Ops & Gözlemlenebilirlik Merkezi

> Tasarım tarihi: 2026-06-30 · Branch: `feature/phase-5` · Model: Opus 4.8
> Bağlam: Sistem (worker cron, enrichment, 11.227 track, 122.996 play_event)
> olgunlaştı. Yakında gerçek kullanıcılar gelecek; sosyal modül (P7–P9) ile
> veri ve kullanıcı sayısı katlanacak. Tek bir yönetim yüzeyi olmadan sistem
> kör uçacak: kim kayıt oldu, hangi job takıldı, enrichment nerede, kota açık mı
> — hiçbiri görünmüyor. Bu spec, tek kişilik (Efendim) bir admin paneli kurar:
> her şeyi gör, hatayı bul, müdahale et.
> Onay: Efendim, tasarımı bölüm bölüm onayladı (Yaklaşım A — ayrı `(admin)` route grubu).

---

## 1. Amaç & Kapsam

**Amaç:** Efendim'in tek bakışta sistemin sağlığını görmesi, sorunun nerede/neden
olduğunu anlaması, ve gerektiğinde müdahale etmesi (job yeniden kuyruğa alma,
cooldown temizleme). Estetikten çok **okunabilirlik, ulaşılabilirlik, kontrol**.

**Kapsam (bu spec):**
- Tek kişilik erişim (rol = admin + 6 haneli PIN).
- 4 sayfa: Ana gösterge / Kullanıcılar / Jobs / Sistem.
- Salt-okuma ağırlıklı + iki müdahale aksiyonu (job retry, cooldown temizle).
- Monokrom tema, kullanıcı panelinden tam izole.

**Kapsam dışı (YAGNI — sonraki spec'ler):**
- Çok kullanıcılı rol/yetki sistemi (moderatör, destek rolü).
- Kullanıcı banlama, içerik moderasyonu (sosyal modül gelince).
- Grafik/zaman-serisi dashboardlar (şimdilik sayı + tablo yeterli).
- Audit log (kim ne zaman hangi admin aksiyonunu yaptı) — tek kişi olduğu için ertelenir.
- E-posta/bildirim entegrasyonu (alarm).

---

## 2. Güvenlik & Erişim Mimarisi (İki Katman)

### Katman 1 — Supabase Auth + Rol

Admin kullanıcısının Supabase `user_metadata`'sına `role: 'admin'` elle yazılır
(Supabase Dashboard → Authentication → kullanıcı → metadata). DB migration yok;
`auth.users.raw_user_meta_data` JSONB alanında yaşar.

Erişim kontrolü iki yerde:
- **Middleware** (`src/lib/supabase/middleware.ts`): `/admin/*` path'i için
  `user.user_metadata.role !== 'admin'` → `/dashboard`'a sessiz redirect
  (admin olmayan biri URL'i bilse bile içeri giremez, "admin var" sinyali de almaz).
- **Layout** (`src/app/(admin)/layout.tsx`): server-side ikinci doğrulama —
  middleware atlanırsa (edge-case) yine de korur (defense-in-depth).

### Katman 2 — 6 Haneli PIN

Rol doğrulandıktan sonra ikinci kapı: PIN.

- PIN değeri **`.env.local` + Railway/Vercel env**'de: `ADMIN_PIN` (6 hane).
  DB'ye **yazılmaz**, client'a **gönderilmez**.
- `/admin/verify` sayfası PIN ister. `POST /api/admin/verify` doğrular.
- Doğruysa: `httpOnly`, `secure`, `sameSite=strict` cookie set edilir
  (`admin_session`), **8 saat** TTL. Değer: imzalı bir token (HMAC, `jose`
  zaten projede var — `ADMIN_SESSION_SECRET` env ile imzalanır).
- Admin layout her request'te bu cookie'yi doğrular (imza + süre). Geçersiz/süresi
  dolmuş → `/admin/verify`'a yönlendirir.

### Brute-force Koruması

PIN denemesi sunucu belleğinde IP başına sayılır: **5 yanlış → 15 dk kilit**.
Basit in-memory `Map<ip, {count, until}>` (modül seviyesi). Railway/Vercel
yeniden deploy'da sıfırlanır — tek kişilik panel için kabul edilebilir; kalıcı
store (DB/Redis) YAGNI. (Not: serverless'te instance başına ayrı sayaç olabilir;
6 haneli PIN + rol katmanı zaten yeterli güvenlik, bu sadece ek yavaşlatma.)

### Middleware Akışı (özet)

```
/admin/* isteği:
  1. Supabase user var mı?            → hayır → /login?next=...
  2. user_metadata.role === 'admin'? → hayır → /dashboard (sessiz)
  3. (verify sayfası hariç) admin_session cookie geçerli mi? → hayır → /admin/verify
  4. geç
```

`/admin/verify` ve `/api/admin/verify` adım 3'ten muaf (yoksa sonsuz döngü).

---

## 3. Route & Dosya Yapısı

```
src/app/(admin)/
├── layout.tsx              — rol + PIN-cookie doğrulama, monokrom tema, admin sidebar
├── admin-theme.css         — admin-scope monokrom token'ları
├── admin/
│   ├── page.tsx            — Ana gösterge paneli
│   ├── verify/
│   │   └── page.tsx        — PIN giriş ekranı (sidebar'sız, minimal)
│   ├── users/
│   │   ├── page.tsx        — Kullanıcı listesi
│   │   └── [id]/
│   │       └── page.tsx    — Kullanıcı detay
│   ├── jobs/
│   │   └── page.tsx        — export_jobs + pipeline_runs
│   └── system/
│       └── page.tsx        — cooldowns, enrichment stats, migrations

src/app/api/admin/
├── verify/route.ts                  — POST: PIN doğrula → cookie set
├── jobs/[id]/retry/route.ts         — POST: export_jobs.status='queued'
└── cooldowns/[provider]/route.ts    — DELETE: api_cooldowns satırı sil

src/lib/admin/
├── auth.ts            — requireAdmin() (rol+cookie), verifyPin(), session token imza/doğrula
├── auth.test.ts
├── stats.ts           — getAdminStats() (service client ile özet sayılar)
└── stats.test.ts
```

**Veri okuma kalıbı:** Sayfalar **Server Component**; veriyi doğrudan
`createServiceClient()` ile çeker (RLS bypass — admin tüm kullanıcıların verisini
görmeli). Sadece iki **mutation** (retry, cooldown sil) API route üzerinden, her
biri başında `requireAdmin()` çağırır. Salt-okuma için ekstra API route'u açmaya
gerek yok — Server Component zaten sunucuda güvenli çalışır ve `requireAdmin()`
layout'ta zaten geçilmiş olur.

> **Karar gerekçesi:** Salt-okuma sayfaları service client'ı server'da doğrudan
> kullanır (daha az kod, daha az yüzey). Mutation'lar API route'ta çünkü POST/DELETE
> için açık `requireAdmin()` kapısı isteriz. CSRF koruması: `sameSite=strict`
> cookie + `Origin` header doğrulaması (route handler başında origin ≠ app origin
> ise reddet); ek CSRF token YAGNI (tek kullanıcı, strict cookie yeterli).

---

## 4. Sayfa İçerikleri & Veri Kaynakları

### 4.1 `/admin` — Ana Gösterge Paneli

Tek ekranda sistem nabzı. `getAdminStats()` tek çağrısı + son pipeline_runs.

| Kart | Veri | Kaynak |
|------|------|--------|
| Kullanıcılar | toplam, bugün kayıt | `auth.admin.listUsers()` (sayım) |
| Export | toplam job, durum dağılımı (queued/processing/completed/failed) | `export_jobs` GROUP BY status |
| Play events | toplam | `play_events` count |
| Tracks | toplam, with_genres, pending, failed_at | `tracks` koşullu count |
| Enrichment ilerleme | with_genres / total → yüzde çubuğu | yukarıdaki |
| Worker nabzı | son export run + son enrichment run (zaman + outcome) | `pipeline_runs` son satırlar |
| Kota | her provider için bloklu mu, ne zamana kadar | `api_cooldowns` |
| Son 5 pipeline_run | run_type, outcome, processed, updated, error | `pipeline_runs` ORDER BY created_at DESC LIMIT 5 |

### 4.2 `/admin/users` — Kullanıcı Yönetimi

- Liste: email, kayıt tarihi, `user_metadata.role` (admin rozeti), platform
  bağlantıları (Spotify/YT — `platform_connections`), export sayısı.
- Kaynak: `auth.admin.listUsers()` + `platform_connections` + `export_jobs` JOIN
  (uygulama tarafında user_id ile eşleştirilir).
- Satıra tıkla → `/admin/users/[id]`.

**`/admin/users/[id]` — Detay:**
- Kullanıcı meta (email, id, kayıt, son giriş).
- Platform bağlantıları: platform, aktif mi, token son kullanma.
- Export geçmişi: tüm `export_jobs` (status, dosya, tarih, hata).
- Veri özeti: bu kullanıcıya ait `play_events` sayısı.

### 4.3 `/admin/jobs` — Job & Worker İzleme

- **export_jobs tablosu:** status filtresi (sekme: hepsi / queued / processing /
  completed / failed). Kolonlar: user (email), file_name, status, total/processed
  events, error_count, created_at, pipeline_step.
- `failed` veya uzun süre `processing`'de takılı job → **"Yeniden Kuyruğa Al"**
  butonu → `POST /api/admin/jobs/[id]/retry` → `status='queued'`,
  `recovery_queued_at=null` set.
- **pipeline_runs tam listesi** (sayfalı, son 100): run_type, outcome, stats
  (processed/updated), error, created_at. Hatalı satırda error açılır panel.

### 4.4 `/admin/system` — Sistem & Konfigürasyon

- **api_cooldowns:** her satır — provider, blocked_until, reason. Süresi geçmişse
  soluk. Her birine **"Temizle"** butonu → `DELETE /api/admin/cooldowns/[provider]`.
- **Enrichment istatistikleri:** with_genres / pending / failed_at / total +
  son enrichment run zamanı. (`/admin` ile paylaşılan `getAdminStats()`.)
- **Migration listesi:** `supabase_migrations.schema_migrations` tablosundan
  uygulanmış migration'lar (version + name). Salt okuma — "hangi migration canlı".
  (Bu, `public.migration_jobs` ile **karıştırılmamalı** — o, kullanıcı kütüphane
  taşıma işleridir; burada kastedilen Supabase'in DB şema migration kayıtlarıdır.)
- **Railway kısayolları:** Railway dashboard'a dış linkler (statik, env'den URL).

---

## 5. Tema & UI (Monokrom)

Admin layout'a **scope'lu** CSS değişkenleri (`admin-theme.css`), mevcut palet
sistemini (`palette-v1/v2/...`) etkilemez:

```css
.admin-root {
  --admin-bg:       #0a0a0a;
  --admin-surface:  #161616;
  --admin-border:   #2a2a2a;
  --admin-text:     #e8e8e8;
  --admin-text-dim: #8a8a8a;
  --admin-accent:   #ffffff;   /* vurgu = beyaz, renk yok */
  --admin-ok:       #d4d4d4;   /* başarı bile nötr gri-beyaz */
  --admin-warn:     #bdbdbd;
  --admin-err:      #f5f5f5;   /* hata = en parlak metin (renk değil, parlaklık) */
}
```

> **İlke:** Renk yok, **parlaklık hiyerarşisi** var. Önemli olan en parlak. Hata
> kırmızı değil, *en okunabilir*. WCAG AA kontrast korunur (project rules kuralı).
> Tablo-yoğun, satır-aralığı ferah, monospace sayılar (`JetBrains Mono` — zaten yüklü).

- **Sidebar:** sol dar dikey — Ana / Kullanıcılar / Jobs / Sistem + "Kullanıcı
  paneline dön" linki. İkon + metin (lucide-react).
- **Layout:** masaüstü öncelikli (admin aracı). Mobil bozulmaz ama optimize edilmez.
- **Veri tabloları:** sade, zebra yok (parlaklık ile ayrım), sticky header,
  hover'da satır hafif aydınlanır.

---

## 6. Yeni Kod Birimleri (Sorumluluklar)

| Birim | Sorumluluk | Bağımlılık |
|-------|-----------|-----------|
| `lib/admin/auth.ts` | `requireAdmin()` (rol+cookie doğrula, değilse redirect/401); `verifyPin(pin)`; `signAdminSession()`/`verifyAdminSession()` (jose HMAC) | jose, supabase server |
| `lib/admin/stats.ts` | `getAdminStats()` → tek nesne: user/export/track/enrichment özeti | service client |
| `(admin)/layout.tsx` | rol+PIN kapısı, tema, sidebar | auth.ts |
| `api/admin/verify` | PIN doğrula, rate-limit, cookie set | auth.ts |
| `api/admin/jobs/[id]/retry` | job'u queued'a al | auth.ts, service client |
| `api/admin/cooldowns/[provider]` | cooldown satırı sil | auth.ts, service client |

Her birim tek sorumlu, enjekte edilebilir bağımlılık, izole test edilebilir.

---

## 7. Test Stratejisi (TDD)

**Saf/izole testler (gerçek DB yok):**
- `verifyPin`: doğru/yanlış PIN, env yokken güvenli reddetme.
- `signAdminSession`/`verifyAdminSession`: imza tutarlı, süresi geçmiş token
  reddedilir, kurcalanmış token reddedilir.
- Rate-limit: 5 deneme sonrası kilit, süre dolunca açılma.
- `requireAdmin`: rol yok → redirect/401; cookie yok → verify'a; ikisi de var → geç.

**Stats testi (fake service client):**
- `getAdminStats`: koşullu sayımlar doğru alanlara map ediliyor.

**Route testleri (fake client + auth mock):**
- `verify`: doğru PIN → 200 + Set-Cookie; yanlış → 401; kilitli → 429.
- `jobs/[id]/retry`: admin değil → 401; admin → status='queued' yazılıyor.
- `cooldowns/[provider]`: admin → satır siliniyor.

**Mevcut suite sıfır regresyon:** middleware değişikliği mevcut auth testlerini
(`route-access.test.ts`) kırmamalı; `/admin` PROTECTED_PATHS'e değil, ayrı admin
mantığına bağlanır.

---

## 8. Migration Etkisi

**GEREKMEZ.**
- Rol: `auth.users.raw_user_meta_data` (mevcut JSONB), elle yazılır.
- PIN/secret: env (`ADMIN_PIN`, `ADMIN_SESSION_SECRET`).
- Tüm okumalar mevcut tablolardan (`export_jobs`, `pipeline_runs`, `api_cooldowns`,
  `tracks`, `play_events`, `platform_connections`).
- Migration listesi: `supabase_migrations.schema_migrations` (Supabase yönetir, salt-okuma).

Yeni tablo/kolon/RPC yok.

---

## 9. Yeni Env Değişkenleri

| Değişken | Nerede | Açıklama |
|----------|--------|----------|
| `ADMIN_PIN` | `.env.local` + Vercel | 6 haneli PIN (string, baştaki sıfır korunur) |
| `ADMIN_SESSION_SECRET` | `.env.local` + Vercel | admin_session cookie imza anahtarı (rastgele 32+ bayt) |

Worker'a (Railway) **gerekmez** — admin paneli yalnızca Next.js/Vercel tarafında.
`.env.local`'e eklenecek; Efendim Vercel'e elle girecek (project rules: env Efendim onayı).

---

## 10. Güvenlik & Sıfır Regresyon

- Service client yalnızca server-side (mevcut kalıp); anon key client'ta kalır.
- PIN ve session secret asla client'a sızmaz; cookie `httpOnly`.
- Admin route'ları middleware + layout çift kapı; admin olmayan "var olduğunu" bile görmez.
- Mevcut dashboard/auth akışı **dokunulmaz**; middleware'e yalnızca `/admin` dalı eklenir.
- Mutation'lar (retry, cooldown sil) idempotent ve geri-dönüşü güvenli.
- Salt-okuma sayfalar veri değiştirmez.

---

## 11. Dağıtım & Doğrulama

1. TDD ile birim birim (auth → stats → layout → sayfalar → mutation route'ları).
2. `npm run type-check`, `lint`, `test`, `build` yeşil (sıfır regresyon).
3. Efendim env'leri Vercel'e girer + Supabase'de kendi kullanıcısına `role:admin` yazar.
4. Canlı doğrulama: `/admin` → /login (anonim), role yokken → /dashboard,
   role varken → /admin/verify → PIN → panel açılır.
5. Her sayfanın gerçek veriyi gösterdiği gözle teyit edilir (11.227 track, jobs, cooldowns).

---

## 12. Açık Sorular / İleride

- **Audit log:** Çok kullanıcılı olunca kim ne yaptı izlenmeli (ayrı spec).
- **Rol genişlemesi:** moderatör/destek rolleri → `role` enum'una değer ekleme + middleware matrisi.
- **Alarm:** kritik hata (job çok kez failed, kota uzun süre açık) → e-posta/push (sosyal modül sonrası).
- **Gerçek-zamanlı:** şu an sayfa yenilemeli; Supabase Realtime ile canlı job akışı (gerekirse).
