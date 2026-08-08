# Performans & Erişilebilirlik Denetimi — 2026-08-08

> **Hedef:** https://project-rosso.vercel.app (canlı üretim)
> **Yöntem:** Chrome DevTools MCP — Lighthouse + performans izi + kısıtlı emülasyon
> **Kapsam:** 8 girişsiz rota (auth 3 + marketing 5)
> **Kod değişikliği:** Yok (denetim turu)
> **Canlıya yazma:** Yok
>
> ⚠ Dashboard rotaları **kapsam dışı** — test kullanıcısı kimliği yok.
> Bulguların bir kısmı yine de dashboard'u etkiliyor (§2.1'e bak).

---

## 0. Özet

| | Sayı |
|---|---:|
| 🔴 Kritik | **3** |
| 🟡 Orta | **3** |
| 🟢 Düşük | **2** |

**Tek cümlelik teşhis:** Erişilebilirlik ve SEO temeli sağlam (94-98 · 100),
ama **landing sayfası gerçek telefonda kullanılamayacak kadar yavaş**
(LCP 6,9sn) ve masaüstünde tarayıcıyı kilitleyebiliyor.

### Lighthouse skor tablosu (mobil)

| Rota | Erişilebilirlik | En iyi uyg. | SEO | Agentic |
|---|:-:|:-:|:-:|:-:|
| `/login` | 98 | 96 | 100 | 100 |
| `/register` | 98 | 96 | 100 | 100 |
| `/forgot-password` | 98 | 96 | 100 | 100 |
| `/` (landing) | 95 | 100 | 100 | 100 |
| `/help` | 94 | 100 | 100 | 100 |
| `/privacy` | 94 | 100 | 100 | 100 |
| `/blog` | 94 | 100 | 100 | 100 |
| **`/pricing`** | **91** | 100 | 100 | **50** |

Masaüstü (`/` @1440): 95 · 100 · 100 · 100 — mobille aynı, **ama §1.1'e bak.**

---

## 1. 🔴 Kritik bulgular

### 1.1 Landing gerçek telefonda LCP 6,9 saniye

**Ölçüm** (4x CPU kısma + Slow 4G + 390×844 — orta segment telefon):

| Sayfa | LCP | TTFB | Render gecikmesi | CLS |
|---|---:|---:|---:|---:|
| **`/` landing** | **6.856 ms** | 51 ms | **6.804 ms (%99)** | 0.00 |
| `/pricing` | 2.324 ms | 62 ms | 2.262 ms | 0.00 |

Kısıtlamasız masaüstünde aynı sayfa **787 ms**. Yani sorun sunucuda veya
ağda değil (TTFB 51ms, mükemmel) — **istemci tarafı render'da**.

**Kök neden** (`DOMSize` insight):

```
Layout update: 903 ms — 262 düğümün 262'si yeniden hesaplandı
Layout update: 157 ms — 291/291
Layout update: 150 ms — 167/451
Style recalculation: 205 ms — 314 element
```

DOM'un **boyutu** sorun değil (313 element, normal). Sorun **yapısı**:
- DOM derinliği **14 seviye**, en derin nokta `showcase-mockups...vibeLabel`
- En çok çocuk: **22**, `marketing...marqueeTrack` altında

Tek bir düzen hesabının 903ms sürmesi, 262 düğümün tamamının aynı anda
geçersizleşmesi demek — pahalı seçiciler ve derin iç içe geçme.

**Bağlam:** `docs/audit/landing-responsive-audit.md` bu iki bileşeni zaten
**"YENİDEN YAZ"** işaretlemişti (`showcase-mockups`: 117 hardcoded hex,
727 sabit px · `RecapJourneyScroll` xs-md: 8×125dvh scroll). Bu ölçüm o
kararı **bağımsız olarak doğruluyor** — sorun yalnız responsive değil,
performans.

**Öneri:** FAZ 2-3'te `showcase-mockups` yeniden yazılırken düzen
maliyeti kabul kriteri olsun: `content-visibility: auto` ile ekran dışı
bölümleri düzen hesabından çıkar, marquee'yi `transform`'a taşı (düzen
tetiklemez), derinliği 14'ten düşür.

---

### 1.2 Landing masaüstünde sayfayı kilitleyebiliyor (`PAGE_HUNG`)

**Ölçüm:** 1440×900'de Lighthouse **çalışamadı**:

```
runtimeError: PAGE_HUNG
"Lighthouse was unable to reliably load the URL you requested
 because the page stopped responding."
```

Tüm kategoriler 0, 0 denetim geçti/kaldı. **Bu bir skor değil, çökme.**

