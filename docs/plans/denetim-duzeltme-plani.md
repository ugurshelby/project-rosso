# Denetim Düzeltme Planı — Web + Mobil (2026-08-08)

> **Kaynak:** [`../audit/2026-08-08-birlesik-rapor.md`](../audit/2026-08-08-birlesik-rapor.md)
> — Cursor görsel denetimi + Claude performans denetimi + mobil taraması,
> her bulgu koda/canlıya karşı **doğrulanmış** hâliyle.
>
> **İlke:** Sahte bulgular elendi. Buradaki her madde ölçülmüş bir gerçeğe
> dayanıyor ve **tek başına test edilebilir**.

---

## FAZ D1 — Ucuz ve kesin (toplam ~18 satır)

> Beşi de küçük, bağımsız ve geri alınabilir. Sıra maliyet/etki oranına göre.

### D1.1 🔴 `/social` sekme şeridi taşması

**Ölçüm:** `Sohbetler` düğmesi `x=326 + w=141 = 467px` · viewport `375px`
→ **%65'i ekran dışında**, 375 ve 430'da (6 hücre).
**Etki:** Mobil kullanıcı sohbetlerine ulaşamıyor.

- [ ] `src/app/(dashboard)/social/social.module.css:61` — `.tabs`
      `display: inline-flex` sabit genişlik veriyor
