# Mobil (V6) — design.md (★ BAĞLAYICI)

> **Kapsam:** `apps/mobile` — React Native + Expo (managed), hedef Android APK.
> **Durum:** 🟩 **ETKİLEŞİM KATMANI TAMAMLANDI (2026-08-14, §11.2 + §11.3)**.
> V3 yapıyı, V4 sinematik dili, V5 kimlik katmanını tanımladı;
> **V6 etkileşimi** ekledi.
>
> **V6 farkı — DOKUNMA · JEST · SAHNE · GEZİNME.** Efendim'in "jarvis" turu:
> *"toggle'lar, butonlar, navbar bana iOS gibi gelmiyor, biraz dandik
> geliyor."* V5'e kadar tüm iş **görsel** katmandaydı (renk, doku, tipografi)
> ve o katman olgunlaşmıştı. Ölçüm, boşluğun başka yerde olduğunu gösterdi:
>
> | Katman | Durum (V5 sonrası) |
> | --- | --- |
> | Haptik | **yok** — `expo-haptics` bağımlılıkta bile değildi |
> | Jest | **yok** — `gesture-handler` 0 import, kök view yok |
> | Reanimated | bağımlılıkta **var**, `src`'de **0 kullanım** |
> | Basma geri bildirimi | 3 ayrı yerde **3 ayrı dil** |
> | Sheet (§2.3 kalıbı) | **hiç uygulanmamış** — `Modal` kullanımı 0 |
> | Sekme geçişi | **hiç animasyon yok** — anında takas |
>
> Ekran **güzel görünüyor ama ölü hissettiriyordu**. V6 bunu kapatır.
> V3+V4+V5'in tüm kuralları geçerli; §11.2 ve §11.3 üzerine eklenir.
>
> **Uygulanan 7 katman:** K1 fizik temeli · K2 dokunma dili (§11.2) ·
> K3 jest · K4 sahne fiziği · K5 gezinme sürekliliği (§11.3) ·
> K6 erişilebilirlik denetimi · K7 ölçüm+sertleştirme (§14.1).
>
> ⚠ **Bu katmanların hiçbiri emülatörde doğrulanamaz** — haptik, jest ve
> sheet ancak gerçek cihazda/APK'da ölçülür.
>
> **V5 farkı — §20 KİMLİK KATMANI.** Efendim'in ikinci APK turu: *"web'de
> sinematik estetiğe vardık, mobilde çok büyük bir gecikme var."* Fark
> ölçüldü ve §19'un tarif ettiği şeyin **uygulanmadığı değil, yarım
> uygulandığı** görüldü:
>
> | Katman | Web | Mobil (V4 sonrası) |
> | --- | --- | --- |
> | Kimlik fontu | 4 display ailesi | **0** — hepsi sistem fontu |
> | Grain (film tanesi) | %3,5 | **yok** |
> | Atmosfer nefesi | 28s/34s | **yok** |
> | Kart gölgesi | `0 12px 28px -18px` | sığ + sert |
>
> Renk, boşluk ve düzen doğru olsa bile **tipografi ve doku** farkı tek
> başına "ikinci sınıf" hissini üretiyordu. V5 bunu kapatır.
> V3+V4'ün tüm kuralları geçerli; §20 üzerine eklenir.
>
> **Kanıt:** `decisions/mobil-app-yeniden-kurulum-doğrulama.md` (Efendim) ·
> `decisions/mobil-gorsel-denetim-jarvis-bulgulari.md` (kök nedenler) ·
> `lighthouse/app-gorsel-denetim/09-08-26/` (52 ekran görüntüsü)
>
> **İlişkili:** `plans/mobil-app-yeniden-kurulum-plani.md` (★ aktif) ·
> `archive/planlar/mobil-web-yapi-kararlari-KARARLAR-ALINDI-2026-08-07.md`
> (kararların gerekçesi) ·
> `teknik/mobile-design.md` (evrensel mobil sistem) ·
> `referans/ux-laws-reference.md` (25 davranışsal yasa)
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**

---

## 0. ANA İLKE — "Web nasılsa app de öyle"

Efendim'in 2026-08-07 kararı, bu dosyadaki her maddeden önce gelir:

> **Aynı sayfalar · aynı section'lar · aynı sıra · aynı içerik.**
> Fark yalnız **uyarlama**dır: dokunma, başparmak, ekran genişliği, offline.

Bu, "mobil basitleştirilmiş sürümdür" fikrinin **reddi**. Mobilde bir section
eksikse bu bir tasarım kararı değil, **eksik iştir**.

⚠ **İstisna yok** demek değil: mobilde *nasıl* göründüğü değişebilir (bento
sütun sayısı, sekme yerine kaydırma), *ne* gösterdiği değişemez.

### V2'de bu ilkenin çiğnenme sicili (2026-08-07 derin okuma)

| Bulgu | Ölçüm |
| --- | --- |
| Web `src/` ↔ mobil kapsam | 419 dosya / 45.800 satır ↔ 97 / 13.349 (**%29**) |
| Web bileşen klasörü ↔ mobil | 24 ↔ **3** |
| Dashboard bölümü | web 11 ↔ mobil **3** |
| Track/artist/album detay ekranı | web var ↔ mobil **hiç yok** |
| `HistoryScreen` tıklanabilirlik | **0** `onPress` |
| `PlaylistDetailScreen` tıklanabilirlik | **0** `onPress` |

**Ders:** Mobil ekran yazarken web karşılığı **yan yana açılır**. Bölüm
listesi ve sıra oradan kopyalanır, sonra mobile uyarlanır.

---

## 1. Katmanın kimliği

Efendim'in konumlandırması (revizyon notu blok 4-5):

> *"Rosso 'yalnızca web sitesi' değil — Instagram gibi, web destekleyici,
> **asıl ürün mobil uygulama.**"*

Mobil, web'in küçültülmüş hâli **değil**. Sosyal/mesajlaşma/profil/keşif/
bildirim doğal olarak mobile ait; mobil bunların **evi**.

### Öncelik sırası (Efendim'in kesin sıralaması)

> **Performans > Hız > Güvenlik > Kullanılabilirlik > Tasarım**

Bu, bu dosyadaki her estetik kararın üstündedir. Güzel ama takılan bir ekran,
sade ama akıcı olana yenilir. **Tasarım listenin sonunda — ama listede.**

### Alışkanlık transferi — Jakob's Law

| Kaynak | Ne alınır |
| --- | --- |
| **Instagram** | Mesajlaşma/sohbet · profil (görüntüleme+düzenleme) · fotoğraf ekleme · takip/etkileşim · **bildirim paneli** · gezinme mantığı |
| **Spotify** | Müzik odaklı deneyim · sanatçı/albüm sayfaları · geçiş animasyonları · liste yapıları · görsel hiyerarşi |

**Hedef:** kullanıcı ilk açılışta *"nereye dokunacağını tahmin edebilmeli."*
**Kopyalama değil** — alışkanlıktan yararlanma.
*(Jakob's Law → `referans/ux-laws-reference.md` #13; web karşılığı
`dashboard-design.md` §14 denetim tablosu.)*

---

## 2. Navigasyon — V3 yapısı (KESİN)

### 2.1 Bottom navigation — 5 sekme, statik

```
Playlists (Library) · Recap · [Home / Dashboard] · Journey · History
```

| Kural | Değer |
| --- | --- |
| Sekme sayısı | **TAM 5** — sınır aşılmaz, 6. sekme kesinlikle yasaktır |
| Home / Dashboard | **merkez + her zaman vurgulu** |
| Sosyal Keşif | **Seçenek A Modeli (2026-09-11):** Alt bara tıkıştırılmaz; Dashboard üzerinde "Sosyal & Zevk Eşleşmeleri" Bento kartı ve üst barda Sohbet/Mesajlaşma ikonu üzerinden modal/push stack (`HomeNavigator.tsx`) ile açılır |
| Date/Music toggle | **KALDIRILDI** — nav statik |
| Taste sekmesi | **YOK** → Dashboard'da CTA kartı |
| Profil sekmesi | **YOK** → üst şeritte avatar |