⚠ **Tekrarlanabilirlik belirsiz.** İkinci deneme başarılı oldu (95/100/100),
ama toplam süre **90.977 ms** — mobildeki aynı ölçüm **10.680 ms** sürmüştü.
**8,5 kat fark.** İki ölçüm de aynı yöne işaret ediyor: sayfa masaüstü
genişliğinde ana iş parçacığını doyuruyor.

**Neden masaüstünde daha kötü:** `lg+` breakpoint'te `RecapJourneyScroll`
devreye giriyor (pin + sticky, 8 bölüm). Mobilde bu bileşen farklı yolda.

**Öneri:** Bunu düzeltmeden önce **tekrar ölçülmeli** — 3-5 kez arka arkaya
çalıştırıp kaç kez hung verdiğini say. Kararsız bulguyu kesinmiş gibi
raporlamıyorum; §1.1'in aynı kök nedene işaret ettiğini not ediyorum.

---

### 1.3 CSP `script-src 'unsafe-inline'` — yüksek önem güvenlik

**Ölçüm** (`csp-xss` denetimi, severity: **High**):

```
directive: script-src
'unsafe-inline' allows the execution of unsafe in-page scripts
and event handlers. Consider using CSP nonces or hashes.
```

Canlı başlık (ölçüldü):
```
content-security-policy: default-src 'self'; script-src 'self' 'unsafe-inline'; ...
```

XSS koruması zayıflatılmış: sayfaya enjekte edilen herhangi bir satır-içi
script çalışabilir. Auth sayfalarının "En iyi uygulamalar" skorunu 96'ya
düşüren şey de bu.

**Not:** Next.js'in satır-içi hydration script'leri yüzünden `unsafe-inline`
sık görülür; **nonce tabanlı CSP** desteklenen çözümdür. Bu bir mimari
değişiklik — uygulama kararı Efendim'in.

---

## 2. 🟡 Orta bulgular

### 2.1 `<span aria-label>` geçersiz — ekran okuyucu hiç okumuyor

**Ölçüm** (`aria-prohibited-attr`, `/pricing`):

```
<span class="pricing-module__...checkIcon" aria-label="Dahil">
→ aria-label attribute cannot be used on a span with no valid role
```

Rol taşımayan `<span>`'e `aria-label` **yok sayılır**. Yani fiyat
tablosundaki ✓/✗ işaretleri ekran okuyucuya **hiçbir şey söylemiyor** —
hangi planda ne dahil, erişilemez bilgi.

`/pricing`'in agentic-browsing skorunu **50'ye** düşüren bulgu bu
(diğer 7 rotada 100).

**🔴 Kapsam pricing'den geniş — kod taraması:** aynı hata **10 yerde**,
**8'i dashboard'da** (Lighthouse göremedi çünkü giriş gerekiyor):

| Dosya | Satır | Ne kayboluyor |
|---|---|---|
| `src/app/(marketing)/pricing/page.tsx` | 63, 67 | "Dahil" / "Dahil değil" |
| `src/app/(dashboard)/messages/[id]/chat-client.tsx` | 206 | "Okundu" / "İletildi" |
| `src/app/(dashboard)/social/message-tabs.tsx` | 133 | "N okunmamış" |
| `src/components/recap/top-list.tsx` | 87, 134 | "Sıralama N" |
| `src/components/taste/loyal-artists.tsx` | 67 | "N yılı" |
| `src/components/playlists/playlist-hero.tsx` | 77 | "açık" |

**Çözüm** (tek satır): `role="img"` ekle — `aria-label` geçerli olur.
```tsx
<span className={styles.checkIcon} role="img" aria-label="Dahil">
```

---

### 2.2 Çerez onayı: kontrast 4.15 (gereken 4.5) + başlık sırası kırık

**Dosya:** `src/components/design/accept-cookies/index.tsx`
**Etki:** `CookiesBanner` üzerinden **tüm marketing rotalarında** canlı.

**a) Kontrast** — satır 50, "Kabul et" düğmesi (birincil eylem):
```
text-[#634647] üzerine bg-[#ddad81] → 4.15:1   ✗ (gereken 4.5:1)
```
Lighthouse'un sayısını bağımsız hesapla doğruladım: **4.15**.

Üç seçenek (hepsi geçer):

| Seçenek | Oran | Not |
|---|---:|---|
| **A** — metni beyaz yap (`#ffffff` / `#ddad81`… değil, koyu zemin) | — | zemin de değişmeli |
| **A'** — `text-white` + `bg-[#634647]` | **8.41** | en yüksek; renkleri ters çevirir |
| **B** — metni koyulaştır `#4a3435` | **5.65** | zemin aynı kalır, en az müdahale |
| **C** — zemini açsın `#e8c9a8` | **5.35** | marka tonu korunur |

**Önerim B** — tek token değişir, tasarım bozulmaz.

