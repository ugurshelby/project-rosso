# Birleşik Denetim Raporu — Web + Mobil (2026-08-08)

> **Girdi 1:** `docs/audit/2026-08-08/raporu.md` — Cursor, görsel/geometri
> (24 rota × 6 çözünürlük = 144 hücre, 147 ekran görüntüsü)
> **Girdi 2:** `docs/audit/2026-08-08-performans/raporu.md` — Claude, Lighthouse
> + Core Web Vitals (8 girişsiz rota)
> **Girdi 3:** Bu belge — ham `overflow.json` bağımsız analizi + **mobil app taraması**
>
> **Kod değişikliği:** Yok. Bu bir değerlendirme turu.

---

## 0. Özet — doğrulama sonrası

Cursor'un ham verisini **yeniden analiz ettim** ve her kritik iddiayı koda/canlıya
karşı sınadım. Sonuç: **3 kritik iddiadan 3'ü de yanlış sınıflandırılmış**, ama
raporun ıskaladığı **1 gerçek kritik** bulgu ham veride duruyordu.

| Kaynak | İddia | Doğrulama |
|---|---|---|
| Cursor | 3 kritik "çökmüş kutu" | ❌ **Üçü de kasıtlı tasarım** |
| Cursor | `/messages` yönlendirmiyor 🔴 | ❌ **Yanlış** — oturum yokken `/login`'e gidiyor |
| Cursor | "İskelet takılı kalıyor" (5 sayfa) | ❌ **Lazy-loading'in doğru çalışması** |
| Cursor | "Metin kırpılması" (22 orta) | ⚠ **%26'sı sahte** (sr-only) |
| **Ham veri** | `interactiveOob: 6` | ✅ **GERÇEK KRİTİK — Cursor raporlamadı** |
| Claude | LCP 6.856ms (landing) | ✅ Doğrulandı |
| Claude | 10 `<span aria-label>` geçersiz | ✅ Doğrulandı |

**Tek cümlelik teşhis:** Web'de **bir gerçek kritik** (mobilde `/social`
sekmesine ulaşılamıyor) + **bir performans krizi** (landing LCP 6,9sn) var;
**mobil app aynı hataların çoğundan yapısal olarak bağışık.**

---

## 1. 🔴 GERÇEK KRİTİK — `/social` üçüncü sekmesi ekran dışında

**Cursor bunu raporlamadı** — ham `overflow.json`'da `interactiveOob` alanında
duruyordu, rapora taşınmamış.

**Ölçüm** (375px ve 430px, üç sekmede de tekrarlıyor — 6 hücre):

```json
{"tag":"BUTTON","text":"Sohbetler","cls":"social-module__cCfDBq__tab","x":326,"w":141}
```

`x=326 + w=141 = 467px` · viewport **375px** → düğmenin **%65'i ekran dışında.**

**Görsel kanıt** (`../../rosso-audit-shots/2026-08-08/social-eslesme-375.png`): sağ kenarda yalnız bir
konuşma balonu ikonu ve kesik bir "S" harfi görünüyor.

**Kök neden** — `src/app/(dashboard)/social/social.module.css:61`:
```css
.tabs {
  display: inline-flex;   /* ← sabit genişlik, sarma yok, max-width yok */
  gap: var(--space-1);
  padding: 3px;
}
```
Üç sekme yan yana sabit genişlikte; 375px'e sığmıyor.

**Neden `docOverflow: 0` çıktı:** bir üst kapsayıcı taşmayı gizliyor. Sayfa
gövdesi yatay kaymıyor — **ama düğmeye ulaşılamıyor.** "Yatay taşma yok"
demek "her şey erişilebilir" demek değil.

⚠ Bu tam olarak `feedback_yeni_yuzey_denetim_bosluklari` hafızasındaki
**"taşan sekme şeridi"** dersi. Aynı hata, yeni yüzeyde tekrar.

**Etki:** Mobil kullanıcı **sohbetlerine web'den ulaşamıyor.**

---

## 2. 🔴 Landing performans krizi (Claude ölçümü — doğrulandı)

