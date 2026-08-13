# FAZ GÜVENLİK & GÖRÜNÜRLÜK PAKETİ (2026-08-13)

> Efendim'in gece oturumu talimatı: CSP nonce · ADMIN-GÖRÜNÜRLÜK v3 ·
> ADMIN-V2 kontrol kulesi · FAZ GÜVENLİK **tek paket** olarak, mühendislik
> disipliniyle. Bağımsız karar yetkisi verildi; öncelik **sağlam mimari**.
>
> Bu belge **ölçümle** açılır — hiçbir madde varsayıma dayanmıyor.

---

## 0. FAZ 0 — Ölçülen mevcut durum (kanıt)

Plan yazmadan önce dört alanın da gerçek zemini canlıda ölçüldü.

### 0.1 🔴 CSP nonce — kök neden BULUNDU

Ana plan *"Next 16.2.9'da altyapı var ama nonce istek başına üretilmeli"*
diyordu. Kaynak koddan doğrulandı ve **kök neden kesinleşti**:

`node_modules/next/dist/server/app-render/app-render.js:168`

```js
const csp = headers['content-security-policy'] || headers['content-security-policy-report-only'];
const nonce = typeof csp === 'string' ? getScriptNonceFromHeader(csp) : undefined;
```

Buradaki `headers` = **gelen isteğin (request) başlıkları**.

2026-07-08 denemesi `next.config.ts` içindeki statik `headers()` ile
yapılmıştı — o fonksiyon **yalnız response'a** başlık yazar. Next nonce'u
request'te aradı, bulamadı, hydration script'lerine `nonce` özniteliği
basmadı; ama CSP `'nonce-...'` içerdiği için tarayıcı `'unsafe-inline'`i
yok saydı → **tüm inline hydration script'leri bloklandı** → client
bileşenler dondu.

> Ders: *"Nonce'lu CSP Next 16'da çalışmıyor"* iddiası **yanlıştı**.
> Çalışmayan şey, nonce'un yanlış yere (response) yazılmasıydı.

**Zemin avantajı (ölçüldü):** `src/` ve `apps/admin/src/` içinde
`dangerouslySetInnerHTML` ve elle yazılmış `<script>` **sıfır**. Yani
nonce'lanması gereken tek şey Next'in kendi ürettiği script'ler — Next
bunu request header'ından nonce okuyunca otomatik yapıyor.

### 0.2 🔴 Railway token'ları GEÇERSİZ — hafıza kaydı yanlış

Ana plan v3 için *"`RAILWAY_TOKEN` `.env.local`'de hazır"* diyordu.
Canlıda ölçüldü (Railway GraphQL `backboard.railway.com/graphql/v2`):

| Token | Bearer | Project-Access-Token |
| --- | --- | --- |
| `RAILWAY_TOKEN` (36 char) | `Not Authorized` | `Not Authorized` |
| `RAILWAY_ADMIN_TOKEN` (36 char) | `Not Authorized` | `Not Authorized` |

Railway MCP de aynı şeyi söylüyor: `Unauthorized. Please run railway login`.

**Sonuç:** v3'ü Railway API'sine bağlamak **bugün imkânsız**. Token
yenilenmesi Efendim'in panel işi. Mimari karar: v3, Railway'e **bağımlı
olmayan** bir omurga üzerine kurulur; Railway katmanı sonradan token
gelince takılabilecek şekilde ayrı tutulur.

### 0.3 🔴 İKİ GERÇEK ÜRETİM SORUNU — panel bunları GÖREMİYOR

`pipeline_runs` (33.793 satır) canlıda tarandı:

**(a) Sessiz ölüm — `playlist_reco_pkg` 52 saattir koşmuyor**

```
playlist_reco_pkg | son koşu: 2026-08-11 06:04 | 52,4 saat önce | son 7 günde 4 (7 olmalıydı)
```

Günlük bir cron; iki gündür hiç koşmamış. Panelde **hiçbir uyarı yok**,
çünkü panel yalnız *var olan* hata kayıtlarına bakıyor — *olmayan koşu*
hiçbir yerde iz bırakmıyor.