⚠ **Navigasyon Anayasası:** Alt barda 6. sekme kesinlikle yasaktır (`RootNavigator.tsx`). Sosyal keşif modülü alt bara zorla tıkıştırılmaz; Seçenek A modeliyle ana sayfa bento kartı ve üst bar sohbet aksiyonu üzerinden yönetilir.

### 2.2 Üst şerit

```
[bildirim 🔔] [sohbet 💬] [ayarlar ⚙] [avatar]
```

- **Avatar** profil fotoğrafı tabanlı — ikon değil. Fotoğraf yoksa
  deterministik gradyan + baş harf (§3.7 mantığı).
- **Sohbet ikonu:** Okunmamış mesaj sayısı varsa accent rozetiyle gösterilir, doğrudan `SocialMain` (Chats sekmesi) veya `ChatScreen` akışına yönlendirir.
- Üst köşe = **ikincil/nadir** eylem bölgesi (Fitts). Birincil eylem asla buraya.

### 2.3 Menü kalıpları — hangisi nerede

| Kalıp | Nerede |
| --- | --- |
| **Tab Bar** | Birincil gezinme (5 sekme) |
| **Sheet** | Bağlam koruyan ikincil eylem · filtre paneli · bildirim paneli |
| **Three Dots** | Kart içi taşma menüsü |
| **Stack push** | Detay sayfaları (track/artist/album/playlist/profil/sohbet) |
| **Tam ekran** | Recap story · Journey immersive (tab bar gizlenir) |