| Koşul | LCP |
|---|---:|
| Masaüstü, kısıtlamasız | 787 ms |
| **Gerçek telefon (4x CPU + Slow 4G)** | **6.856 ms** |
| Pricing, aynı koşul | 2.324 ms |

Eşik 2.500ms. TTFB **51ms** (mükemmel) → suç sunucuda değil, **render'da**
(%99 render gecikmesi).

**Kök neden:** tek bir düzen hesabı **903 ms**, 262 düğümün tamamı yeniden
hesaplanıyor. DOM boyutu normal (313), **yapısı** sorunlu: 14 seviye derinlik,
`marqueeTrack` altında 22 çocuk.

Ayrıca 1440px'de bir kez **`PAGE_HUNG`** (sayfa yanıt vermedi); ikinci deneme
geçti ama **91 saniye** sürdü (mobilde aynı ölçüm 10sn).

→ `showcase-mockups` + `marqueeTrack`, `landing-responsive-audit.md`'de zaten
**"YENİDEN YAZ"** işaretliydi. Artık iki bağımsız gerekçe var: responsive **ve**
performans. `marketing-sinematik-yuzey-plani.md` M2/M3 kapsamı.

---

## 3. ❌ Cursor'un 3 "kritik"i — üçü de kasıtlı tasarım

### 3.1 `dot` 7×7px — carousel noktası

`src/components/social/public-profile-view.module.css:175` — fotoğraf
carousel'inin nokta göstergesi. `role="tab"` + `aria-label` + `aria-selected`
hepsi doğru. **Çökmüş değil.**

⚠ **Ama gerçek bir sorun içeriyor:** 7×7px dokunma hedefi 44px kuralının çok
altında. Doğru sınıf: **orta öncelikli dokunma hedefi**, kritik çökme değil.

### 3.2 `segment` 168×3px — hikaye ilerleme çubuğu

`recap-deck.module.css:77` — Instagram tarzı story progress bar. `height: 3px`
kasıtlı. **Çökmüş değil.**

### 3.3 Grafik elemanları

Ham veride `collapsed` listesinin çoğu: `ListeningIntensityCard__bar` (17×),
`StreakGenreCard__pieSeg` (12×), `genreDot` (12×). Çubuk grafik ve pasta
dilimi — ince olmaları **gerekiyor**.

---

## 4. ❌ `/messages` yönlendirme "hatası" — yanlış

Cursor: *"`/messages` → `/social` yönlendirmiyor 🔴"*

**Canlı ölçüm:**
```
HTTP/1.1 307 Temporary Redirect
Location: /login?next=%2Fmessages
```

Middleware **önce** çalışıyor; oturum yoksa `/login`'e gönderiyor,
`permanentRedirect` sıraya hiç gelmiyor. Giriş yapılsaydı `/social`'a gidecekti.

**Yani yönlendirme doğru çalışıyor** — Cursor o an oturumsuzdu.

---

## 5. ❌ "İskelet takılı kalıyor" — lazy-loading'in kanıtı

Cursor 5 sayfada "5sn sonra hâlâ görünür" dedi: `/taste` 39 · `/playlists/liked`
36 · `playlist-id` 27 · `/dashboard` 5 · `/profile` 5.

**Kök neden** — `src/components/media/cover-art.tsx:220`: kapak isteği
**`IntersectionObserver`** ile tetikleniyor; görsel **ekrana girmeden** istek
atılmıyor (satır 297-299: `resolved=false` → iskelet).

`fullPage: true` tam sayfayı **çeker** ama viewport hâlâ 1920×1080 — sayfanın
altındaki kapaklar hiç görünür olmadığı için observer tetiklenmiyor.

**Kanıtlayan desen:** en çok iskelet en uzun sayfalarda. Sayfa uzadıkça ekran
dışı kapak sayısı artıyor — tam olarak lazy-loading beklentisi.

⚠ Bu **doğru davranışın** ölçüm yöntemi tarafından hata gibi gösterilmesi.

---

