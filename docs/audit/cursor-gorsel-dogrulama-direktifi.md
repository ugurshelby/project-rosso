# Cursor Direktifi — Dashboard Görsel Doğrulama (2026-08-08)

> Bu dosya **Cursor'a verilecek promptun kendisidir.** Kopyala-yapıştır.

---

## 🔴 ÖNCE OKU — durum bilgisi (2026-08-08 sabahı ölçüldü)

Bu direktif bir kez güncellendi. Aşağıdakiler **ölçülmüş gerçeklerdir**,
varsayım değil. Bunları bilmeden başlarsan yanlış hedefi denetlersin.

### 1. Hedef adres: canlı üretim

```
https://project-rosso.vercel.app
```

**`localhost:3847` KULLANMA.** Ölçüldü: yerel sunucu şu an **her rotada 500**
veriyor. O hâlde denetim yapılırsa her sayfadan sahte bulgu çıkar ve rapor
çöp olur.

### 2. ⛔ `rosso.app` BİZİM DEĞİL

`https://rosso.app` **başka birinin sitesi** — İtalyanca bir kan bağışı
platformu (*"Donare il sangue è semplice"*, `lang="it"`). Adı aynı olduğu
için 200 dönüyor. **Oraya asla istek atma, ekran görüntüsü alma, denetleme.**
Yabancı bir siteyi denetlemek hem işe yaramaz hem yanlıştır.

### 3. Vercel Authentication KAPATILDI

Efendim 2026-08-08'de kapattı; ölçüldü (`ssoProtection.enabled: false`).
Artık tarayıcı doğrudan girebiliyor. Ama **bu geçici bir açıklıktır** —
site şu an herkese açık. İşin bitince Efendim'e *"korumayı geri açmak
ister misiniz?"* diye **hatırlat.**

### 4. Giriş akışı — canlıdan ölçülmüş gerçek yapı

Korumalı rotalar `/login?next=<rota>` adresine yönlendiriyor (302 değil,
sunucu tarafı). Giriş formunun **gerçek** erişilebilirlik ağacı:

| Element | Erişilebilir ad |
|---|---|
| `form` | "Giriş formu" |
| `textbox` (zorunlu) | "E-posta" |
| `textbox` (zorunlu) | "Şifre" |
| `button` | "Şifreyi göster" |
| `button` | **"GİRİŞ YAP"** (büyük harf) |
| `link` | "Şifremi unuttum" → `/forgot-password` |
| `link` | "Hesap oluştur" → `/register` |

Seçicileri tahmin etme, bu adları kullan. Oturumu **bir kez** aç ve
`storageState` ile sakla — 24 rotada tekrar tekrar giriş yapma.

### 5. ⚠ Canlı veriye yazma YAPMA

Burası **üretim**. Gerçek kullanıcı verisi var. Denetim sırasında:
- Playlist **oluşturma / silme** yok
- Mesaj **gönderme** yok
- Eşleşme isteği **gönderme / kabul** yok
- Ayar **değiştirme**, hesap **silme**, dışa aktarma **tetikleme** yok