🚫 **Kullanılmayanlar:** Grid (3 eşit kart yasağı) · Rectangular (başparmak
erişimini bozar) · **Rudder** (merkezî "+" içerik-üretme vaadi verir — Rosso
*hatırlama* ürünü) · **Drawer** (V3'te bottom nav + üst şerit yeterli).

### 2.4 Geri davranışı

- **Android donanım geri tuşu** her stack ekranında çalışır — pazarlık yok.
- Kaydırma jesti desteklenir.
- Detay ekranında sol üstte geri oku.
- Tam ekran sahnelerde (Recap/Journey) **kapat (✕)** — geri değil, çıkış.

---

## 3. Stil karması

| Stil | Oran | Nerede | Dosya |
| --- | --- | --- | --- |
| **Card-Based** | %50 | Liste satırı, profil kartı, sohbet balonu | `stiller/card-based.md` |
| **Dark Mode First** | %30 | Zemin — OLED'de pil + kontrast | `stiller/dark-mode-first.md` |
| **Bento Grid** | %20 | Dashboard istatistik blokları · **Ayarlar** | `stiller/bento-grid.md` |

⚠ **Glassmorphism ölçülü** — `backdrop-filter` RN'de pahalı; yalnız sabit
yüzeylerde (tab bar, header), liste öğelerinde **asla**.

---

## 4. Renk — TEK PALET: Deep Violet

**Palet seçici YOKTUR** (2026-08-01). Token kaynağı:
`apps/mobile/src/theme/tokens.ts` — değerler web `globals.css` Deep Violet
paletinden **birebir** alınır.

```
bg #0A0910 · surface #16141F · surfaceHi #1F1C2C · border #2A2637
textPrimary #F4F4F5 · textSecondary #A5A0B5 · textTertiary #6E6980
accent #7C5CFF · accentHover #9D84FF · accentFg #FFFFFF
dataRamp[5] · categoryColors{6} — yalnız veri görselleştirmede
```

- Dark-first zorunlu, ama **saf siyah (#000) değil** — halation önlenir.
  Nötr griler kasıtlı morun içine kaydırılmış; nötr karşılığıyla değiştirme.
- **Accent disiplini** (`dashboard-design.md` §3.1 ile aynı): mor yalnız
  *nerede olduğunu* ve *ne yapabileceğini* işaretler. İstatistik sayıları,
  sıra numaraları, oklar, dekoratif ikonlar accent **almaz**.
- ⚠ **Hata/uyarı accent DEĞİLDİR.** *(Von Restorff #6 — accent'i uyarı
  sanmak, projede daha önce yakalanmış bir hatadır.)*
- **Işık tek yönlü:** üstten gradyan + alta gölge. Her yöne yayılan glow yasak.
  RN'de `expo-linear-gradient` + üstte 1px `rgba(255,255,255,.05)`.
- **Sayılar mono + tabular**, `tr-TR` binlik ayraç.
- **Kapaksız içerik** deterministik gradyan (`cover-fallback.ts`).
- **Ops-teal yasak.**

### 4.1 Mood kartı — tek bilinçli sapma (2026-08-07)

Playlists hero'sundaki **Mood** kartı, sarı-turuncu-mor geçiş + canlı ışık
efektiyle diğer ikisinden ayrışır. Bu **Von Restorff Effect**'in kasıtlı
uygulamasıdır: üç kart aynı **yapıda**, biri farklı **renkte** → göz oraya gider.

⚠ Sınır: yapı/boyut/tipografi **aynı kalır**. Ayrışma yalnız renk ve efektte.
Bu sapma **yalnız bu karta** özeldir, palete genel bir kapı açmaz.

---

## 5. Tipografi

| Rol | Font | Not |
| --- | --- | --- |
| UI iskelet | Geist | Sistem fontuna düşüş kabul edilebilir (performans) |
| Sayısal | Bebas Neue | Büyük istatistikler |
| Sosyal başlık | Barlow Semi Condensed | Profil/keşif |
| Mono | Geist Mono | Tabular sayı |

| Kural | Değer |
| --- | --- |
| Gövde metni | **≥16px** (`teknik/mobile-design.md` §3) |
| Mutlak taban | **14px** — altına inilmez |
| Hiyerarşi | En fazla **3 boyut**; gerisi ağırlık/renkle |
| Satır uzunluğu | 30–50 karakter |
| Satır yüksekliği | Gövde 1.3–1.5 · başlık 1.1–1.3 |

⚠ **Ellipsis yasağı** (recap kartlarından miras): metin kırpılacaksa önce
**boyut/satır sayısı** ayarlanır. `…` son çare değil, **tasarım hatasının
işareti**dir.

---

## 6. Layout & ergonomi

### 6.1 Izgara ve boşluk

| Kural | Değer |
| --- | --- |
| Izgara | 4 sütun (375px viewport) |
| Kenar boşluğu | 16px |
| Sütun aralığı | 16px |
| Dikey ritim | **8pt taban** — 8/16/24/32/40/48/64 |
| Mikro boşluk | 4px (yalnız ikon↔etiket) |

🚫 Masaüstü 12 sütunlu ızgara mobile **kopyalanmaz**.

### 6.2 Dokunma — Fitts's Law

| Öğe | Değer |
| --- | --- |
| Dokunma hedefi | **min 44×44pt** — pazarlık yok |
| Liste satırı | min 56px |
| Buton | min 48px yükseklik · `radius.md` |
| Kart yarıçapı | `radius.lg` (16px) |
| Küçük ikon | görünmez 44pt alan (`touchTargetCompact` deseni) |

**Başparmak bölgesi:** birincil eylemler ekranın **alt üçte biri**nde.
Ardışık kontroller arasındaki başparmak yolu kısaltılır.

### 6.3 Safe area — ZORUNLU

> ⚠ **Bu maddeyi atlamak V2'nin en görünür arızasını üretti.**

- Her tam ekran sahne `useSafeAreaInsets` kullanır.
- Üstte çentik/durum çubuğu, altta home indicator payı **içeriğe** verilir,
  yalnız kabuğa değil.
- **Overlay kabuk, içeriğe kendi yüksekliğini bildirmek zorundadır.** Bkz. §9.

---

## 7. Faz kilidi — mühürlü göster (2026-08-07, BAĞLAYICI)

Efendim'in kararı, hem web hem mobil için:

> Hiçbir kart **boş** veya **placeholder** görünmez. Kullanıcı ilk günden son
> fazdaki tasarımın **tamamını** görür — aynı sayfalar, aynı section'lar,
> aynı boyutlar. Fark yalnızca **kilit**.

| Aşama | Davranış |
| --- | --- |
| Kilitli | **blur + mühür** — düzen bozulmaz, boyut korunur |
| Faz açıldı | Kilit **titreşir** ("tıkla" der gibi) |
| Dokunuldu | **Congrats animasyonu** → kilit kırılır, içerik açılır |
| Sonuç | Kullanıcı hangi kilidin ne zaman açılacağını **bilir** |

**Neden:** Gizem + hedef duygusu. Kullanıcı bir sonraki faza geçmek **ister**,
çünkü ne kazanacağını görüyor. *(UX: Goal Gradient #16 + Zeigarnik #17 —
bitmemiş görev hatırlanır; Endowed Progress #18 — ilerleme görünür.)*

⚠ **Dürüstlük şartı:** Mühür arkasındaki içerik **gerçek olmalı** — sahte
önizleme, uydurma sayı gösterilmez. Blur gerçek bir şeyi örter.

🔴 **V2/web mevcut durumu bunu YAPMIYOR:**
- Mobil `phase-locked.tsx` → **tam ekran engel** döndürüyor
- Web → `{caps.canSeeX && ...}` ile bölümü **tamamen gizliyor** (düzen kayıyor)

Düzeltme: ortak **kilit kabuğu** bileşeni (`components/phase/locked-shell`).

---

## 8. Durumlar — üç değil, BEŞ

Her liste/ekran için tasarlanır:

| Durum | Gösterim |
| --- | --- |
| **Yükleniyor** | Skeleton — gerçek içeriğin iskeleti, spinner **değil** |
| **Boş** | Anlamlı boşluk mesajı + varsa eylem |
| **Hata** | Ne oldu + tekrar dene |
| **Hazırlanıyor** | Paket üretilmedi → *"analiz ediliyor"* — canlı hesaba **düşme** |
| **Çevrimdışı** | §10 |

⚠ **Sıfır ≠ bilinmiyor.** Paket yoksa `0` yazılmaz; durum söylenir.

---

## 9. Tam ekran sahneler — Recap & Journey

> ⚠ Bu bölüm `recap-journey-design.md` katmanının **mobil uygulamasıdır**.
> Web'de "üç ayrı turda düzeltildi denip üçünde de scroll kaldı" sicili var;
> mobilde **aynı sınıf hata** V2'de tekrarlandı.

### 9.1 Chrome ↔ içerik sözleşmesi (BAĞLAYICI)

**V2 arızası (2026-08-07 ölçümü):**
- `recap-story-chrome.tsx` → `absoluteFillObject`, `zIndex: 2` — içeriğin üstünde
- Kartlar → `<View style={{ width, flex: 1 }}>` — tam ekranı kaplıyor
- `recap-card-frame.tsx` yorumu: *"chrome overlay ile uyumlu padding"* →
  **kodda hiç padding yok**
- **13 kartın hiçbirinde** `useSafeAreaInsets` yok (ölçüldü: 0 dosya)

→ Story-bar, kapatma düğmesi ve sayaç metinleri **eziyor**; içerik üstten ve
alttan **kırpılıyor**.

**Kural — yapısal çözüm, nokta düzeltme değil:**

1. Chrome kendi yüksekliğini **hesaplar ve yayınlar**
   (üst: `insets.top + storyBar` · alt: `insets.bottom + footer`).
2. Kart çerçevesi bu değerleri **padding olarak alır** — varsayılan değil,
   gerçek ölçüm.
3. Hiçbir kart bileşeni kendi başına safe-area hesaplamaz — çerçeveden gelir.
4. Yorum bir şey iddia ediyorsa **kod onu yapmalı**. *(V2'de yorum "padding var"
   diyordu, kod yapmıyordu — bu yalnız bir hata değil, güven kaybıdır.)*

### 9.2 Sahne kuralları

- Sahne **ekranın kendisidir** — kart çerçevesi (radius/border/gölge) yok.
- Tab bar **gizlenir** (`useImmersiveTabBar`).
- Çıkış **✕** ile; geri tuşu da çalışır.
- Scroll **yok** — kart kart ilerler (web ile aynı).
- Sıra web `RecapDeck` ile **birebir aynı**.

### 9.3 Denetim (her kart için ayrı)

- [ ] Üst kırpma yok mu? (story-bar altında)
- [ ] Alt kırpma yok mu? (sayaç üstünde)
- [ ] Ellipsis oluşmuş mu? → tasarım hatası
- [ ] Küçük ekranda (360×640) taşma var mı?
- [ ] Metin `numberOfLines` ile susturulmuş mu? → kırpma gizleniyor demektir

---

## 10. Offline — mobile özgü (2026-08-07 kararları)

Web'de internet yoksa sayfa **açılmaz**; mobilde **açılmalı**.

### 10.1 Ekran politikası

| Tip | Davranış |
| --- | --- |
| Statik/önbelleklenmiş içerik | **Açılır** — önbellekten gösterilir |
| Dış kaynağa muhtaç sayfa/panel | **Connection lost paneli** |
| Sayfada ≥1 online-bağımlı özellik | Panel çıkar *(9.5 kararı)* |
| **Mesajlar** | ⚠ **İSTİSNA** — geçmiş okunur, **gönderme pasif**, panel **çıkmaz** |

### 10.2 Cache süreleri (tip bazlı)

| Tip | Süre | Gerekçe |
| --- | --- | --- |
| Recap · Journey · geçmiş dönem | **30 gün** | donmuş veri |
| Paketler (stats/period/taste/pattern) | **24 saat** | cron günlük üretir |
| Playlist kütüphanesi | **24 saat** | |
| Social (slot/istek) | **1 saat** | günlük değişir |
| Mesajlar | **7 gün** | 9.3 kararı |

⚠ Mesajların önbelleğe girmesi **eski gizlilik kararını değiştirir**
(`PERSIST_BLOCKLIST`). Cihaz kilidi tek koruma katmanı olur — Efendim onayladı.

### 10.3 Gösterim

- Uyarı **ikonu + "bağlantı kopuk"** metni.
- Tasarım *"veri yok"* değil, ***"önbellekten"*** durumunu anlatır.
- Online-bağımlı eylemler **pasif** görünür — gizlenmez.
  *(Recognition over Recall #12: kullanıcı neyin var olduğunu görmeli.)*

---

## 11. Motion

- Yalnız **native driver** (`transform`, `opacity`). Layout animasyonu pahalı.
- Süre web'den bir tık kısa: **200–250ms**.
- Spring: `{ stiffness: 380, damping: 34 }` — **`layoutId` pill kimliği**
  (`rosso-design-system.md` §8.1: *"değiştirilemez"*). ⚠ Bu değer **dokunma
  fiziği için kullanılmaz**; onun reçeteleri §11.2'dedir.
- `AccessibilityInfo.isReduceMotionEnabled` **onurlandırılır**.
- **60fps altına düşen animasyon kaldırılır**, iyileştirilmez.

⚠ Faz kilidi titreşimi ve congrats animasyonu da bu kurala tabidir —
reduce-motion açıksa titreşim yerine statik vurgu.

### 11.1 ★ iOS/Apple dili — web ile ORTAK (2026-08-13, BAĞLAYICI)

Efendim'in talimatı: *"hem mobil app hem web… bir dili olmalı."*
Tam liste `dashboard-design.md` **§3.2-c**'de; burada mobile özgü
karşılıkları:

| Kural | Mobil karşılığı |
|---|---|
| Basma geri bildirimi | ⚠ **§11.2 ile değiştirildi (2026-08-14).** Statik `pressed` stili artık yalnız reduce-motion düşüşüdür; asıl geri bildirim `usePressPhysics` yayıdır |
| Segmented control | Ray `elev0` + `radius.full` + hairline `edge1`; seçili segment `elev3` + gerçek gölge. **Dolu accent DEĞİL** (§4 tek-vurgu bütçesi) |
| Yüzey rampası | `colors.elev0…elev3` + `edge1…edge3` — web `--elev-*` ile birebir aynı basamaklar |
| Skeleton | `elev1` (kart `elev2`nin bir altı): yüklenen şey henüz "gelmemiş" bir yüzeydir |
| Sohbet kaydırma | Yalnız dibe yakınsa (<120px) kaydır; kendi mesajın istisna |
| Bildirim satırı ikonu | `radius.full` + `elev3` — kartın üstünde durduğu okunsun |

⚠ `surface` / `bgElevated` token'ları **değiştirilmedi** (100+ kullanım).
Yeni yüzeyler rampayı kullanır, eskiler kademeli taşınır — web'de de aynı
strateji izlendi.

### 11.2 ★ DOKUNMA FİZİĞİ (2026-08-14 — FAZ JARVIS K1+K2, BAĞLAYICI)

> **Neden bu bölüm var:** Efendim'in tespiti *"toggle'lar, butonlar, navbar
> bana iOS gibi gelmiyor, biraz dandik geliyor."* Kök neden **ölçüldü** ve
> renk/yerleşim değildi — basma geri bildirimi projede **üç ayrı yerde üç
> ayrı şekilde** yazılmıştı (`shared-styles.pressed` statik · `PressableCard`
> elle yazılmış yay · `tab-bar` yalnız opaklık). Aynı üründe üç dokunma dili.
>
> Ayrıca `expo-haptics` bağımlılıkta **yoktu**, `gesture-handler` 0 import,
> `reanimated` bağımlılıkta vardı ama `src`'de **0 kullanım**.

**Tek kaynak:** `src/theme/physics.ts` · `src/components/ui/use-press-physics.ts`

#### Yay reçeteleri — Apple'ın iki parametresi

`apple-design` §4: fizik üçlüsü (mass/stiffness/damping) yerine **damping
ratio** (taşma) + **response** (varış hızı, sn). Dönüşüm `spring()`'te bir kez
yapılır.

| Reçete | damping / response | Nerede |
|---|---|---|
| `press` | 1.0 / 0.22 | Basma-bırakma. **Taşma YOK** — zıplayan düğme oyuncak gibi okunur |
| `move` | 1.0 / 0.40 | Yeniden konumlanma: kayan pill, gösterge |
| `momentum` | 0.8 / 0.40 | ⚠ Taşma YALNIZ burada meşru — kullanıcının kendi hızı devrediliyor |
| `sheet` | 0.8 / 0.30 | Sheet / drawer (K3'te kullanılacak) |

🚫 Yeni bir yerde elle `stiffness: 420` yazmak **YASAK**. Yeni his gerekiyorsa
`physics.ts`'e isimli reçete eklenir.

#### Yüzey ağırlığı — ölçek yüzeye göre değişir

| Ağırlık | Ölçek | Yüzey |
|---|---|---|
| `card` | 0.98 | Kart, bento bloğu, hero |
| `control` | 0.96 | Buton, pill, segment |
| `compact` | 0.94 | İkon düğmesi, avatar |

⚠ Büyük yüzey **az**, küçük yüzey **çok** küçülür. Büyük kartın %6 küçülmesi
grotesk, küçük ikonun %2 küçülmesi görünmezdir.

#### 🔴 Liste satırı ölçek ALMAZ

Tam genişlikteki satır küçülünce iki kenarda boşluk açılır ve satır
**"kopmuş"** görünür. iOS de listelerde ölçek kullanmaz.

> **Kural:** Kartta **ölçek**, satırda **zemin aydınlanması** (`elev1`).
> Bileşen: `RowPressable` (`components/ui/list.tsx`).

⚠ Işık `onPressIn`'de **anında** açılır (`apple-design` §1 *"respond on
pointer-down"*), sönme yayla olur — basma keskin, bırakma yumuşak.

#### Haptik — Utility kuralı (`apple-design` §13.3)

Haptik **her dokunuşta değil**, yalnız üç sınıfta:

| Sınıf | Ne zaman | Çağrı |
|---|---|---|
| ① Seçim değişti | Segment, sekme, toggle, klasör aç/kapa | `haptics.selection()` |
| ② Eşik / sonuç | İş bitti, sınıra dayandı | `haptics.success()` · `snap()` · `warning()` |
| ③ Hata | İşlem yapılamadı | `haptics.error()` |

🚫 **Sıradan gezinme (liste satırı, kart açılışı) haptik ALMAZ.** Her dokunuşa
titreşim, titreşimi anlamsızlaştırır ve telefonu ucuz hissettirir.

⚠ **Harmony** (§13.2): haptik `onPressIn`'de tetiklenir, `onPress`te değil —
`onPress` parmak kalkınca koşar, titreşim görselin gerisinde kalır.

⚠ **Zaten aktif olana basmak haptik almaz** — bir değişim olmadı (§13.1
Causality). Seçili sekmeye basınca titreşmek "bir şey oldu" yalanı söyler.

⚠ **Reduce-motion haptiği KAPATMAZ.** O ayar *vestibülerdir*; dokunsal
geri bildirim, kısılan görsel geri bildirimin **yerine geçen** kanaldır
(`apple-design` §14: *"reduced motion doesn't mean no feedback"*).

#### Denetim — §11.2 için ek liste

- [ ] Yeni dokunulabilir yüzey `usePressPhysics` / `RowPressable` /
      `IconPressable` kullanıyor mu, yoksa kendi stilini mi yazdı?
- [ ] Elle `stiffness:`/`damping:` sayısı yazılmış mı? → `physics.ts`'e taşı
- [ ] Liste satırına ölçek verilmiş mi? → **yasak**, zemin ışığı kullan
- [ ] Sıradan gezinmeye haptik konmuş mu? → **yasak**
- [ ] Haptik `onPress`te mi tetikleniyor? → `onPressIn` olmalı
- [ ] Reduce-motion'da geri bildirim tamamen kayboluyor mu? → opaklığa düşmeli

> ⚠ **`useRef` DEĞİL `useState`.** `Animated.Value` render sırasında
> `interpolate` ile okunur; `react-hooks/refs` bunu hata sayar. Doğrusu:
> `const [v] = useState(() => new Animated.Value(0))`.

### 11.3 ★ JEST · SAHNE · GEZİNME (2026-08-14 — K3+K4+K5, BAĞLAYICI)

> **Kaynak:** `components/ui/sheet.tsx` · `lib/sheet-policy.ts` ·
> `navigation/screen-options.ts` · `lib/hooks/use-story-deck.ts`

#### Jest kurulumu — sessiz kırık uyarısı

🔴 **`GestureHandlerRootView` kök view'da olmak ZORUNDA** (`App.tsx`).
Yoksa jestler **Android'de hiç çalışmaz** ama uygulama açılır, derleme
geçer, `expo-doctor` temiz der. §20.7'nin "doctor temiz dese bile ayrı
ölçülür" dersinin aynı sınıfı.

#### Kaydırarak geri

`native-stack`'te `gestureEnabled` **Android'de varsayılan KAPALI**. §2.4
*"kaydırma jesti desteklenir"* diyordu ama uygulanmamıştı — çıkışın tek
yolu ekranın en uzak köşesindeki geri okuydu (§6.2 Fitts ihlali).
Artık `screen-options.ts`'te global açık.

| İstisna | Neden |
| --- | --- |
| `RecapStory` | Yatay `FlatList` — geri jesti kart gezinmesiyle **yarışır** |
| `JourneyImmersive` | §9.2: tam ekran sahneden çıkış **✕** ile, geri değil |

⚠ İstisnalarda Android **donanım geri tuşu yine çalışır** (§2.4) —
kapatılan yalnız kaydırma jestidir.

#### Sheet — §2.3'ün kalıbı

Kapanma kararı `lib/sheet-policy.ts`'te (saf mantık, §14 test kuralı):

> **HIZ ya da mesafe — biri yeterli.** `apple-design` §6: *"use velocity
> sign, not position."* Kullanıcı paneli fırlattıysa parmağını nerede
> bıraktığı önemsizdir. Yalnız mesafeye bakan sheet, hızlı savurmadan sonra
> geri zıplayarak kullanıcıyla **tartışır**.

🚫 Yukarı savurma asla kapatmaz. 🚫 Karar mantığı `sheet.tsx`'te tekrar
yazılmaz — tek kaynak `sheet-policy.ts`.

#### Tam ekran sahne — basılı tutunca durakla

Instagram Stories alışkanlığı (§1 Jakob's Law). Kart 6,5 sn'de kayıyordu;
manifesto/plaket gibi uzun metinli kartlar **okunamadan** geçiyordu.

⚠ `onLongPress` (220ms) kullanılır, **Pan jesti değil** — kartlar yatay
`FlatList` içinde, Pan liste kaydırmasıyla kavga ederdi (`apple-design`
§10: aynı iş için iki tanıyıcı yarıştırılmaz).

⚠ Duraklama `go()` içinde sıfırlanır, `useEffect([index])` içinde **değil**
(`react-hooks/set-state-in-effect`). Kart değişimi bir **olaydır**.

#### Gezinme sürekliliği

| Yüzey | Geçiş | Neden |
| --- | --- | --- |
| Sekme | `fade` 200ms | Eskiden **hiç animasyon yoktu**, ekran anında takas oluyordu |
| Stack | `slide_from_right` 240ms | §11 bandı; platform varsayılanı daha ağırdı |
| Tam ekran sahne | `fade` | Sinematik giriş — sayfa değil, sahne |

🚫 Sekmede `shift` (yatay kaydırma) **kullanılmaz**: stack'in
`slide_from_right`'ıyla çakışır — aynı yön, iki farklı anlam ("derine in"
vs "yan sekmeye geç"). Çapraz sönüm ikisini ayırır.

---

## 12. Efekt & gölge

- Gölge platform-bağımlı (`elevation` / `shadow*`) — token katmanında soyutlanır.
- **Blur maliyetlidir:** yalnız sabit yüzeylerde, liste içinde **asla**.
  *(İstisna: faz kilidi mührü — statik, listede değil.)*
- Glow minimum.

---

## 13. Liste & performans

- Sınırsız büyüyebilen hiçbir liste `ScrollView` + `.map()` ile çizilmez →
  **`FlatList` + sanallaştırma + `React.memo`**.
- Kütüphane ızgarası kuralı (2026-08-07): klasörler **kapalı** · klasörler
  **en altta** · **son değiştirme** sıralı · **en kompakt** grid.
- Görseller lazy; kapak paketten gelirse istek atılmaz.

---

## 14. Güvenlik & üretim sertleştirmesi (BAĞLAYICI)

🔒 **Kırmızı çizgi:** `platform_connections`'tan `access_token` /
`refresh_token` / `music_user_token` **asla seçilmez.** RLS "kendi satırın"
der — `select('*')` yazılırsa sorgu **çalışır** ve token telefona iner, hata
vermez, sessizce sızar. Her sorgu kolonlarını açıkça sayar.

| Alan | Kural | Nerede |
| --- | --- | --- |
| **İzinler** | APK'da YALNIZ `INTERNET` + `VIBRATE` | `app.json` → `blockedPermissions` |
| **Yedekleme** | `allowBackup: false` | `app.json` |
| ⚠ **İzin ↔ kütüphane** | Yeni native kütüphane, **manifest'i okunarak** eklenir | K7 denetimi (aşağı) |
| **Ağ** | `usesCleartextTraffic: false` | `expo-build-properties` |
| **Mimari** | Yalnız `armeabi-v7a` + `arm64-v8a` | `buildArchs` |
| **Küçültme** | R8 + `shrinkResources` açık | `expo-build-properties` |
| **Hata sınırı** | `ErrorBoundary` en dışta | `src/App.tsx` |
| **Depolama** | SecureStore try/catch'li | `src/lib/supabase.ts` |
| **Açılış** | `getSession()` daima `.catch().finally()` | `src/lib/auth.tsx` |
| **İkonlar** | `scripts/generate-icons.js` paletten türetir | `assets/` |

**Deep link:** `rosso://` manifest'te kayıtlı, kodda **işleyici yok**.
İşleyici eklendiği gün üçü aynı turda: ① şema/host beyaz liste ② parametre
tip/uzunluk kontrolü ③ ham parametre asla doğrudan `navigate()`'e verilmez.

**Test kuralı:** saf mantık (biçimlendirme, renk, türetme) RN'e bağımlı
modüllerden **ayrı** tutulur — RN'in Flow sözdizimi Node test ortamında parse
edilemez.

**Doğrulama:** `npm run mobile:check` (type-check + test + `expo-doctor` 18/18).

### 14.1 🔴 İzin listesi ↔ kütüphane çakışması (K7 bulgusu, 2026-08-14)

> **Ölçülmüş kırık:** K1'de `expo-haptics` kuruldu ve K1-K5 boyunca haptik
> her yere bağlandı. Ama `app.json` → `blockedPermissions` içinde
> **`android.permission.VIBRATE`** duruyordu (sertleştirme turundan kalma).
>
> `expo-haptics/android/.../AndroidManifest.xml` bu izni **talep ediyor**;
> `blockedPermissions` onu **siliyordu**. Sonuç: APK'da **hiçbir haptik
> çalışmayacaktı** — beş katmanlık iş sessizce ölü olacaktı.

**Neden hiçbir otomatik kontrol yakalamaz:**

| Kontrol | Neden kaçırır |
| --- | --- |
| `type-check` | İzin bir JSON dizisi, tip değil |
| `test` | Haptik çağrıları saf mantık değil, yan etki |
| `expo-doctor` | İzin listesini kütüphane manifestleriyle karşılaştırmaz |
| `expo export` | JS bundle üretir; native manifest birleştirmesi build'de olur |
| Emülatör | Titreşim donanımı yok — "zaten hissedilmiyor" |

🔴 **Kural:** Yeni bir **native** kütüphane eklendiğinde, o kütüphanenin
`AndroidManifest.xml`'i **okunur** ve talep ettiği izinler
`blockedPermissions` ile karşılaştırılır. Çakışma varsa bilinçli bir karar
verilir: ya izin açılır, ya kütüphane kullanılmaz. **Sessizce çalışmayan bir
özellik bırakılmaz.**

⚠ Bu, `expo-haptics`'in `.catch(() => {})` ile hata yutmasıyla birleşince
**iki kat sinsi**: izin yokken çağrı reddediliyor, reddi yutuluyor, hiçbir
yerde iz kalmıyor.

---

## 15. UX yasaları — mobilde nasıl uygulanır

`referans/ux-laws-reference.md`'deki 25 yasanın bu katmandaki karşılıkları:

| Yasa | Mobildeki uygulaması |
| --- | --- |
| **Fitts** #10 | 44pt hedef · başparmak bölgesi · kenar hedefleri |
| **Jakob** #13 | Instagram/Spotify davranış transferi · §2 nav konumları |
| **Hick** #1 | 5 sekme sınırı · Social'da 3 sekme (5 değil) |
| **Miller** #11 | Listeler 3–6 arası kırpılır ("Tümü" ile açılır) |
| **Von Restorff** #6 | Tek accent CTA · Mood kartı (§4.1) |
| **Serial Position** #8 | Dashboard: en önemli üstte (StatBar) ve altta (CTA) |
| **Progressive Disclosure** #4 | Kütüphane klasörleri **kapalı** başlar |
| **Recognition > Recall** #12 | Offline'da eylem gizlenmez, pasifleşir |
| **Goal Gradient** #16 | Faz kilidi ilerlemesi (§7) |
| **Zeigarnik** #17 | Kilitli kart = bitmemiş görev, hatırlanır |
| **Peak-End** #20 | Recap story: kapak açar, plaket kapatır |
| **Consistency** #15 | "Web nasılsa app de öyle" (§0) |

⚠ **Trust kategorisi** (Social Proof, Scarcity, Loss Aversion) — Rosso'nun
*"manipülatif dönüşüm taktiklerini reddet"* ilkesi gereği **kullanılmaz**.
Sahte aciliyet, uydurma sayaç yok.

---

## 16. DO / DON'T

| ✅ DO | ❌ DON'T |
| --- | --- |
| Web karşılığını yan yana aç, section listesini kopyala | "Mobilde bu gerek yok" diye section atla |
| 5 sekme sınırına uy | 6. sekmeyi sığdır |
| Başparmak bölgesine birincil eylem | Üst köşeye ana CTA |
| 44×44pt dokunma hedefi | Küçük ikon butonlar |
| Chrome yüksekliğini içeriğe bildir | Overlay'i içeriğin üstüne serbest bırak |
| Kilitli içeriği **mühürlü göster** | Kilitli bölümü gizle (düzen kayar) |
| Native driver animasyon | Layout animasyonu |
| Offline'da eylemi pasifleştir | Offline'da eylemi gizle |
| Skeleton (içerik iskeleti) | Ortada dönen spinner |
| Her satırı tıklanabilir yap (şarkı/sanatçı/albüm) | Ölü liste satırı |
| Instagram/Spotify **davranışı** | Onların **görünüşü** |

---

## 17. Sızma yasağı

**Buraya GİRMEZ:** ops-teal · web'in Index yoğunluk modu · liste içinde
glassmorphism · algoritmik yorum cümlesi (Recap katmanı kuralı) · Rudder nav.

**Web'den MİRAS ALINIR:** palet token'ları · tipografi rolleri · 8pt ·
spring ailesi · accent disiplini · sayfa/section listesi ve sırası (§0).

---

## 18. Denetim

### Her ekranda
- [ ] Web karşılığındaki **tüm** section'lar var mı, **aynı sırada** mı? (§0)
- [ ] Dokunma hedefleri ≥44×44pt mi?
- [ ] Birincil eylemler başparmak bölgesinde mi?
- [ ] Gövde metni ≥16px mi? (mutlak taban 14px)
- [ ] Safe area hesaba katıldı mı?
- [ ] Beş durum tasarlandı mı? (yükleniyor/boş/hata/hazırlanıyor/çevrimdışı)
- [ ] Liste satırları **tıklanabilir** mi? (detay sayfasına gidiyor mu?)
- [ ] Yatay scroll var mı? → **yasak**
- [ ] Kilitli içerik gizlenmiş mi, mühürlenmiş mi? (§7)

### Tam ekran sahnelerde ek
- [ ] Chrome içeriği eziyor mu? (§9.1)
- [ ] Üstten/alttan kırpma var mı?
- [ ] Ellipsis oluşmuş mu?
- [ ] 360×640'ta taşma var mı?

### Performans
- [ ] Sınırsız liste `FlatList` mi?
- [ ] Animasyonlar native driver mı? 60fps mi?
- [ ] Liste içinde blur var mı?

### Dokunma fiziği (§11.2)
- [ ] Yeni dokunulabilir yüzey ortak bileşeni mi kullanıyor, kendi stilini mi yazdı?
- [ ] Elle `stiffness:`/`damping:` sayısı yazılmış mı? → `physics.ts`'e taşı
- [ ] Liste satırına ölçek verilmiş mi? → **yasak**, zemin ışığı
- [ ] Sıradan gezinmeye haptik konmuş mu? → **yasak**
- [ ] Haptik `onPressIn`'de mi? (`onPress` görselin gerisinde kalır)
- [ ] Reduce-motion'da geri bildirim tamamen kayboluyor mu? → opaklığa düşmeli

### Jest ve modal yüzey (§11.3)
- [ ] Jest kullanan ekran `GestureHandlerRootView` altında mı? (kök view yoksa
      Android'de **sessizce** çalışmaz)
- [ ] Jest, altındaki kaydırma/liste ile yarışıyor mu? → biri devre dışı bırakılır
- [ ] Kapanma/commit kararı **hıza** bakıyor mu, yalnız mesafeye mi? (§6)
- [ ] Modal yüzeyde `accessibilityViewIsModal` var mı? (yoksa ekran okuyucu
      arkadaki içeriğe gezinir)
- [ ] Sürükleme tutamağı ≥44pt mi?
- [ ] Reduce-motion **açılışta VE kapanışta** onurlandırılıyor mu?
      *(K6 bulgusu: yalnız açılışta yapılmıştı.)*
- [ ] Yeni **native** kütüphane eklendiyse `AndroidManifest.xml`'i okunup
      `blockedPermissions` ile karşılaştırıldı mı? (§14.1)

### Güvenlik
- [ ] Token kolonu seçen sorgu var mı? (§14 kırmızı çizgi)
- [ ] `select('*')` kullanılmış mı?

### Sinematik dil (§19)
- [ ] Ekranda **atmosfer katmanı** var mı, yoksa düz zemin mi?
- [ ] Kart zeminden **ayrışıyor** mu? (üstten ışık + gölge)
- [ ] Glow her yöne yayılıyor mu? → **yasak** (§19.2)
- [ ] Sabit `fontSize` + dar ekran → `adjustsFontSizeToFit` var mı? (§19.6)
- [ ] Scrim, koruduğu içeriğin **altında** mı? (§19.3)
- [ ] Detay sayfası **artwork-driven** atmosfer kullanıyor mu? (§19.4)

---

## 19. SİNEMATİK DİL (2026-08-09 — Efendim'in APK turu sonrası)

> **Neden bu bölüm var:** APK'nın gerçek cihaz turunda Efendim'in tespiti şuydu:
> *"Mobil app fonksiyonel olarak çalışıyor ama görsel kalite açısından web'in
> gerisinde… 'işlevsel bir mobil uygulama' olmaktan çıkıp 'premium, sinematik,
> modern bir müzik deneyimi' hissine yaklaşmalı."*
>
> §4 zaten *renk* kurallarını veriyordu; eksik olan **atmosfer**ti. Bu bölüm
> `dashboard-design.md` §3.2/§3.3/§9'un mobil karşılığıdır.
>
> ⚠ **Kırmızı çizgi:** Sinematik ≠ efekt bombardımanı. Her yere glow/gradient
> eklemek bunu **neon gaming UI**'a çevirir — Efendim'in açıkça reddettiği şey.
> Ölçü: *"düz dikdörtgen"* ile *"neon tabela"* arasındaki **premium orta nokta**.

### 19.1 Atmosfer katmanı — sayfa zemini düz siyah değildir

Web'de `DashboardShell` → `.dash-atmosphere` her sayfaya iki radyal ışık +
grain + vignette veriyor (`dashboard-design.md` §3.3). Mobilde bunun karşılığı
**tek bir yeniden kullanılabilir bileşen** olmalı — her ekranda elle gradyan
yazılmaz.

```
<CinematicBackground>       ← tek kaynak, tüm ana ekranlarda
  radial 1: üst-sağ, accent %14–16, geniş ve zayıf
  radial 2: sol-orta, mavi %8–9, daha da zayıf
  vignette: kenarlarda hafif koyulaşma
</CinematicBackground>
```

| Kural | Değer |
| --- | --- |
| Uygulama | `expo-linear-gradient` (radyal yoksa geniş açılı lineer yaklaşım) |
| Opaklık tavanı | **%16** — üstüne çıkılmaz, "işaretlenemeyecek kadar zayıf" |
| `pointerEvents` | `none` — dokunmayı yutmaz |
| İstisna | Recap story + Journey immersive — kendi tam ekran zeminleri var (§9) |

🚫 Her ekranda **elle farklı gradyan** yazmak yasak. Tek bileşen, tek dil.

### 19.2 Işık tek yönlüdür — glow değil, aydınlatma

`dashboard-design.md` §3.2 ile **birebir aynı** kural, RN karşılığı:

```
Kart zemini : üstten aşağı linear-gradient (beyaz %4 → surface)
Üst kenar   : 1px rgba(255,255,255,.05) — ışığın değdiği yer
Gölge       : aşağı ve dışa, elevation/shadow token'ı
```

🚫 **Her yöne yayılan accent glow YASAK.** Bu, ucuz görünmenin bir numaralı
sebebi. Glow yalnız: aktif sekme göstergesi · nokta rozeti · Mood kartı (§4.1).

⚠ **Kartın zeminden ayrışması** Efendim'in en sık tekrarladığı şikâyet
(Listeler, Ayarlar, Ana Sayfa istatistik kartları). Ayrışma **renk
koyulaştırarak** değil, **ışık + gölge + kenarlık** üçlüsüyle sağlanır.

### 19.3 Scrim sırası — koruduğunun ALTINDA durur

> 🔴 Ölçülmüş hata (2026-08-09): `journey-hero.tsx`'te `scrim`
> `absoluteFillObject` ile **içerikten sonra** geliyordu. RN'de sonraki kardeş
> üstte boyanır → perde, korumak istediği sahneyi bastırdı.

**Doğru katman sırası (her sinematik yüzeyde):**

```
1. artwork / arka plan görseli
2. scrim (karartma)              ← BURADA
3. atmosfer ışığı
4. içerik (başlık, kart, CTA)    ← EN ÜSTTE
```

Denetim sorusu: *"Scrim'i sildiğimde içerik daha mı iyi görünüyor?"*
Cevap evetse **sıra yanlıştır**.

### 19.4 Artwork-driven atmosfer — detay sayfaları

Playlist · Şarkı · Sanatçı · Albüm detaylarında zemin **içeriğin kapağından**
türer. Kapakta mor baskınsa mor, turuncuysa turuncu ambient.

```
artwork → blur'lu büyük kopya (arka plan)
        → üstüne koyu scrim
        → accent glow (kapaktan türetilmiş)
        → foreground içerik
```

⚠ Düz `backgroundColor` değiştirmek **bu değildir**. Kapak görselinin kendisi
bulanık zemin olur (web'deki yaklaşım).

🚫 Dört detay sayfası için **dört ayrı** arka plan mantığı yazılmaz — ortak
bileşen (`ArtworkAtmosphere`) türetir.

### 19.5 Ortak bileşen sözleşmesi

Aynı problem her ekranda ayrı ayrı çözülmez. Bunlar **tek** implementasyondur:

| Bileşen | Nerede kullanılır |
| --- | --- |
| `CinematicBackground` | Tüm ana ekranlar (§19.1) |
| `ArtworkAtmosphere` | Playlist · Şarkı · Sanatçı · Albüm detayı (§19.4) |
| `SegmentedControl` | Dönem · Şarkı/Sanatçı · Sıralama · Social sekmeleri · History süzgeçleri |
| `ActionButton` | Tanış/Geç/Kabul/Reddet + tüm birincil/ikincil eylemler |
| `Avatar` | Social · sohbet · profil · üst şerit (tek kaynak) |
| `TimeDistribution` | Ana Sayfa "Dinleme Dağılımı" **ve** Taste "Günün hangi saatinde" |
| `VibeCard` | Taste kimlik kartı **ve** Journey hero (aynı veri, aynı görsel) |
| `CinematicCard` | Zeminden ayrışan kart temeli (§19.2) |
| `usePressPhysics` | **Her** dokunulabilir yüzeyin basma fiziği (§11.2) |
| `RowPressable` | Liste/satır dokunma yüzeyi — ölçek değil zemin ışığı (§11.2) |
| `IconPressable` | İkon düğmeleri: üst şerit, kapat (✕), kart içi eylem (§11.2) |
| `Sheet` | Bağlam koruyan ikincil eylem · filtre · panel (§2.3 · §11.3) |

> ⚠ **Ölçülmüş gerekçe:** `TimeDistribution` ve `VibeCard` şu an iki ayrı yerde
> iki ayrı implementasyona sahip. İki kopya zamanla **birbirinden kopar** —
> Efendim'in *"aynı şeyin iki ayrı implementasyonunu oluşturma"* kuralı.

### 19.6 Metin ölçekleme — RN'de `clamp()` yoktur

> 🔴 Ölçülmüş hata (2026-08-09): Recap kartlarında `fontSize ≥ 30` olan
> **11 stil** var, `adjustsFontSizeToFit` kullanımı **0**. Sonuç: Efendim'in
> ekranında `4.780` sayısının üst yarısı kesildi, `ŞARKI` ikiye bölündü.

Web'de `clamp()` bu işi kendiliğinden yapar. **RN'de `Text` küçülmez.**

| Metin boyutu | Zorunlu koruma |
| --- | --- |
| ≥ 28px (display/sayı) | `adjustsFontSizeToFit` + `minimumFontScale={0.6}` |
| Tek satır kalması gereken başlık | + `numberOfLines={1}` |
| Gövde metni | Sabit boyut yeterli (§5 ölçeği) |

⚠ **`numberOfLines` tek başına çözüm değildir** — kırpmayı ellipsis'e çevirir,
o da §5'te **yasak**. Önce küçült, sonra satır sınırla.

⚠ Türkçe karakter kontrolü: `Ş İ Ğ Ü Ö Ç` ölçekleme sonrası **kaybolmamalı**.
`ŞEHRİME` → `SEHRIME` olduysa font fallback devreye girmiştir.

### 19.7 "Hazırlanıyor" dürüstlüğü

> 🔴 Ölçülmüş hata (2026-08-09): 6 ekran (`CreatePlaylist` · `LikedSongs` ·
> `Mood` · `MoodDetail` · `PublicProfile` · `AlbumDetail`) 20–27 satırlık
> **boş iskelet** ve `PreparingState` gösteriyor: *"Dinleme verin işlendikçe
> burada belirecek, bu birkaç saat sürebilir."*
>
> Kullanıcının **113 listesi** var. Mesaj yalan söylüyor.

`PreparingState` **yalnız** gerçekten veri beklenirken kullanılır (cron paketi
henüz üretmedi). **Ekran yazılmadığı için** gösterilmez.

| Durum | Doğru yüzey |
| --- | --- |
| Paket henüz üretilmedi | `PreparingState` ✅ |
| Kullanıcının hiç verisi yok | `EmptyState` |
| Ekran yazılmadı | 🚫 Kullanıcıya **gösterilmez** — rota da açılmaz |

⚠ Yazılmamış bir ekrana rota açmak, kullanıcıya **var olmayan bir vaat** verir.
Ya ekranı yaz, ya girişi kaldır.

### 19.8 Segmented control — "düz dikdörtgen" yasağı

Efendim'in tarifi: *"düz bir dikdörtgen çizilmiş ve üçe bölünmüş gibi duruyor."*

| ✅ Olması gereken | ❌ Şu anki |
| --- | --- |
| Zeminden ayrışan kap (hafif glass + kenarlık) | Düz dikdörtgen |
| Seçili öğede **yumuşak** vurgu + ince ışık | Sert dolu blok |
| Geçişte `transform`/`opacity` animasyonu | Ani sıçrama |
| Etiketler `adjustsFontSizeToFit` (§19.6) | Taşan/kesilen etiket |
| ≥44pt dokunma yüksekliği | — |

🚫 Seçili sekme **neon tabela gibi parlamaz**. Ayrışma nettir ama sakindir.

---

## 20. KİMLİK KATMANI (2026-08-10 — V5)

> **Neden bu bölüm var:** §19 sinematik dili *tarif etti*, ama uygulamada
> dilin **taşıyıcısı** eksik kaldı. Efendim'in ikinci APK turunda görsel
> kalite hâlâ web'in gerisindeydi. Kök nedeni aradım ve **ölçtüm**: sorun
> renk ya da düzen değil, **tipografi ve doku**ydu.

### 20.1 Tipografi — kimlik BAŞLIKTA taşınır

Web `src/app/layout.tsx`'te 4 display ailesi kullanıyor. Mobil tamamen
sistem fontuyla çiziliyordu; `expo-font` bağımlılıkta **vardı**, kullanım
**sıfırdı**. Aynı ürünün iki yüzü farklı sesle konuşuyordu.

| Rol | Font | Nerede |
| --- | --- | --- |
| `display` | Archivo Black | Kimlik anları · Recap kapak · büyük vurgu |
| `title` / `num` | Bebas Neue | Bölüm başlığı + **tüm sayısal metrikler** |
| `heading` / `eyebrow` | Barlow Semi Condensed | Kart başlığı · üst etiket |
| `body` / `label` | **Sistem** | Gövde — okunurluk önce |

🚫 **Gövde metnine kimlik fontu girmez.** Condensed bir font 16px'te dar
ekranda yorucudur. Kimlik başlıkta taşınır, paragrafta değil — web de aynı
ayrımı yapar.

⚠ **Archivo Black'e `fontWeight` verilmez.** Tek kesim (≈900); RN sahte
kalınlaştırma uygular ve harfler bulanıklaşır. Web'de de aynı guard var
(`font-synthesis-weight`).

⚠ **`fontVariant: ['tabular-nums']` kullanılmaz.** Bebas Neue zaten sabit
genişlikte rakam çizer; RN'de özel fontla `fontVariant` bazı Android
sürümlerinde fontu **tamamen düşürür**.

⚠ **Font yüklenene kadar hiçbir şey çizilmez** (`App.tsx`). Sebep FOUT:
metin önce sistem fontuyla basılıp sonra sıçrarsa açılış "bozuk" görünür.
Ama font **hatasında beklenmez** — kimlik kaybı, kapalı uygulamadan iyidir.

### 20.2 Doku — grain zorunludur

Web'in atmosferi dört katman: iki radyal ışık + **grain** + vignette
(`src/styles/dashboard-atmosphere.css`). Mobilde grain yoktu.

Grain, düz gradyanın **"ucuz"** görünmesini kıran şeydir. Opaklık **%3,5** —
"işaretlenemeyecek kadar zayıf" eşiği; üstüne çıkınca ekran kirli görünür.

⚠ **`expo-image` grain çizemez.** `ImageContentFit` tipi
`'cover' | 'contain' | 'fill' | 'none' | 'scale-down'` — **`repeat` yok**
(ölçüldü). Tile için React Native'in kendi `Image`'ı + `resizeMode="repeat"`
kullanılır. Projedeki "her görsel expo-image" kuralının bilinçli tek istisnası.

### 20.3 Nefes — ekran ölü olmamalı

Web'de iki ışık 28s/34s turlarla **çok yavaş** kayar. Mobilde sabitti.

⚠ Bu, §11 ve premium-design-philosophy §7'nin (*"otomatik hareket yasak"*)
bilinçli ve **dar** istisnasıdır: 28 saniyelik turda %4'lük ölçek değişimi
**algı eşiğinin altındadır** — kullanıcı hareketi göremez, yalnız yüzeyin
canlı olduğunu hisseder. Reduce-motion açıksa tamamen durur.

🚫 Bu istisna başka hiçbir yere genişletilmez. Kart, liste, buton —
hiçbiri kendiliğinden hareket etmez.

### 20.4 Gölge — negatif yayılmanın RN karşılığı

Web: `0 12px 28px -18px rgba(0,0,0,.9)`. Negatif yayılma gölgeyi kartın
**altında toplar**: geniş, yumuşak, kenarlara taşmayan bir düşüş.

RN'de `spread` yok. Karşılığı **büyük radius + yüksek offset + düşük
opacity** üçlüsüdür (`shadow.card`: radius 22, offset 12, opacity .55).

⚠ Kenarlık `StyleSheet.hairlineWidth` olmalı, sabit `1` değil. Yüksek
yoğunluklu ekranda sabit 1px kalın, çizilmiş bir çerçeve üretir; kart
"kutuya konmuş" görünür. Kenarlık bir **sınır** değil, ışığın değdiği
yerin ipucudur.

### 20.5 Geri bildirim — basılan yüzey KÜÇÜLÜR

`PressableCard` eskiden yalnız `opacity: 0.72` uyguluyordu: kart basılınca
**soluyordu**. Bu "pasifleşti" mesajı verir — oysa kullanıcı ona basarak
onu öne getiriyor.

Doğru geri bildirim **%2 küçülüp geri gelmektir** (spring, native driver).
Parmağın altında biraz çöken yüzey fiziksel bir düğme gibi okunur.
Reduce-motion açıkken eski `opacity` davranışına düşer — hareket istemeyen
kullanıcı geri bildirimsiz kalmamalı.

> ⚠ **2026-08-14 güncellemesi (§11.2):** Bu bölüm doğru şeyi tarif ediyordu
> ama YALNIZ `PressableCard`'a uygulanmıştı — buton, segment ve tab bar hâlâ
> statik stil takası yapıyordu ve kartın yay değerleri elle yazılmıştı.
> Artık üçü de tek kaynaktan (`usePressPhysics`) besleniyor; ölçek yüzey
> ağırlığına göre değişiyor (kart %2, kontrol %4, ikon %6) ve liste satırları
> ölçek yerine **zemin aydınlanması** kullanıyor. Reçeteler §11.2'de.

### 20.6 Cam yüzeyler — tab bar

§12 *"blur YALNIZ sabit yüzeylerde meşru"* diyordu; tab bar tam olarak
öyle bir yüzey ama düz opak çiziliyordu. Sonuç: içerik çubuğun altında
**kesiliyordu**, akmıyordu.

Reçete: `BlurView` + yarı opak taban + üst kenar ışığı.

⚠ **Android düşüşü zorunlu.** `expo-blur` Android'de daha zayıf ve eski
cihazlarda siyah kutuya düşebilir. Blur'un üstüne her zaman yarı opak bir
taban konur (iOS %62, Android %86): blur çalışmazsa bile çubuk okunur
kalır, asla saydam/boş görünmez.

### 20.7 Denetim — §20 için ek liste

- [ ] Başlıklar kimlik fontunda mı, gövde sistem fontunda mı?
- [ ] `display` varyantına `fontWeight` verilmiş mi? → **yasak**
- [ ] Atmosferde grain var mı?
- [ ] Kenarlıklar `hairlineWidth` mi?
- [ ] Basılan kart küçülüyor mu, yoksa yalnız soluyor mu?
- [ ] Reduce-motion açıkken nefes duruyor mu?
- [ ] 🔴 **`npx expo export` üretim bundle'ı derleniyor mu?**
      `expo-doctor` 18/18 "temiz" dese bile bu ayrı ölçülür —
      2026-08-10'da doctor temiz derken bundle `private properties are not
      supported` ile kırıktı ve APK hiç çıkmayacaktı.