**(b) Kalıcı `partial` — `taste_refresh` 7 gündür her gece hata alıyor**

```
2026-08-13 04:05 | partial | {"errors":1,"users_processed":32}
2026-08-12 04:01 | partial | {"errors":3,"users_processed":30}
2026-08-09 04:02 | partial | {"errors":1,"users_processed":32}
2026-08-08 04:05 | partial | {"errors":1,"users_processed":32}
2026-08-07 04:04 | partial | {"errors":1,"users_processed":32}
```

Her gece 1-3 kullanıcının taste yenilemesi başarısız. `outcome='partial'`
ne `success` ne `error` — panelin hata akışı `system_logs`'a baktığı için
bu **tamamen görünmez**.

> Bu iki bulgu v3'ün varlık sebebini kanıtlıyor: mevcut panel
> **"hata var mı"** diye soruyor, **"beklenen iş koştu mu"** diye sormuyor.
> `cron-empty-skipped-kanit-degildir` dersinin devamı: *bir koşunun
> yokluğu da bir sinyaldir.*

### 0.4 ✅ Güvenlik zemini — mevcut hâl sağlam

Yeniden ölçüldü, aşağıdakiler **zaten doğru** (bozmayacağız):

- `middleware.ts` pipeline: rate-limit → oturum (`runMiddlewarePipeline`)
- Admin: 2 katmanlı kapı (Supabase rolü `app_metadata` + PIN oturumu)
- `hasAuthCookie` erken çıkışı — ~350 bin gereksiz `getUser()` çağrısını eler
- `productionBrowserSourceMaps: false` · `removeConsole` · HSTS · frame-ancestors
- Supabase advisor 154 bulgusu 2026-08-10'da tek tek değerlendirilmiş
  (`docs/decisions/uretim-oncesi-guvenlik-denetimi.md`) — 1 gerçek bulgu
  kapatılmış, kalanlar bilinçli mimari karar

**Gerçek boşluklar (bu turda kapatılacak):**

1. `script-src 'unsafe-inline'` — XSS korumasını fiilen kapatıyor (FAZ 1)
2. `apps/admin` **CSP'siz** — `next.config.ts`'inde hiç güvenlik başlığı yok
   (ölçüldü); en yetkili yüzey en korumasız olan
3. Admin'de rate-limit yok — PIN uçları brute-force'a açık

---

## 1. FAZ 1 — CSP nonce (istek başına, middleware)

**Hedef:** `script-src 'unsafe-inline'` kalksın, yerine istek başına nonce.

**Mimari karar — neden middleware:** Next nonce'u *request* header'ından
okuyor (§0.1). Middleware, request header'ını değiştirebilen tek yer.

Akış:
1. Middleware her istekte kriptografik rastgele nonce üretir (`crypto.getRandomValues`, base64)
2. CSP dizesini bu nonce'la kurar
3. Nonce'lu CSP'yi **request** header'ına yazar → Next okur, script'lere basar
4. Aynı CSP'yi **response** header'ına da yazar → tarayıcı uygular
5. `next.config.ts`'ten statik `Content-Security-Policy` **kaldırılır** (çakışma olmasın)

**Riskler ve karşı önlemler (production beyaz ekran riski gerçek):**