Yalnız **gez, bak, ölç.** Bir düğmenin varlığını ve boyutunu ölçmek için
ona tıklaman gerekmez. Sekme değiştirmek (Social'ın 3 sekmesi) ve detay
sayfasına gitmek serbest — bunlar okuma işlemleridir.

### 6. Bu denetimin KAPSAMADIĞI şey

Lighthouse, Core Web Vitals, performans izi, konsol/ağ derinlemesine analizi
**Claude tarafından Chrome DevTools MCP ile ayrıca yapılıyor.** Sen **düzen
ve responsive geometriye** odaklan. Konsol hatalarını yine de topla (bölüm
10) ama performans skoru çıkarmaya çalışma — o ayrı katman.

---

## Görev

Rosso'nun **dashboard sayfalarının tamamını** masaüstü / tablet / mobil temel
çözünürlüklerinde görsel olarak doğrula. Ekran görüntülerini al, responsive
davranışı ölç, **hataları ve sorunları bul ve raporla.**

**Kod değiştirme.** Bu bir denetimdir, düzeltme turu değil. Bulguları raporla,
uygulama kararını Efendim verir.

---

## Çıktı yeri

> 🔴 **2026-08-08'de DEĞİŞTİ.** Ekran görüntüleri artık **repo dışına** yazılır.

```
docs/audit/<TARIH>/            ← repo İÇİ (hafif, metin)
├── raporu.md                  ← ana rapor
└── overflow.json              ← ham ölçüm

../rosso-audit-shots/<TARIH>/  ← repo DIŞI (ağır, ikili)
└── <sayfa>-<genislik>.png
```

**Neden ayrıldı** — iki olay, ikisi de commit sırasında yakalandı:

1. `fullPage` çekimler **772 MB** tuttu; `gecmis-1920.png` tek başına **52 MB**
   (GitHub sınırı 50 MB). Git geçmişi kalıcıdır — sonradan silmek boyutu geri
   getirmez, commit yeniden kurulmak zorunda kaldı.
2. `.auth-state.json` **canlı Supabase erişim token'ı** taşıyor. O da repo
   dışına alındı.

`.gitignore` her ikisini de ayrıca engelliyor (kemer + askı). Betik
(`scripts/dashboard-gorsel-dogrulama.mjs`) yolları kendisi kuruyor — elle
yol yazma, tarihi de o hesaplıyor (İstanbul günü).

**Raporda görüntüye atıf verirken** göreli yol kullan:
`../../rosso-audit-shots/<TARIH>/<dosya>.png`

Eski `docs/audit/before/` ve `docs/audit/ui-revision/` klasörlerine **dokunma** —
onlar landing denetiminin geçmişi.

---

## Çözünürlükler (üç bant, 6 genişlik)

| Bant | Genişlik × Yükseklik | Temsil ettiği |
|---|---|---|
| **Mobil** | 375 × 812 | iPhone SE/13 mini — en dar gerçekçi taban |
| **Mobil** | 430 × 932 | iPhone Pro Max — geniş telefon |
| **Tablet** | 768 × 1024 | iPad dikey — breakpoint sınırı, en kırılgan bant |
| **Tablet** | 1024 × 768 | iPad yatay |
| **Masaüstü** | 1440 × 900 | en yaygın dizüstü |
| **Masaüstü** | 1920 × 1080 | tam HD |

`deviceScaleFactor: 2` kullan (retina), `reducedMotion: 'reduce'` aç
(animasyon ortasında yakalanan kare sahte bulgu üretir).

---

## Sayfa listesi

**Taban adres: `https://project-rosso.vercel.app`** (yukarıdaki §1 — localhost
değil). Rotaların hepsi bu adrese eklenir: `https://project-rosso.vercel.app/dashboard`

### A) Ana rotalar — hepsi test edilecek

| # | Rota | Not |
|---|---|---|
| 1 | `/dashboard` | 8 bölümlü ana sayfa |
| 2 | `/social` | **3 sekmenin ÜÇÜNÜ de ayrı çek** (Eşleşme · İstekler · Sohbetler) |
| 3 | `/recap` | hero + kart listesi |
| 4 | `/journey` | tam ekran anlatı |
| 5 | `/playlists` | **3 kart hero** (Create · Mood · Liked) + kütüphane ızgarası |
| 6 | `/playlists/create` | üstte manuel, altta otomasyon kartları |
| 7 | `/playlists/mood` | |
| 8 | `/playlists/liked` | uzun liste — sayfalama davranışı |
| 9 | `/gecmis` | |
| 10 | `/taste` | |
| 11 | `/profile` | |
| 12 | `/data` | ayarlar altına taşındı |
| 13 | `/settings` | **bento ızgara** — bu tasarımın doğruluğu kritik |
| 14 | `/settings/platforms` | |
| 15 | `/settings/privacy` | |
| 16 | `/settings/profile-info` | |
| 17 | `/settings/export` | |

### B) Dinamik rotalar — gerçek bir kayıt seçip test et

| # | Rota | Nasıl bulunur |
|---|---|---|
| 18 | `/recap/[period_label]` | `/recap`teki ilk karta tıkla |
| 19 | `/playlists/[id]` | `/playlists` ızgarasındaki ilk playlist |
| 20 | `/track/[id]` | `/dashboard` veya `/gecmis`ten bir şarkıya tıkla |
| 21 | `/artist/[name]` | bir sanatçı adına tıkla |
| 22 | `/messages/[id]` | `/social` → Sohbetler → ilk sohbet |
| 23 | `/u/[username]` | `/social` → bir kullanıcı profili |
| 24 | `/playlists/mood/[key]` | `/playlists/mood`taki ilk mood |

### C) ⛔ Test ETME — bunlar 308 yönlendirme kabuğu

`/discover` · `/messages` · `/mood` · `/settings/automations`

Bunlar 2026-08-07'de birleştirildi, içerikleri yok. **Ama tek bir şeyi
doğrula:** her biri gerçekten doğru hedefe gidiyor mu?
`/discover`→`/social` · `/messages`→`/social` · `/mood`→`/playlists/mood` ·
`/settings/automations`→`/playlists/create`. Sonucu raporun sonuna 4 satırlık
tabloyla yaz.

---

## Ne aranacak — bulgu sınıfları

Her sayfa × her genişlik için şunları **ölç**, göz kararı verme:

### 1. 🔴 Yatay taşma (kutsal kural — yatay scroll YASAK)
```js
document.documentElement.scrollWidth - document.documentElement.clientWidth
```
1px'den büyükse **HATA**. Taşan elementi de bul:
```js
[...document.querySelectorAll('*')]
  .filter(el => el.getBoundingClientRect().right > window.innerWidth + 1)
  .map(el => ({ tag: el.tagName, cls: el.className, right: el.getBoundingClientRect().right }))
```

### 2. 🔴 Viewport dışına taşan interaktif elementler
`button`, `a`, `input` — sol kenardan (`x < -1`) veya sağ kenardan
(`x + width > viewport + 1`) taşan var mı?

### 3. 🔴 Çökmüş kutular
Görünür `button` / `a` / kart elementlerinden genişliği veya yüksekliği
**8px'den küçük** olan. Bu "kart çökmüş / grid patlamış" demektir.

### 4. 🔴 Dokunma hedefi çok küçük (mobil bantta)
375 ve 430'da her `button`/`a` en az **44×44 px** olmalı (Fitts yasası,
`dashboard-design.md` kuralı). Altında kalanları listele.