## 6. ⚠ "Metin kırpılması" — %26'sı sahte

Ham veri: **272 olay**. Ayrıştırdım:

| Sınıf | Olay | Değerlendirme |
|---|---:|---|
| `client ≤ 2px` (sr-only gizli etiket) | **72** | ❌ Sahte — görünür metin değil |
| Uzun şarkı/sanatçı adı ellipsis | ~180 | ⚠ Kütüphanede normal ve kasıtlı |
| `"DavranışDerin"` birleşik görünen | 6 | ❌ Sahte — iki ayrı `<span>` |
| Gerçek dar kırpılma | ~14 | ✅ Bakılmalı |

**`"DavranışDerin"` açıklaması:** `identity-badges.tsx:46-47` — `badgeAxis`
("Davranış") ve `badgeWord` ("Derin") **iki ayrı `<span>`**. Ölçüm betiği
`textContent` okuyunca birleşik gördü. Ekran görüntüsünde (`taste-375.png`)
rozetler doğru: eksen üstte küçük, kelime altta büyük.

---

## 7. ✅ Doğrulanan iyi haberler

- **Yatay taşma: 144 hücrenin hiçbirinde yok** (`docOverflow: 0`) — kutsal
  kural tutuyor
- **JS hatası: 0** · başarısız gerçek ağ isteği: 0
- 29 `ERR_ABORTED`'ın **hepsi `_rsc=` prefetch** — Next.js gezinirken iptal
  ediyor, **normal davranış**, hata değil
- Erişilebilirlik 94-98 · SEO 100/100 · En iyi uygulamalar 96-100

---

## 8. 📱 MOBİL APP TARAMASI — web sınıfları mobilde var mı?

**Yöntem:** web'de bulunan her hata sınıfı `apps/mobile`'da **ölçülerek** arandı.

| # | Web bulgusu | Mobil durumu | Sonuç |
|---|---|---|---|
| 1 | Sekme şeridi taşması (`inline-flex`) | `TabBar`: `flex: 1` + `numberOfLines={1}` + `adjustsFontSizeToFit` | ✅ **Yapısal bağışık** |
| 2 | `<span aria-label>` geçersiz (10 yer) | 41 tıklanabilir ↔ **65 `accessibilityLabel`** + 49 `accessibilityRole` | ✅ **Temiz** |
| 3 | `<main>` işaretçisi yok | RN'de karşılığı `accessibilityRole` — kapsama yeterli | ✅ **Konusuz** |
| 4 | Dokunma hedefi < 44px | 2 `dot` var ama **dekoratif** (tıklanabilir değil); 18 yerde `minHeight ≥ 44`; 6 yerde `hitSlop` | ✅ **Temiz** |
| 5 | Palet ihlali (`#ddad81` kahve-bej) | `#F59E0B` amber var **ama** `warning` + `pop` token'ı — **semantik** | ✅ **İhlal değil** |
| 6 | `ScrollView` + `.map()` (M2) | 3 ekranda ikisi de geçiyor ama **üçü de `FlatList` kullanıyor**; `.map()` sabit 10 kapaklık şerit için | ✅ **Temiz** |
| 7 | CSP `unsafe-inline` | Web'e özgü | — |
| 8 | Landing düzen maliyeti | Mobilde landing yok | — |

### 🔴 Mobilde ölçülemeyen — gerçek boşluk

**Mobil erişilebilirlik hiç ÖLÇÜLMEDİ.** Lighthouse RN'de çalışmaz. Yukarıdaki
tablo **kod taramasıdır**, canlı doğrulama değil. `accessibilityLabel` sayısı
yüksek olması "ekran okuyucu doğru okuyor" demek değil.

**Ölçüm yolu:** Android TalkBack / iOS VoiceOver ile fiziksel cihazda tur —
Efendim'in APK testine eklenebilir.