- [ ] **Şablon mobilde hazır:** `apps/mobile/src/components/ui/tab-bar.tsx`
      — `flex: 1` + `numberOfLines={1}` + `adjustsFontSizeToFit`
      (*"X gibi olsun" = X'in bileşenlerini kullan*)
- [ ] Kabul: 320 · 375 · 430'da üç sekme de **tam görünür**; yatay scroll yok

### D1.2 Auth kabuğunda `<main>` yok

**Ölçüm:** `landmark-one-main` — 3 auth rotasında da başarısız. Kodda `<main>`
10 yerde var, **yalnız auth kabuğu atlanmış**.

- [ ] `src/app/(auth)/auth-shell.tsx:94` — `<div className={styles.rightPanel}>`
      → `<main className={styles.rightPanel}>`
- [ ] Kabul: `/login` · `/register` · `/forgot-password` Lighthouse
      erişilebilirlik **98 → 100**

### D1.3 `<span aria-label>` geçersiz — 10 yer

**Ölçüm:** `aria-prohibited-attr` — rol taşımayan `<span>`'de `aria-label`
**yok sayılır**. `/pricing` agentic skorunu 50'ye düşürdü (diğerlerinde 100).

Çözüm her yerde aynı: `role="img"` ekle.

- [ ] `src/app/(marketing)/pricing/page.tsx:63,67` — "Dahil" / "Dahil değil"
- [ ] `src/app/(dashboard)/messages/[id]/chat-client.tsx:206` — "Okundu"/"İletildi"
- [ ] `src/app/(dashboard)/social/message-tabs.tsx:133` — "N okunmamış"
- [ ] `src/components/recap/top-list.tsx:87,134` — "Sıralama N"
- [ ] `src/components/taste/loyal-artists.tsx:67` — "N yılı"
- [ ] `src/components/playlists/playlist-hero.tsx:77` — "açık"
- [ ] Kabul: `/pricing` agentic **50 → 100**; kalan 8'i dashboard'da doğrulanır

### D1.4 Çerez onayı — kontrast + başlık sırası

**Ölçüm:** "Kabul et" düğmesi `#634647` / `#ddad81` = **4.15**, gereken 4.5
(bağımsız hesapla doğrulandı). `CookiesBanner` → **tüm marketing rotalarında** canlı.

- [ ] `src/components/design/accept-cookies/index.tsx:50` — metin `#4a3435`
      (**5.65**, zemin aynı kalır, en az müdahale)
- [ ] Satır 28 — `<h5>` başlık sırasını kırıyor (`<h1>`→`<h2>` varken `<h5>`);
      `<p>` + görsel stil ya da doğru seviye
- [ ] ⚠ **Ayrı konu:** `#ddad81`/`#634647` kahve-bej — **Deep Violet paletine
      aykırı** (`dashboard-design.md` §3). Palet geçişinde atlanmış. Efendim'in
      kararı: token'a mı çekilsin, bileşen mi yeniden renklensin?

### D1.5 `dot` 7×7px dokunma hedefi

**Ölçüm:** `public-profile-view.module.css:175` — carousel noktası. Kasıtlı
tasarım ama 44px kuralının altında.

- [ ] Görsel boyut korunarak dokunma alanı büyütülsün (görünmez `padding`
      veya `::before` genişletme — nokta **7px kalmalı**)
- [ ] Kabul: dokunma alanı ≥ 44×44, görünüm değişmemiş

---

## FAZ D2 — Ölçüm boşluklarını kapat

> Bunlar düzeltme değil; **bilmediğimizi öğrenme** işleri.

### D2.1 Dashboard'da performans/erişilebilirlik ölçümü

**Boşluk:** Dashboard rotalarında Lighthouse/CWV **ölçülmedi** — asıl ağır
sayfalar (`/dashboard` 8 bölüm · `/recap` · `/journey` · `/social`) kapsam
dışı kaldı. D1.3'ün 8 dashboard maddesi yalnız kod taramasıyla bulundu.

⚠ **Düzeltme (2026-08-08):** "kimlik yok" demiştim — **yanlıştı**.
`.env.local:41-42`'de **`ROSSO_EMAIL` / `ROSSO_PASSWORD` zaten var**; Cursor
onlarla giriş yaptı. Ben `TEST_USER`/`E2E_*` aradığım için bulamamıştım.
**Engel yok** — ölçüm hemen genişletilebilir.

- [ ] Lighthouse + CWV'yi `ROSSO_EMAIL`/`ROSSO_PASSWORD` ile oturum açarak
      dashboard rotalarında çalıştır (`scripts/dashboard-gorsel-dogrulama.mjs`
      giriş akışını zaten kuruyor — yeniden yazma, oradan al)
- [ ] Ölçüm 8 → **24 rotaya** genişler

### D2.2 Mobil kontrast hesabı

**Boşluk:** `apps/mobile/src/theme/tokens.ts` renk çiftleri WCAG'a karşı
**hiç hesaplanmadı**. Web'de bu ölçüm bir gerçek bulgu çıkardı.

- [ ] Token çiftlerini hesapla (web'de kullandığım yöntem)
- [ ] < 4.5 çıkanları listele

### D2.3 Landing `PAGE_HUNG` tekrarlanabilirliği

**Ölçüm:** 1440px'de bir kez `PAGE_HUNG`; ikinci deneme geçti ama **91 saniye**
(mobilde 10sn). İki ölçüm aynı yöne bakıyor, ama tek olay kanıt değil.

- [ ] 3-5 kez arka arkaya çalıştır, kaç kez hung verdiğini say
- [ ] Sonuca göre: kritik kırık mı, kararsızlık mı

### D2.4 🔴 Mobil erişilebilirlik — bakir alan

**Boşluk:** Lighthouse RN'de çalışmaz. Birleşik rapordaki mobil tablo
**kod taramasıdır**, canlı doğrulama değil. `accessibilityLabel` sayısının
yüksek olması "ekran okuyucu doğru okuyor" demek değil.

- [ ] **TalkBack (Android) / VoiceOver (iOS) turu** — Efendim'in APK testine eklenir
- [ ] Odak sırası · etiket doğruluğu · dokunma hedefleri

---

## FAZ D3 — Performans (marketing planına bağlı)

### D3.1 Landing düzen maliyeti → `marketing-sinematik-yuzey-plani.md` M2/M3

**Ölçüm:** gerçek telefonda **LCP 6.856 ms** (eşik 2.500) · tek düzen hesabı
**903 ms** (262/262 düğüm) · DOM derinliği 14 · `marqueeTrack` 22 çocuk.

⚠ **Ayrı faz açılmadı** — bu iş zaten M2/M3 kapsamında. Oraya **performans
kabul kriteri** eklenmeli:

- [ ] `showcase-mockups` yeniden yazılırken: `content-visibility: auto` ile
      ekran dışı bölümler düzen hesabından çıksın
- [ ] Marquee `transform`'a taşınsın (düzen tetiklemez)
- [ ] DOM derinliği 14'ten düşsün
- [ ] **Kabul: gerçek telefon koşulunda LCP < 2.500 ms** (4x CPU + Slow 4G)

### D3.2 CSP `script-src 'unsafe-inline'`

**Ölçüm:** `csp-xss` severity **High** — XSS koruması zayıflatılmış.

- [ ] Nonce tabanlı CSP'ye geçiş
- [ ] ⚠ **Mimari değişiklik** — Efendim'in kararı. Next.js'in satır-içi
      hydration script'leri yüzünden `unsafe-inline` sık görülür; nonce
      desteklenen çözümdür.

---

## Sıra ve gerekçe

| Faz | Ne zaman | Neden |
|---|---|---|
| **D1.1** | **İlk** | Tek gerçek işlevsel kırık — sohbetlere ulaşılamıyor |
| **D1.2-D1.5** | Hemen ardından | ~15 satır, hepsi bağımsız, riski sıfıra yakın |
| **D2.1** | D1 ile paralel | Kimlik gelmeden dashboard ölçülemez |
| **D2.4** | Efendim'in APK testinde | Fiziksel cihaz şart |
| **D3.1** | M2/M3 fazında | Ayrı iş değil, mevcut planın kabul kriteri |
| **D3.2** | Efendim kararı | Mimari |

---

## ⚠ Açık güvenlik borcu

**Vercel Authentication 2026-08-08'de denetim için KAPATILDI.** Site şu an
herkese açık. **Denetim bitti → geri açılmalı.**