| Risk | Önlem |
| --- | --- |
| Statik/prerender sayfalarda nonce tutmaz | Nonce yalnız **dinamik** yanıtlarda anlamlı; statik sayfalar için `'strict-dynamic'` yerine güvenli geri düşüş kurulur |
| Middleware matcher `_next/static`'i dışlıyor | Zaten script dosyaları harici (`src`'li), inline değil → nonce gerekmez |
| Yanlış giderse tüm site donar | **Rapor-only kademesi**: önce `Content-Security-Policy-Report-Only` ile mi? → HAYIR, çünkü Next her iki başlığı da okur (§0.1'deki `||`). Bunun yerine **`CSP_NONCE_MODE` env kapısı** ile anında geri dönüş |
| `style-src` | Tailwind inline stil üretiyor → `'unsafe-inline'` **korunur** (bilinçli, script kadar kritik değil) |

**Geri dönüş planı:** `CSP_NONCE_MODE=off` env değişkeni ile eski
davranışa **kod değişmeden** dönülür. Vercel'de tek değişken, anında etkili.

- [ ] `src/lib/security/csp.ts` — tek kaynak CSP kurucu + nonce üretici
- [ ] `src/lib/middleware/csp.ts` — pipeline adımı (request+response header)
- [ ] `middleware.ts` pipeline'a eklenir (sıra: CSP → rate-limit → oturum)
- [ ] `next.config.ts` statik CSP kaldırılır, diğer başlıklar kalır
- [ ] Testler: nonce formatı, benzersizlik, mode kapısı, direktif bütünlüğü

## 2. FAZ 2 — ADMIN-GÖRÜNÜRLÜK v3 (cron nöbetçisi)

**Hedef:** §0.3'teki iki sorunu panel **kendiliğinden** göstersin.

Railway API erişilemediği için (§0.2) v3'ün omurgası `pipeline_runs`
üzerine kurulur — bu **daha sağlam** bir kaynak: Railway "deploy ayakta"
der ama işin *koştuğunu* söylemez; `pipeline_runs` işin gerçekten
koştuğunu söyler.

- [ ] `apps/admin/src/lib/admin/cron-watch.ts`
  - Beklenen cron envanteri (run_type → beklenen periyot saat)
  - **Sessiz ölüm tespiti:** `now() - son_koşu > periyot × tolerans` → `stale`
  - **Partial tespiti:** son N koşuda `outcome='partial'` → `degraded`
  - **Bilinmiyor ≠ iyi:** sorgu patlarsa `unknown`, sessizce "ok" dönmez (D1-D4 dersi)
- [ ] Test: eşik mantığı, tolerans, unknown yolu
- [ ] `/admin/system` sayfasına "Cron nöbetçisi" bölümü — **en üstte**, arıza önce

## 3. FAZ 3 — ADMIN-V2 (kontrol kulesi)

**Hedef:** *"Rosso çökse bile admin ayakta kalmalı"* — ayrı hata sınırları.

Ölçüldü: `/admin/system` şu an **tek `Promise.all`** ile 3 veri kaynağı
çekiyor. Biri patlarsa **tüm sayfa** çöker — kontrol kulesinin kör olduğu an.

- [ ] Her bölüm kendi hata sınırında; biri düşerse diğerleri çalışır
- [ ] `Promise.allSettled` — bir kaynak patlasa da sayfa ayakta
- [ ] Tek bakışta sağlık özeti (üstte): worker · cron · hata · kapsam

## 4. FAZ 4 — FAZ GÜVENLİK (sertleştirme)

- [ ] **Admin güvenlik başlıkları** — `apps/admin/next.config.ts` şu an
      başlıksız (ölçüldü). Web ile parite: CSP, HSTS, nosniff, frame-ancestors
- [ ] **Admin rate-limit** — PIN doğrulama uçları brute-force'a açık;
      web'deki `rate-limit-core` deseni paylaşılır
- [ ] **Yüzey denetimi** — `dangerouslySetInnerHTML` / `eval` / secret sızıntısı
      taraması (mevcut `bundle-secrets.test.ts` genişletilir)

## 5. FAZ 5 — Tam doğrulama

Efendim'in talimatı: testler faz faz yazılır, **build/lint/type-check tüm
fazlar bitince** koşar.

- [ ] `npm run type-check` · `lint` · `test` · `build` (web)
- [ ] `apps/admin`: `type-check` · `test` · `build`

## 6. FAZ 6 — Belgeler + commit

- [ ] `logs/2026-08-13.md` · ana plan · `teknik-mimari-referansi.md`
- [ ] `docs/decisions/` — CSP nonce kök neden kaydı (bir daha kimse aynı
      yanlış sonuca varmasın)
- [ ] commit + push (`master`)
