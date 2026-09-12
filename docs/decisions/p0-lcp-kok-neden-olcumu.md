# P0 LCP — kök neden ölçümü (2026-08-10)

> **Kaynak madde:** `docs/plans/00-rosso-ana-plan.md` → FAZ DASHBOARD-PERFORMANS
> *"Kök neden ölçümü — hangi katman: RSC mi, paket sorgusu mu, görsel mi?"*
>
> Bu belge o sorunun **kısmi** cevabıdır. Neyin eleneceğini ve neyin
> Efendim'in kimlikli turunu beklediğini ayırıyor.

---

## 1. Landing — iddia kısmen çürütüldü

Ana plan: *"Landing 6.116 ms … kalan darboğaz **JS bundle 357 KB / 19 dosya**"*.

**Ölçüldü (canlı üretim, 2026-08-10):**

| Tur | TTFB |
| --- | ---: |
| İlk istek (soğuk) | **1.758 ms** |
| 2. | 372 ms |
| 3. | 367 ms |
| 4. | 363 ms |
| 5 (sıcak) | 219 ms |

**Sonuç:** Sıcak TTFB **~370 ms** — LCP bütçesinin (2.500 ms) yalnız %15'i.
Sunucu tarafı darboğaz **değil**. İlk ölçümdeki 1.758 ms **soğuk başlangıç**tı;
tek turluk ölçüm alınsaydı yanlış kök nedene koşulurdu.

HTML: 64 KB · 14 `<script src>` · 5 `preload`.

⚠ **Ders:** Ana plandaki 6.116 ms Lighthouse'un 4x CPU kısıtlamalı ölçümü.
Gerçek darboğaz ağ değil **cihaz CPU'su** (JS parse + hydration). Bu, bundle
küçültmenin hâlâ doğru yol olduğunu söyler ama sebebi "indirme süresi" değil,
**"ayrıştırma süresi"**.

---

## 2. Bundle envanteri

**Ölçüldü:** `.next/static/chunks` → **62 dosya, 3,2 MB** (tüm rotalar dahil).
En büyük 5: 308 KB · 308 KB · 280 KB · 240 KB · 228 KB.

| Kütüphane | Kaç chunk'ta |
| --- | ---: |
| `lucide-react` | 7 |
| `recharts` | 4 |
| `@supabase/*` | 1 |
| `react-dom` | 1 |
| `styled-components` | **0** |

`recharts` zaten `next/dynamic` + görünürlük tetikli (`lazy-visible-chart.tsx`)
— o cephe kapalı.

---

## 3. 🔴 Ölü kod bulundu — `src/components/design/`

**Ölçüldü:** 22 bileşenin **20'si hiçbir yerden çağrılmıyor**.

| Durum | Bileşen |
| --- | --- |
| ✅ Kullanımda (2) | `error-card` (login formu) · `accept-cookies` (çerez şeridi) |
| ❌ Ölü (20) | `animated-checkbox` · `animated-sphere` · `cassette-loader` · `matrix-loader` · `night-moon` · `wave-input` · `colour-picker` · `delete-button` · `download-button` · `like-button` · `light-dark-toggle` · `hamburger-menu` · `login-button` · `payment-screen` · `profile-avatar` · `save-button` · `sign-in-form` · `subscription-card` · `unlock-pro-button` · `credit-card` |

Klasör 160 KB kaynak. `index.ts` barrel'ı **hiçbir yerden import edilmiyor**.

### ⚠ Ama bundle'a GİRMİYOR — silme kararı verilmedi

`styled-components` üretim chunk'larında **0 eşleşme**. Yani Next.js
tree-shaking'i ölü bileşenleri zaten atıyor; silmek LCP'yi **düşürmez**.

**Karar:** Şimdilik **dokunulmadı**. Gerekçe:
1. Ölçülen performans faydası **sıfır** — "temizlik" bir P0 gerekçesi değil.
2. Hafızadaki karar (`referans-klasorleri-apk-design-components`) benzer bir
   referans klasörü için *"silmenin faydası yok"* diyor; bu klasör de aynı
   sınıfta (dış ilham kaynağı, 21st.dev tarzı hazır bileşenler).
3. `styled-components` bağımlılığı **yalnız** bu klasör yüzünden duruyor —
   20 bileşen silinirse `package.json`'dan da çıkarılabilir. Bu, bağımlılık
   kaldırma kararıdır ve project rules §6 gereği Efendim'e sorulur.

**Öneri (Efendim'in kararına):** 20 ölü bileşen + `styled-components`
bağımlılığı kaldırılsın mı? Kazanç: `node_modules` küçülür, `npm audit`
yüzeyi daralır, yeni geliştirici "bu ne?" diye sormaz. Kayıp: ilham
kütüphanesi gider (ama `design-components/` klasörü zaten aynı işi görüyor).

---

## 4. ⏸ Kimlikli LCP ölçümü — AGENT YAPAMAZ

Ana planın kabul ölçütü *"4x CPU + Slow 4G'de LCP < 2.500 ms (3 tur, medyan)"*.

Oturumsuz istek dashboard rotalarını `/login`'e yönlendiriyor:

| Rota | TTFB (oturumsuz) | HTTP |
| --- | ---: | --- |
| `/dashboard` | 704 ms | 200 (login) |
| `/journey` | 1.244 ms | 200 (login) |
| `/profile` | 290 ms | 200 (login) |
| `/gecmis` | 299 ms | 200 (login) |
| `/taste` | 300 ms | 200 (login) |

Bu sayılar **gerçek dashboard'ı ölçmüyor** — hepsi giriş sayfasının süresi.
Hafızadaki ders birebir geçerli: *"kimliksiz ölçüm yanıltır."*

**Gerekli:** Efendim'in tarayıcısında, oturum açıkken, performans araçları ile
4x CPU + Slow 4G. Ajan bu turu koşamaz.

---

## 5. Sonuç — bu fazda ne kapandı, ne açık

| Madde | Durum |
| --- | --- |
| *"Kök neden — RSC mi, sorgu mu, görsel mi?"* | ⚠ **Kısmen**: sunucu (TTFB ~370 ms) **elendi**. Kalan aday: cihaz CPU'sunda JS parse/hydration |
| *"Landing 357 KB bundle"* | ✅ Ölçüldü: 62 chunk / 3,2 MB toplam; `recharts` zaten lazy; `styled-components` bundle'da yok |
| *"En kötü üçten başla"* | ⏸ **Kimlikli ölçüm olmadan başlanamaz** — hangi bölümün yavaş olduğu bilinmeden optimize etmek kör atıştır |
| Ölü kod | 🔵 20 bileşen bulundu; bundle'a girmiyor, karar Efendim'de |

> **Bu belgenin asıl katkısı bir şeyi ELEMESİ:** sunucu yavaş değil.
> Optimizasyon çabası ağ/TTFB tarafına harcanmamalı.
