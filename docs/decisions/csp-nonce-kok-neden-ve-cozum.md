# CSP nonce — kök neden ve çözüm (2026-08-13)

> 2026-07-08'de nonce'lu CSP denendi, **tüm client bileşenler dondu** ve iş
> geri alındı. Kayda geçen teşhis şuydu: *"Next.js 16'nın kendi hydration
> inline-script'lerine nonce uygulanamadı."*
>
> **Bu teşhis yanlıştı.** Bu belge doğrusunu ve kanıtını tutuyor ki aynı
> yanlış sonuca bir daha varılmasın.

---

## 1. Gerçek kök neden

Next.js nonce'u **gelen isteğin** başlığından okur:

`node_modules/next/dist/server/app-render/app-render.js` → `parseRequestHeaders`

```js
const csp = headers['content-security-policy'] || headers['content-security-policy-report-only'];
const nonce = typeof csp === 'string' ? getScriptNonceFromHeader(csp) : undefined;
```

Buradaki `headers` **request** başlıklarıdır.

2026-07-08 denemesi CSP'yi `next.config.ts` içindeki `headers()` ile
yazıyordu — o fonksiyon yalnız **response**'a başlık ekler. Zincir şöyle
koptu:

1. Nonce yalnız yanıta yazıldı
2. Next istekte nonce aradı, **bulamadı**
3. Kendi hydration script'lerine `nonce` özniteliği **basmadı**
4. Ama yanıttaki CSP `'nonce-...'` içeriyordu
5. CSP spec'i gereği: politika bir nonce içeriyorsa tarayıcı
   `'unsafe-inline'`i **yok sayar**
6. Sonuç: nonce'suz kalan tüm inline hydration script'leri bloklandı →
   hydration hiç başlamadı → sayfa dondu

> Yani sorun "Next 16 nonce'u desteklemiyor" değil, **nonce'un yanlış yere
> yazılmasıydı.** Next 16.2.9 nonce'u tam destekliyor.

---

## 2. Doğru mimari

Nonce **middleware**'de üretilir ve **iki yere birden** yazılır:

| Nereye | Kim okur | Eksikse ne olur |
| --- | --- | --- |
| **request** başlığı | Next (script'lere `nonce` basar) | Script'ler nonce'suz kalır → tarayıcı bloklar → **beyaz ekran** |
| **response** başlığı | Tarayıcı (politikayı uygular) | Politika hiç uygulanmaz → **koruma yok** |

Request kopyası `NextResponse.next({ request: { headers } })` ile taşınır;
Next bunu `x-middleware-request-*` önekiyle render aşamasına aktarır
(doğrulandı: `next/dist/server/web/spec-extension/response.js`).

**Dosyalar:**
- `src/lib/security/csp.ts` — politika kurucu + nonce üretici (web)
- `src/lib/middleware/csp.ts` — pipeline adımı (web)
- `apps/admin/src/lib/admin/csp.ts` + `apps/admin/middleware.ts` (admin)
- `next.config.ts` / `apps/admin/next.config.ts` — statik CSP **kaldırıldı**

⚠ İki CSP başlığı birlikte gönderilirse tarayıcı ikisini de ayrı ayrı
uygular (kesişim); statik olanın `'unsafe-inline'`i nonce'lu politikayı
etkisiz kılar. Bu yüzden `next.config.ts`'e bir daha CSP eklenmemeli.

---

## 3. Statik prerender engeli — ölçülmüş beyaz ekran riski

Nonce **her sayfaya uygulanamaz.** Statik prerender edilen sayfaların
HTML'i build anında yazılır; o an bir istek, dolayısıyla bir nonce yoktur.

Production build'de ölçüldü (2026-08-13):

```
/login    → 8 inline script,  0 nonce'lu
/         → 16 inline script, 0 nonce'lu
/pricing  → 11 inline script, 0 nonce'lu
```

Bu sayfalara nonce'lu + `'strict-dynamic'` politika gitseydi hepsi
ölürdü — 2026-07-08 tablosunun aynısı.

Dinamik rotalarda sorun yok, ölçüldü:

```
/artist/[name] → 17 script, 19 nonce'lu etiket
                 hepsi başlıktaki nonce ile birebir aynı
                 script-src'te 'unsafe-inline' YOK
```

---

## 4. Kara liste yetmedi — beyaz listeye geçiş

İlk kurulumda "statik yolları say, kalanı dinamik varsay" yaklaşımı
kullanıldı. **Canlıda kırık çıktı:**

```
GET /xyz-yok-boyle-bir-sey  → 404
CSP:  'nonce-S7Cxr+...' 'strict-dynamic'
HTML: 6 inline script, 0 nonce'lu     ← bozuk 404 sayfası
```

Sebep: tanımsız **her** yol Next'in `/_not-found` sayfasına düşer ve o
sayfa statik üretilir — ama isteğin pathname'i (`/xyz-yok`) hiçbir statik
yolla eşleşmez.

Kara listeyle bu düzeltilemez: 404 olacak yolların kümesi sonsuzdur.

**Çözüm — beyaz liste** (`NONCE_ELIGIBLE_PREFIXES`): nonce yalnız *bilinen
dinamik* rotalara uygulanır. Bilmediğimiz her yol güvenli tarafa düşer.

> Asimetri bilinçli: yeni bir dinamik rota listeye eklenmezse **nonce
> koruması almaz** (fark edilir, güvenlik kaybı sınırlı). Ters yönde hata
> yapılsaydı **sayfa ölürdü** (kullanıcı kaybı, fark edilmesi zor).

---

## 5. Kapsam — ne korunuyor, ne korunmuyor

| Yüzey | Nonce | Gerekçe |
| --- | --- | --- |
| `/dashboard`, `/profile`, `/discover`, `/messages`, `/u/*`, `/artist/*` … | ✅ | Kullanıcı verisi render eden her yer |
| `/admin/*` (panel) | ✅ | En yetkili yüzey |
| `/`, `/login`, `/pricing`, `/blog`, 404 | ❌ | Statik; kullanıcı verisi render etmez, XSS'i besleyecek enjeksiyon yüzeyi yok |
| `style-src` | ❌ | Tailwind + inline `style={{}}`; stil enjeksiyonu kod çalıştırmaz |

---

## 6. Geri dönüş kapısı

`CSP_NONCE_MODE=off` → nonce üretimi durur, eski `'unsafe-inline'`
davranışına dönülür. **Kod değişmeden, deploy beklemeden**, Vercel'de tek
env değişkeniyle.

2026-07-08'de geri dönüş için commit revert + deploy gerekmişti; bu kapı
o maliyeti ortadan kaldırıyor. Test edilmiş bir yol (`csp.test.ts`), süs
değil.

---

## 7. Nöbetçi testler

Bu belgedeki her bulgunun bir testi var — belge eskiyebilir, test eskimez:

- `src/lib/security/csp.test.ts` — nonce formatı (Next'in regex'i),
  benzersizlik, statik/dinamik ayrımı, kapalı mod
- `src/lib/middleware/csp.test.ts` — request+response yazımı, 404 yolları,
  yönlendirme ve 429 yanıtları
- `apps/admin/src/lib/admin/csp.test.ts` — admin karşılıkları

⚠ **BAKIM:** `next build` çıktısında yeni bir `ƒ` (dinamik) sayfa kökü
çıkarsa `NONCE_ELIGIBLE_PREFIXES`'e eklenmeli; yoksa o sayfa çalışır ama
nonce korumasından yararlanmaz.