### 5. 🟡 Metin kırpılması / taşması
`scrollWidth > clientWidth` olan metin kapsayıcıları — ellipsis'e düşmüş
veya kutudan taşmış başlıklar. **Recap kartlarında ellipsis yasak.**

### 6. 🟡 Üst üste binen elementler
Aynı seviyedeki kartların kutuları kesişiyor mu (`overlap`)?

### 7. 🟡 Boş / iskelet takılı kalmış alan
Ekran görüntüsünde skeleton (yükleniyor) hâlde donmuş bölüm var mı?
5 saniye bekledikten sonra hâlâ iskeletse **HATA**.

### 8. 🟡 Bento ızgara bütünlüğü (`/settings` ve `/playlists` hero'su)
- `/playlists` hero'sunda **3 kart yan yana** mı (Create · Mood · Liked)?
  Mobilde nasıl diziliyor?
- `/settings` bento'sunda kartlar arasında **eşit boşluk** var mı, delik var mı?

### 9. 🟡 Navigasyon tutarlılığı
- Masaüstünde sidebar, mobilde bottom nav çıkıyor mu?
- **Bottom nav sırası:** Listeler · Recap · Ana Sayfa · Social · Geçmiş
- Sidebar'da **artık olmaması gereken** maddeler var mı? (Keşif · Mesajlar ·
  Anlar · Zevkin — bunlar 2026-08-07'de kaldırıldı/taşındı)

### 10. 🟡 Konsol hataları
Her sayfa yüklenirken `console.error` ve başarısız ağ isteği (4xx/5xx) topla.

---

## Rapor şablonu — `docs/audit/2026-08-08/raporu.md`