**Mobil kontrast da ölçülmedi** — `tokens.ts` renk çiftleri WCAG'a karşı
hesaplanmadı. Bu ucuz bir iş (web'de yaptığım gibi hesapla).

### 📌 Ters yönde ders

Mobil `TabBar`, web'in düştüğü tuzağa **düşmemiş** çünkü `mobil-design.md` §18
*"yatay scroll YASAK — sığmıyorsa metin küçülür, şerit kaymaz"* diye yazıyor
ve bileşen bunu uyguluyor.

→ **Web'in `.tabs`'ı mobilin `TabBar`'ından öğrenmeli.** Düzeltmenin şablonu
elimizde.

---

## 9. Öncelik sırası — birleşik

| # | İş | Nerede | Maliyet | Neden |
|---|---|---|---|---|
| **1** | `/social` sekme şeridi taşması | `social.module.css:61` | ~3 satır | **Sohbetlere ulaşılamıyor** |
| **2** | `auth-shell.tsx:94` → `<main>` | web auth | **1 kelime** | 3 sayfa, ekran okuyucu |
| **3** | 10 `<span>` → `role="img"` | web (8'i dashboard) | 10 satır | Ekran okuyucu hiç okumuyor |
| **4** | Çerez düğmesi kontrast 4.15→5.65 + `<h5>` | `accept-cookies` | 2 satır | Tüm marketing |
| **5** | `dot` 7×7 → `hitSlop` veya büyütme | `public-profile-view` | ~2 satır | Dokunma hedefi |
| **6** | Mobil kontrast hesabı | `tokens.ts` | ölçüm | Hiç yapılmadı |
| **7** | Mobil TalkBack/VoiceOver turu | fiziksel | Efendim | Tek gerçek doğrulama |
| **8** | Landing `PAGE_HUNG` — 3-5 kez tekrar ölç | web | ölçüm | Teşhis netleşsin |
| **9** | `showcase-mockups` + marquee düzen maliyeti | **M2/M3** | faz | LCP 6,9sn → <2,5sn |
| **10** | CSP nonce'a geçiş | web | mimari | Karar Efendim'in |

1-5 arası toplam **~18 satır**, hepsi tek başına test edilebilir.

---

## 10. Kapsam boşlukları (dürüstçe)

- **Dashboard rotalarında Lighthouse/CWV yok** — performans/erişilebilirlik
  ölçümü yalnız 8 girişsiz rotada yapıldı.
  ⚠ **Düzeltme:** Sebebini "test kimliği yok" diye yazmıştım — **yanlıştı.**
  `.env.local:41-42`'de `ROSSO_EMAIL`/`ROSSO_PASSWORD` **zaten var**; Cursor
  onlarla giriş yaptı. Ben `TEST_USER`/`E2E_*` adlarını aradığım için
  bulamamıştım. **Engel yok, ölçüm genişletilebilir** (D2.1).
- **Mobil canlı ölçüm yok** — §8 tablosu kod taraması. Fiziksel cihaz şart.
- **Cursor'un ekran görüntüleri incelenmedi** (147 adet) — 2 tanesine baktım
  (`taste-375`, `social-eslesme-375`), ikisi de bulgu doğrulamak içindi.

---

## 11. Yöntem dersi — bu turdan çıkan

**"Ölçüm çıktısı" ile "bulgu" aynı şey değil.** Cursor 144 hücre ölçtü,
sayılar doğru; ama sınıflandırma üç yerde yanlıştı:

| Hata | Nasıl oluştu |
|---|---|
| Kasıtlı ince eleman → "çökmüş kutu" | Eşik (8px) kör uygulandı, bağlam okunmadı |
| Lazy-loading → "iskelet takılı" | Ölçüm yöntemi davranışı tetikledi |
| `sr-only` etiket → "metin taşması" | `client=1px` görünür sanıldı |
| Oturumsuz yönlendirme → "🔴 hata" | Middleware sırası bilinmiyordu |

Ve tersi de oldu: **gerçek kritik bulgu (`interactiveOob`) ham veride durdu,
rapora çıkmadı.** Rapor 3 sahte kritik gösterirken 1 gerçek olanı atladı.

→ Ders: **ham veriyi okumadan rapora güvenme.** Aynı kural bana da uygulanır.