**b) Başlık sırası** — satır 28: bileşen doğrudan `<h5>` ile giriyor.
Sayfada `<h1>`→`<h2>` varken `<h5>`'e atlamak sırayı kırıyor
(`heading-order` denetimi). Çözüm: `<h5>` yerine `<p>` + görsel stil,
ya da bağlama uygun seviye.

**c) ⚠ Palet ihlali (ayrı konu):** `#ddad81` / `#634647` kahve-bej tonlar.
Proje anayasası **TEK PALET: Deep Violet** (`dashboard-design.md` §3).
Bu bileşen palet geçişinde atlanmış görünüyor.

---

### 2.3 Auth sayfalarında `<main>` işaretçisi yok

**Ölçüm** (`landmark-one-main`, 3 auth rotasında da):
```
Document does not have a main landmark.
```

**Kök neden:** `src/app/(auth)/auth-shell.tsx` baştan sona `<div>`.
Formu tutan `rightPanel` de (satır 94) `<div>`.

Kod taraması: `<main>` **10 yerde** var — dashboard kabuğu, recap, social,
6 marketing sayfası. **Yalnız auth kabuğu atlanmış.** Yani bilinçli bir
tercih değil, gözden kaçmış.

Ekran okuyucu kullanıcısı "ana içeriğe atla" yapamıyor; giriş formuna
ulaşmak için tüm dekoratif bento panelini geçmesi gerekiyor.

**Çözüm:** satır 94'teki `<div className={styles.rightPanel}>` →
`<main className={styles.rightPanel}>`. Tek kelime, 3 sayfa birden düzelir.

---

## 3. 🟢 Düşük öncelikli

### 3.1 Önyüklenip kullanılmayan kaynaklar (8 uyarı)

5 `vibe-cards/*.webp` + 3 CSS parçası "preloaded but not used" uyarısı
veriyor. Yavaş bağlantıda boşuna indirilen bayt.

Kaynak: `auth-shell.tsx`'teki dekoratif bento görselleri (`loading="lazy"`
olmalarına rağmen tarayıcı erken sıraya alıyor). Kodda açık `preload`
yok — Next.js'in otomatik davranışı.

**JS hatası: 0** · **başarısız ağ isteği: 0** — bu iyi haber.

### 3.2 Forced reflow — 48 ms

`ForcedReflow` insight'ı 48ms atfedilemeyen reflow buldu, tahmini
tasarruf yok. §1.1 çözülünce muhtemelen kendiliğinden düşer.

---

## 4. Ölçülemeyen — kapsam boşluğu

**Dashboard rotalarının hiçbiri ölçülmedi.** Sebep: test kullanıcısı
kimliği yok (`.env.local`'de `TEST_USER`/`E2E_*` yok, `e2e/auth.spec.ts`
ortam değişkeni kullanmıyor).

Bu, denetimin **en büyük eksiği**: uygulamanın asıl ağır sayfaları
(`/dashboard` 8 bölüm · `/recap` · `/journey` · `/social` 3 sekme)
ölçüm dışı kaldı. §2.1'in 8 dashboard ihlali yalnız **kod taramasıyla**
bulundu — canlı doğrulama yapılamadı.

**Gereken:** bir test kullanıcısı kimliği. Verilirse aynı ölçümler
24 rotaya genişletilebilir.

---

## 5. Öncelik sırası (önerim)

| # | İş | Maliyet | Etki |
|---|---|---|---|
| 1 | `auth-shell.tsx` → `<main>` | **1 kelime** | 3 sayfa, erişilebilirlik |
| 2 | 10 `<span>` → `role="img"` | **10 satır** | ekran okuyucu, 8'i dashboard |
| 3 | Çerez düğmesi kontrast + `<h5>` | **2 satır** | tüm marketing |
| 4 | Landing `PAGE_HUNG` — 3-5 kez tekrar ölç | ölçüm | teşhis netleşsin |
| 5 | `showcase-mockups` + marquee düzen maliyeti | **FAZ 2-3** | LCP 6,9sn → hedef <2,5sn |
| 6 | CSP nonce'a geçiş | mimari | güvenlik, karar Efendim'in |

1-3 arası toplam ~13 satır ve üçü de tek başına test edilebilir.

---

## 6. Ham çıktılar

| Klasör | İçerik |
|---|---|
| `lh-landing-mobil/` | landing mobil raporu (json + html) |
| `lh-landing-masaustu/` | **PAGE_HUNG** — çökme kanıtı |
| `lh-landing-masaustu-2/` | ikinci deneme, başarılı |
| `lh-pricing-mobil/` | aria + kontrast bulguları |
| `lh-register-mobil/` · `lh-forgot-mobil/` | auth deseni |
| `lh-help-mobil/` · `lh-privacy-mobil/` · `lh-blog-mobil/` | marketing deseni |

HTML raporlar tarayıcıda açılabilir — her bulgunun ekran görüntüsü ve
DOM yolu içinde.