```markdown
# Dashboard Görsel Doğrulama — 2026-08-08

> **Hedef:** https://project-rosso.vercel.app (canlı üretim)
> **Kapsam:** 24 rota × 6 çözünürlük
> **Kod değişikliği:** Yok (denetim turu)
> **Canlıya yazma:** Yok (yalnız okuma/gezinme)
> **Yöntem:** Playwright + geometri ölçümü (göz kararı değil)

## 0. Özet

| | Sayı |
|---|---:|
| 🔴 Kritik (yatay scroll · taşma · çökmüş kart) | |
| 🟡 Orta (kırpılma · hizalama · dokunma hedefi) | |
| 🟢 Temiz sayfa | |

**Tek cümlelik teşhis:** …

## 1. Kritik bulgular

### 🔴 [Sayfa] @ [genişlik] — [başlık]
- **Ne oluyor:** …
- **Ölçüm:** taşma 37px · element `<div class="...">`
- **Neden:** … (koda bakarak; hangi dosya hangi satır)
- **Öneri:** …
- **Görüntü:** `shots/dashboard-375.png`

## 2. Orta bulgular
(aynı format, kısa)

## 3. Sayfa × çözünürlük matrisi

| Sayfa | 375 | 430 | 768 | 1024 | 1440 | 1920 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| /dashboard | ✅ | ✅ | 🔴 | ✅ | ✅ | ✅ |

## 4. Yönlendirme kabukları

| Rota | Beklenen hedef | Gerçekleşen | Durum |
|---|---|---|---|

## 5. Konsol / ağ hataları

| Sayfa | Hata | Sayı |
|---|---|---:|

## 6. Temiz çıkanlar
(kısa liste — neyin çalıştığı da bilgidir)
```

---

## Yöntem kuralları — bunlara uy

1. **Ölçüme güven, göze değil.** Her bulgunun yanında bir **sayı** olsun
   (kaç px taştı, kutu kaç×kaç). "Bozuk görünüyor" bulgu değildir.

2. **Kök nedeni koddan bul.** Bir taşma bulduysan hangi CSS dosyasının hangi
   kuralından geldiğini söyle. `docs/audit/landing-responsive-audit.md`
   bunun iyi bir örneği — oradaki detay seviyesini hedefle.

3. **Sahte bulgu üretme.** Sayfa yüklenmesini bekle (`networkidle` +
   iskeletlerin kaybolması). Yarım yüklenmiş sayfadan bulgu çıkarma.

4. **Giriş gerekiyor.** Dashboard rotaları korumalı; `/login?next=<rota>`'ya
   yönlendirir. Oturumu **bir kez** aç, `storageState` ile sakla. Form
   yapısı yukarıda §4'te ölçülmüş hâliyle var — seçici tahmin etme.

5. **Boş veri ≠ hata.** Kullanıcının playlist'i yoksa boş durum görünür —
   bu doğru davranıştır. **İskelet takılı kalması** hatadır, ikisini karıştırma.

6. **Ekran görüntüsü tam sayfa olsun** (`fullPage: true`), yalnız görünen
   alan değil. Alt kısımdaki bozukluklar böyle yakalanır.

7. **🔴 Canlıya yazma yok.** §5'teki yasak listesi bağlayıcı. Şüphedeysen
   yapma ve raporda *"bu akış test edilmedi, sebep: yazma işlemi"* diye yaz.
   Eksik ölçüm, bozulmuş üretim verisinden iyidir.

8. **Üretim hızlıdır, ama yine de bekle.** Vercel CDN'den geliyor; yine de
   veri çeken bölümler için iskeletlerin kaybolmasını bekle. `networkidle`
   tek başına yetmeyebilir — TanStack Query arka planda çekmeye devam eder.

---

## Otoriteler — bulguyu bunlara göre değerlendir

| Konu | Dosya |
|---|---|
| Dashboard tasarım anayasası | `docs/design/katmanlar/dashboard-design.md` |
| Frontend akış kuralı | `docs/reference/kural-frontend-akisi.md` |
| Mevcut denetim örneği | `docs/audit/landing-responsive-audit.md` |
| Mevcut geometri testi | `e2e/layout-audit.spec.ts` (yardımcıları yeniden kullan) |

⚠ `e2e/layout-audit.spec.ts` içinde `expectNoHorizontalScroll`,
`expectAllWithinViewport`, `expectNoCollapsedBoxes` yardımcıları **zaten var.**
Kendi versiyonunu yazma, onları kullan (proje kuralı: *"X gibi olsun" = X'in
bileşenlerini kullan*).

⚠ Playwright'ta helper'ı ayrı dosyaya taşıma — o dosyanın başındaki nota göre
`context.conditions` hatası veriyor. Spec içinde inline tut.
