# PROJECT ROSSO — RECAP & MUSICAL JOURNEY MODÜLÜ (rosso-recap-module.md)

> **Amaç:** Rosso'nun iki anlatı modülünün — **Recap** (dönemsel dinleme özeti) ve
> **Musical Journey** (müzik zevkinin zaman içindeki evrimi) — backend mimarisi ve
> frontend tasarımı için verilmiş/verilecek kararların tek kaynağı.
>
> **Bu dosya nedir / ne değildir:**
> - Bu dosya *kararları ve gerekçeleri* tutar.
> - UI token/motion/bileşen kuralları için **tek otorite** `docs/design.md`'dir.
> - Zevk modeli / skor formülü / enrichment için **tek otorite** `docs/vision/rosso-social-media.md`'dir.
> - Stack / API yüzeyi / veri modeli için **tek otorite** `docs/vision/rosso-technical.md`'dir.
> - Bu dosya o otoritelere **atıf yapar, onları yeniden tanımlamaz.** Çelişki olursa
>   ilgili otorite kazanır; bu dosya güncellenir.
>
> **Durum:** TASLAK — temel mimari ve kararlar oturmuş, `⚙ TERCİH` etiketli noktalar
> kurucunun onayını bekliyor. Karar verildikçe ilgili not kaldırılır.
>
> **Son güncelleme:** 2026-06-25 (haftalık→aylık birincil, export 3-kart varsayılan,
> adaptif ≥30 sinyali, müzikal dönem isimleri, milestone/hayat notları, donma riski notu)

---

## 0. Kapsam & İki Modülün İlişkisi

İki modül ayrı ürünler değil; aynı veri katmanından beslenen iki **anlatı yüzeyi**:

| Modül | Soru | Zaman ekseni | Ana duygu |
|-------|------|--------------|-----------|
| **Recap** | "Bu dönemde *ne* dinledim?" | Sabit pencere (hafta/ay/yıl) | Kutlama, özet, "vay be" |
| **Musical Journey** | "Zaman içinde *nasıl değiştim*?" | Sürekli akış (tüm geçmiş) | İçgörü, kimlik, "demek buymuşum" |

Recap **fotoğraf**, Journey **film**. Recap bir dönemi dondurur ve paylaşılabilir
kılar; Journey dönemleri birbirine bağlayıp bir hikâye anlatır. İkisi `play_events`
+ `tracks` + `enrichment_cache` üzerinde çalışır, ayrı materialized tablolarda saklanır.

> **Tasarım ilkesi bağlantısı (`rosso-identity.md` §2):** Her iki modül de "Kullanıcı
> kahramandır" (#7) ve "Lehine çerçeveleme" (#8) ilkelerine tabidir. Hiçbir metrik
> kullanıcıyı küçümsemez; her sayı bir kutlamaya çevrilir.

---

# BÖLÜM A — RECAP MODÜLÜ

## A1. Erişim & Zaman Modeli (⚙ KARAR VERİLDİ — omurga)

Bu, modülün en belirleyici kararı. Spotify Wrapped'in "yılda bir gelir, kaçırırsan
gider" modelini **reddediyoruz**. Rosso'da iki rejim bir arada yaşar:

### A1.1 İki rejim

```
GEÇMİŞ YILLAR (dondurulmuş arşiv)
  Kullanıcı export yüklediğinde, en eski veri yılından bir önceki tam yıla kadar
  her yıl için BİR yıllık recap üretilir — kalıcı, değişmez, her zaman erişilebilir.

  Örnek: 10 Haziran 2026'da yükleyen, en eski verisi 2017 olan kullanıcı:
    2017 · 2018 · 2019 · 2020 · 2021 · 2022 · 2023 · 2024 · 2025
    → 9 adet dondurulmuş yıllık recap. Hepsi arşivde, istediğinde açılır.

İÇİNDE BULUNULAN YIL (canlı feed)
  2026 boyunca: haftalık ve aylık recap'ler "event" olarak gelir.
  Her biri 2026 düğümünün altında toplanır (haftalar → aylar → yıl).
  Bunlar "taze", bildirimli, hafif kutlama anı taşır.

YIL DÖNÜMÜ (rollover)
  2027 geldiğinde: 2026 artık dondurulur. 2026'nın haftalık/aylık event'leri
  arşive iner (silinmez, ama öne çıkmaz); 2026 için yalnızca YILLIK recap
  birincil görünür hale gelir. Yeni canlı feed 2027 olur.
```

### A1.2 Neden bu model? (gerekçe — `Opus 4.8 eleştirisi` §8 boşluğunu kapatır)

- **Wrapped'in çözemediği:** Geçmişe erişim yok, FOMO yaratır, tek seferlik.
  Rosso geçmişi **iade eder** — kullanıcı 2017'sine her zaman dönebilir.
- **Canlı feed'in değeri:** Haftalık/aylık recap, ürünü "yılda bir açılan" değil
  "düzenli dönülen" hale getirir → retention. Ama event mantığı sayesinde "her gün
  bak" baskısı da yaratmaz (Bölüm 7'deki "kıyas yok" ruhuna uygun).
- **Rollover'ın anlamı:** Geçmiş yıllar sadeleşir (9 yıl × 52 hafta = kaos olmaz);
  her geçmiş yıl tek temiz bir hikâyeye iner.

### A1.3 Veri modeli sonucu

```
recaps tablosu (materialized)
  id, user_id
  period_type   : 'week' | 'month' | 'year'
  period_start  : date
  period_end    : date
  status        : 'frozen' | 'live'        -- geçmiş yıl = frozen, içinde bulunulan = live
  payload       : jsonb                     -- hesaplanmış kart verileri (aşağıda A4)
  generated_at  : timestamptz
  schema_version: int                       -- payload şeması versiyonu (migration için)
  UNIQUE(user_id, period_type, period_start)
```

- `frozen` recap'ler **yeniden hesaplanmaz** (kullanıcı yeni export yüklese bile
  geçmiş yıl payload'ı sabit kalır → tutarlılık, "geçen sefer farklıydı" şikâyetini önler).
  - ⚙ TERCİH: Kullanıcı **daha eski** bir export yüklerse (örn. önceden 2017'ye
    iniyordu, şimdi 2015 verisi geldi) → eksik geçmiş yıllar **eklenir**, mevcut
    frozen'lara **dokunulmaz**. Bu varsayılan; istersen "tümünü yeniden üret" de seçilebilir.
- `live` recap'ler her sync/yeni veri sonrası **incremental** güncellenir.

---

## A2. Recap Türleri & Tetiklenme

| Tür | Pencere | Ne zaman üretilir | Durum |
|-----|---------|-------------------|-------|
| **Haftalık** | Pzt–Paz (⚙ TERCİH: hafta başı günü) | Hafta kapanınca cron (Pzt 06:00 yerel) | `live` (sadece içinde bulunulan yıl) |
| **Aylık** | Takvim ayı | Ay kapanınca cron | `live` — **birincil canlı dönem** |
| **Yıllık** | Takvim yılı | Geçmiş: export anında batch · İçinde bulunulan: yıl dönümünde | `frozen` / yıl içi `live` önizleme |

> **Haftalık recap'in rolü (⚙ KARAR — 2026-06-25):** Haftalık recap **üretilir ama
> feed'de öne çıkarılmaz**; kullanıcı isterse arşivden erişir. **Birincil canlı dönem
> aylıktır** — feed'in "taze" nabzını aylık recap tutar. Gerekçe: haftalık tempo "her
> hafta bak" baskısı yaratıp A1.2'deki "kıyas yok / baskı yok" ruhunu zedeliyordu;
> aylık ritim hem yeterli içerik birikimi hem nazik tempo sağlar.

**Cron altyapısı:** `pg_cron` (zaten `rosso-technical.md` §1'de mevcut) + pgmq job →
Python worker hesaplama. Hesaplama worker'da, çünkü ağır roll-up + enrichment lookup gerekir.

> **Eşik kuralı (`rosso-social-media.md` §1.10 ile hizalı):** Haftalık recap için
> o hafta **≥ birkaç gerçek dinleme** (örn. ≥10 `music` event) yoksa recap **üretilmez**
> ama feed'de "bu hafta sessizdi 🤫 — geçen haftana bak" gibi nazik bir kart durur
> (asla boş ekran — A6).

---

## A3. Recap'in İçi — Kart Sistemi (frontend omurgası)

Recap, **kaydırılabilir kart destesi** olarak ilerler (story format). Her kart tek bir
içgörü taşır. Sıralama bir **anlatı yayı** izler: ısınma → zirve → kişisel → kapanış/paylaşım.

### A3.1 Kanonik kart sırası (yıllık örnek)

```
1.  KAPAK        → "2024'ün" · dönem · toplam dakika (Archivo display, büyük)
2.  HACİM        → toplam dinleme dakikası + "X güne denk" karşılaştırması
3.  TOP SANATÇI  → #1 sanatçı, dinleme sayısı, cover, "dinlemelerinin %Y'si"
4.  TOP 5 ŞARKI  → sıralı liste (Index yoğunluk modu, tabular-nums)
5.  TÜR KİMLİĞİ  → dominant genre + Living Avatar paleti (genre→palette §6.3c)
6.  ZAMAN DESENİ → saatlik/günlük ısı haritası ("sen bir gece kuşusun")
7.  OBSESYON     → o dönemin en takıntılı şarkısı (en yüksek tek-şarkı yoğunluğu)
8.  KEŞİF        → o dönem ilk kez dinlediğin + tuttuğun sanatçı/şarkı
9.  IDENTITY     → identity kelimesi ("Eklektik Gezgin" — §1.8) + paylaşım kartı
10. KAPANIŞ      → özet + "paylaş" CTA + "başka dönem keşfet"
```

> **Not:** Haftalık/aylık recap daha kısa deste (5–7 kart); yıllık tam deste (10+).
> Kart havuzu modülerdir; veri yoksa o kart **atlanır** (boş kart gösterilmez — A6).

### A3.2 Her kartın iskeleti

Her kart 3 katmandan oluşur (tasarımın "düz soğuk veri değil, anlamlı" hedefi için):

```
[ HAM VERİ ]      → sayı/isim (Geist Mono tabular nerede sayı varsa)
[ ÇERÇEVE ]       → o sayıyı insana çeviren cümle ("X dakika = 12 tam gün")
[ DUYGU/GÖRSEL ]  → palet, animasyon, cover art, mikro-etkileşim
```

Örnek — HACİM kartı:
- Ham: `87.412 dakika`
- Çerçeve: "Bu, 60 tam günden fazla. Yılın altıda birini müzikle geçirdin."
- Görsel: sayı sayaç animasyonu (count-up), arka planda yoğunluğa göre nabız atan glow.

### A3.3 "Lehine çerçeveleme" zorunluluğu (`identity.md` #8)

Her çerçeve cümlesi kullanıcıyı **kutlar**, etiketlemez:

| Ham metrik | ❌ Yanlış çerçeve | ✅ Doğru çerçeve |
|-----------|-------------------|------------------|
| Düşük exploration rate | "Keşif oranın düşük" | "Sevdiğine sadıksın — tutarlı bir zevkin var" |
| Yüksek tek-şarkı tekrarı | "Bunu 400 kez dinledin (saplantı)" | "Bu şarkı senin marşın oldu — 400 kez" |
| Yüksek mainstream-ness | "Mainstream dinliyorsun" | "Zamanın nabzını tutuyorsun" |
| Düşük mainstream-ness | — | "Yeraltının sesini buluyorsun" |

> Bu tabloyu çerçeve-cümle üreten servisin (A4.3) **kural sözlüğü** olarak kullan.

---

## A4. Recap Backend Mimarisi

### A4.1 Hesaplama hattı (pipeline)

```
Tetikleyici (cron / export tamamlandı / yeni sync)
        ↓
pgmq job: { user_id, period_type, period_start, period_end }
        ↓
Python Worker (Railway)
  1. play_events çek (pencere + content_type='music' + skipped dahil ama işaretli)
  2. Roll-up: şarkı → sanatçı → tür (rosso-social-media.md §1.2–1.4 ağırlıklandırması)
  3. Enrichment lookup (enrichment_cache; eksikse Deezer→MB→Last.fm zinciri §1.5)
  4. Metrikleri hesapla (A4.2)
  5. Çerçeve cümlelerini üret (A4.3)
  6. payload jsonb → recaps tablosuna upsert (schema_version damgalı)
        ↓
Supabase Realtime → frontend "recap hazır" event'i
```

> **Decay kuralı:** Recap **dönem-içi** ölçümdür → genelde decay UYGULANMAZ
> (2024 recap'i 2024 içindeki ham ağırlıkları gösterir). Decay yalnızca Musical
> Journey'de "şu anki zevk" ölçülürken devreye girer (B bölümü). Bu ayrım kritik.

### A4.2 Recap metrik kataloğu

| Metrik | Kaynak | Not |
|--------|--------|-----|
| Toplam dakika | `Σ ms_played / 60000` | Ham, decay yok |
| Top sanatçı/şarkı/albüm | dönem-içi ağırlıklı sıralama | Histerezis YOK (dönem sabit) |
| Tür dağılımı | enrichment → tür vektörü | Pie/treemap için |
| Saatlik/günlük desen | `ts` → yerel saat dökümü | Isı haritası |
| Obsesyon | en yüksek tek-şarkı dönem-içi yoğunluğu | "marşın" kartı |
| Keşif | dönemde ilk-görülen + ≥N tekrar tutan | "yeni favori" |
| Skip içgörüsü | `skipped=true` oranı | ⚙ TERCİH: gösterilsin mi? (hassas olabilir) |
| Streak | ardışık dinleme günleri | varsa kutla, yoksa atla |

> **Platform farkındalığı (`platform-veri-haritasi.md`):** Yalnız YT Music bağlayan
> kullanıcının dinleme geçmişi YOK → recap üretilmez, "playlist manager" moduna düşer.
> Yalnız Spotify export → tam recap ama genre/cover sınırlı (placeholder + enrichment).
> Recap üretmeden önce worker, kullanıcının veri profilini kontrol eder ve **hangi
> kartların mümkün olduğunu** belirler (A6 ile bağlantılı).

### A4.3 Çerçeve cümle üretimi

- **Deterministik şablonlar** birincil (kontrol + tutarlılık + maliyet sıfır):
  `"{dakika} dakika = {gün} tam gün"` gibi parametrik şablonlar + A3.3 kural sözlüğü.
- **Opsiyonel LLM cilası** (identity kelimeleri §1.8'deki gibi): yalnızca son akıcılık
  için, sınıflandırma değil. ⚙ TERCİH: ilk sürümde tamamen deterministik mi gidelim?

---

## A5. Recap Frontend Tasarımı

> **Otorite:** Tüm token/motion/bileşen kuralları `docs/design.md`. Aşağıdakiler o
> kurallların recap'e **uygulanışıdır**, yeni kural değil.

### A5.1 Yüzey & navigasyon

- **Giriş noktası:** `/recap` rotası (zaten `rosso-technical.md` §2'de mevcut).
- **Arşiv görünümü:** Yıllar dikey zaman çizelgesi olarak; içinde bulunulan yıl en üstte
  "canlı" rozetiyle, altında hafta/ay event'leri; geçmiş yıllar dondurulmuş kart yığını.
- **Recap görünümü:** Bir döneme tıklayınca → tam ekran **story-deck** açılır.

### A5.2 Kart destesi etkileşimi

- **Kaydırma:** Yatay swipe (mobil) / ok tuşu + tıklama (desktop). Dikey scroll fallback
  (erişilebilirlik — klavye + reduced-motion kullanıcıları için tek sayfa akış da çalışır).
- **İlerleme:** Üstte story-bar (Instagram tarzı segment), her kartta ilerler.
- **Animasyon:** Kart geçişleri kanonik spring `{ stiffness: 380, damping: 34 }` (§8.1).
  Sayı sayaçları count-up; giriş `StaggerReveal` (§8.3). `prefers-reduced-motion` → statik.
- **Yoğunluk modu (§4.3):** Kapak/hacim/identity kartları **Canvas** (nefes alan);
  top-5 liste kartı **Index** (yoğun, ritmik, tabular-nums).

### A5.3 Görsel kimlik

- Her recap'in **dominant genre paletinden** (§6.3c, 15 palet) renk alır → her dönem
  farklı "renkte" hisseder. 2019'un bambaşka, 2024'ün bambaşka görünür.
- Living Avatar sphere recap kapağında ve identity kartında yaşar.
- Cover art (varsa platform API), yoksa nötr shimmer placeholder + tür-paleti dolgu.
- Saf siyah yasak, 60-30-10, glassmorphism kartlar — hepsi `design.md` standardı.

### A5.4 Paylaşım çıktısı (⚙ KARAR: Story serisi)

- Her recap kartının **paylaşılabilir bir export sürümü** var → 1080×1920 (story oranı).
- Kullanıcı tüm desteyi veya seçtiği kartları **çoklu kart story serisi** olarak export eder.
- **Varsayılan seçim (⚙ KARAR — 2026-06-25):** Export ekranı açıldığında **3 kart
  varsayılan seçili** gelir:
  1. **Identity kartı** (kim olduğun — §1.8 identity kelimesi)
  2. **Top Artist veya Top Şarkı kartı** (kullanıcının seçimine göre — biri varsayılan işaretli)
  3. **Journey hero kartı** (ilk → son yolculuk — B4.3)
  
  Kullanıcı kartları tek tek seçebilir veya "tümünü seç" ile tam seriyi export edebilir.
  Tam seri içerik olarak **her zaman mevcuttur**; varsayılanın 3'e indirilmesi yalnızca
  ilk açılışta seçim yükünü azaltır (paralizi önler, en güçlü 3 kartı öne çıkarır).
- Export render: client-side canvas/SVG → PNG (veya worker-side render — ⚙ TERCİH:
  kalite/tutarlılık için server-side mi, hız için client-side mi?).
- Rosso watermark + (opsiyonel) profil linki → organik büyüme motoru (narrative §7).
- **Gizlilik:** Export'ta hassas hiçbir şey yok (ip yok, cinsiyet tercihi yok — §4.2).
  Kullanıcı neyi paylaşacağını seçer; varsayılan minimal.

---

## A6. Boş/Yetersiz Veri Durumu (⚙ KARAR: asla boş bırakma)

`identity.md` #3 (Affedici UI) + senin kararın gereği, her durumda anlamlı bir şey gösterilir:

| Durum | Gösterilen |
|-------|-----------|
| Hiç veri yok | Onboarding: "ZIP yükle → ilk recap'in doğsun" + örnek/blur önizleme |
| Az veri (eşik altı) | Kısmi recap + "verin büyüdükçe bu zenginleşecek" ilerleme çubuğu |
| Sessiz hafta | "Bu hafta sakin geçti — geçen haftana göz at" nazik kart |
| Genre çözülemedi | O kart atlanır VEYA "türlerini hâlâ keşfediyoruz" durumu |
| Yalnız YT Music | "Playlist'lerin hazır, ama dinleme geçmişin için Spotify export gerekli" |

---

# BÖLÜM B — MUSICAL JOURNEY MODÜLÜ

## B1. Konsept (⚙ KARAR: üçü harmanlı, eşit ağırlık)

Musical Journey, kullanıcıyı **ilk dinlediği müzikten son dinlediğine** götüren, zevkinin
nasıl evrildiğini gösteren sürekli bir anlatı. Üç eşit omurga:

```
1. KRONOLOJİK AKIŞ   → ilk şarkı → ... → son şarkı, zaman çizgisinde
2. ZEVK EVRİMİ       → tür/ses profilinin zaman içinde kayması (drift)
3. DÖNEM OBSESYONLARI → her dönemin "takıntıları" (şarkı/sanatçı/albüm/tür/liste)
```

Recap "bir dönemi" anlatır; Journey "dönemler arası değişimi" anlatır. Bu modülün
asıl değeri: **kullanıcı kendi müzikal otobiyografisini görür.** Spotify'ın asla
yapmadığı şey budur (B6).

## B2. Uygunluk & Filtreler (kritik kurallar)

### B2.1 ≥30 dinleme kuralı (senin koşulun)

Journey'de gösterilen **her** müzik/sanatçı/albüm en az **30 kez** dinlenmiş olmalı.

> **Gerekçe:** Bir-iki kez dinlenip bırakılan şey "zevk" değil "gürültü". 30 eşiği,
> "gerçekten senin parçan olmuş" olanı ayıklar. Bu, `rosso-social-media.md` §1.3'teki
> `tekrar < 10 → vektöre girmez` kapısından daha katı ve Journey'e özel.

```
journey_eligible(item) = total_plays(item) >= 30
```

- Eşik **ayarlanabilir knob** (config).
  > **⚙ TERCİH güçlendirildi (2026-06-25):** İki bağımsız kullanıcı araştırması da
  > sabit ≥30 eşiğinin **mekanik hissettirdiğini** vurguladı — özellikle az verili
  > kullanıcıda Journey'i boşaltıp duygusal değeri öldürüyor. **Adaptif eşik** güçlü
  > kullanıcı sinyaliyle destekleniyor: veri hacmine göre **az veri ≈ 15, normal ≈ 20–25,
  > ağır kullanıcı ≈ 30**. Karar: **v1'de sabit başlanabilir (20–30 arası), v1.1'de
  > adaptif geçiş.** Eşiğin _mantığı_ (gürültüyü ayıklama) değişmedi; yalnızca tek sabit
  > sayının her kullanıcıya uymadığı kabul edildi.
- Şarkı/sanatçı/albüm için ayrı sayılır (bir sanatçı 30+ ama tek şarkısı 30 değilse,
  sanatçı Journey'de görünür, o şarkı görünmeyebilir).

### B2.2 Evergreen & obsesyon ayrımı

- **Evergreen** (`rosso-social-media.md` §1.3): ilk keşif + 3 ay sonrası, 2+ yılda
  ≥50 dinleme → "asla eskimeyen". Journey'de **özel rozet** ("yıllardır seninle").
- **Obsesyon:** kısa pencerede aşırı yoğunluk → o dönemin "takıntısı". Geçici ama yoğun.
- Bu ikisi Journey'nin en güçlü duygusal kartlarıdır: kalıcı aşk vs anlık tutku.

## B3. Zevk Evrimini Ölçmek (backend — drift)

### B3.1 Zaman dilimli tür vektörleri

```
Kullanıcının geçmişi N döneme bölünür (örn. çeyrek veya yıl — adaptif).
Her dönem için: o dönemin dinlemelerinden TÜR VEKTÖRÜ hesaplanır
  (rosso-social-media.md §1.4 — alt-tür, L2-normalize, dinleme-oranlı).

Vektör_2017, Vektör_2018, ... , Vektör_2026
```

### B3.2 Drift (değişim) metrikleri

| Metrik | Hesap | Anlatı |
|--------|-------|--------|
| Dönemler arası mesafe | `1 - cosine(V_t, V_{t+1})` | "2019→2020 arası en sert dönüşün" |
| Kümülatif drift | başlangıç vektöründen toplam uzaklaşma | "ilk yılından bugüne %X değiştin" |
| Yeni tür girişi | dönemde ilk kez baskınlaşan alt-tür | "2021'de elektronik hayatına girdi" |
| Terk edilen tür | önceden baskın, sonra kaybolan | "rock'ı 2022'de geride bıraktın" |
| Entropi trendi (§1.7) | çeşitliliğin zaman serisi | "zevkin giderek genişledi/odaklandı" |

> **Decay BURADA devreye girer:** "Şu anki zevk profili" = decay'li (son aylar ağırlıklı,
> §1.2 half-life 3 ay). Ama "tarihsel dönem vektörleri" = o dönem-içi ham (Recap gibi).
> Yani Journey iki tür vektör kullanır: **tarihsel (ham, dönemsel)** + **güncel (decay'li)**.

### B3.3 Veri modeli

```
journey_snapshots tablosu (materialized)
  id, user_id
  period_label   : text        -- '2017', '2024-Q3' vb.
  period_start/end
  genre_vector   : jsonb / vector  -- pgvector (alt-tür boyutunda)
  top_items      : jsonb       -- o dönemin 30+ şarkı/sanatçı/albüm/tür
  scalars        : jsonb       -- entropi, mainstream, exploration (§1.7)
  generated_at

journey_arc tablosu (kullanıcı başına tek satır — anlatı özeti)
  user_id
  first_track / last_track     -- kronolojik uçlar (≥30 filtreli ilk anlamlı)
  biggest_shift_period         -- en sert drift dönemi
  evergreen_set                -- asla eskimeyenler
  arc_payload    : jsonb       -- frontend anlatı kartları
  schema_version

journey_milestones tablosu (⚙ KARAR — 2026-06-25, yeni özellik)
  id, user_id
  milestone_date  : date          -- kullanıcının belirlediği tarih
  label           : text          -- "Ankara'ya taşındım", "üniversite bitti" vb.
  created_at      : timestamptz
  INDEX(user_id, milestone_date)
  -- RLS: yalnızca sahibi (auth.uid() = user_id) okur/yazar; paylaşılmaz (v1)
```

> **Yeniden hesaplama:** Journey, Recap'in aksine **canlı** doğası gereği yeni veri
> geldikçe güncellenir (özellikle "son şarkı" ucu ve güncel vektör kayar). Tarihsel
> snapshot'lar dondurulabilir (değişmezler), `arc` katmanı taze tutulur.

## B4. Journey Frontend Tasarımı

### B4.1 Ana metafor: bir yol / nehir / çizgi

Journey görsel olarak bir **akış** olmalı (kronolojik omurga). Öneri (⚙ TERCİH):

- **Dikey kaydırmalı zaman çizgisi** (scroll = zamanda ilerleme) — mobil-dostu, doğal.
  Kullanıcı yukarıdan (ilk dinleme) aşağıya (son dinleme) kaydırır; her dönem bir durak.
- Alternatif: yatay "yolculuk" şeridi (harita/yol metaforu, daha oyunsu).

Her durakta:
```
[ dönem etiketi ]  2019 · "Indie Dönemi"   (yıl + müzikal dönem ismi)
[ o dönemin paleti ]  (genre→palette §6.3c, dönem rengiyle)
[ obsesyonlar ]  o dönemin 30+ takıntıları (cover art kartları)
[ drift göstergesi ]  bir öncekine göre ne değişti (renk kayması görsel)
[ anlatı cümlesi ]  "Bu yıl elektronikle tanıştın..."
```

#### Dönem isimlendirmesi (⚙ KARAR — 2026-06-25)

Her Journey durağı, takvim etiketinin (2019) yanında otomatik bir **müzikal dönem
etiketi** alır. Etiket, o dönemin **baskın alt-türünden deterministik kural tablosuyla**
üretilir — `rosso-social-media.md` §1.8 identity-kelime sistemiyle **paralel mantıkta**
(LLM sınıflandırması değil, kural sözlüğü).

| Dönem profili | Üretilen etiket |
|---|---|
| Baskın tür: indie rock | "Indie Dönemi" |
| Baskın tür: elektronik | "Elektronik Dönemi" |
| Baskın tür: türkçe rap | "Türkçe Rap Dönemi" |
| Baskın tür: arabesk / türkçe sanat | "Anadolu Dönemi" |
| Çok yüksek entropi (§1.7) | "Eklektik Dönem" |

- Etiket zaman çizgisinde **her durağın başlığı** olarak görünür → kullanıcı kendi
  müzikal otobiyografisini "bölümlere" ayrılmış görür.
- Kullanıcı etiketi **düzenleyemez (v1)**; manuel düzenleme v2 değerlendirmesi.
- Kural tablosu config'te tutulur; yeni baskın tür kategorileri eklenebilir (identity
  kelime sözlüğüyle aynı bakım noktası).

### B4.2 Evrim görselleştirme

- **Renk akışı:** Her dönemin paleti yan yana gelince bir **gradient nehir** oluşur →
  zevk değişimi görsel olarak "renk geçişi" gibi hissedilir (`colour-palettes.md`'deki
  15 gradyan tam buraya oturur — her tür kendi renk ailesini taşır).
- **Tür akış grafiği:** Streamgraph / akış alanı (recharts) — hangi türün ne zaman
  kabarıp söndüğü. ⚙ TERCİH: streamgraph mu, basit alan grafiği mi (okunabilirlik)?
- **Drift "an"ları:** En sert dönüşler vurgulu birer kart ("işte zevkinin döndüğü an").

### B4.3 İlk → Son yolculuk kartı (duygusal zirve)

```
"Yolculuğun şu şarkıyla başladı:"   → ilk ≥30 anlamlı dinleme
            ↓ (zaman akışı animasyonu)
"...ve bugün buradasın:"            → son dönem güncel favori
```

Bu kart, modülün **paylaşılabilir hero'su** — Recap'in story serisine de eklenebilir.

### B4.3b Milestone — hayat notları (⚙ KARAR — 2026-06-25, yeni özellik)

Kullanıcı, Journey zaman çizgisindeki **herhangi bir noktaya kendi hayat notunu**
ekleyebilir. Zaman çizgisinde milestone'lar küçük bir **bayrak/pin** olarak görünür.
Müzikal drift ile hayat olayı **aynı anda görülünce bağlam kendiliğinden oluşur** —
"2021'de elektronikle tanıştın" ile "2021: Ankara'ya taşındım" yan yana gelince
kullanıcı kendi hikâyesini kurar. Bu, modülün "müzikal otobiyografi" iddiasını
(B1) doğrudan güçlendiren özelliktir.

**Kapsam (v1):**
- Serbest metin — kullanıcı yazar (etiket: "Ankara'ya taşındım", "üniversite bitti")
- Tarih seçimi: takvimden veya "bu döneme ekle" kısayolu (durağa tıklayıp not düşme)
- Görünürlük: **yalnızca kullanıcının kendisi** (paylaşılmaz, v1)
- Silme / düzenleme mevcut

**Kapsam dışı (v1):**
- **Otomatik hayat olayı tespiti** (konum, sosyal medya vb.) — Rosso yalnızca müzik
  verisiyle konuşur; otomatik çıkarım ilkesel olarak yapılmaz (gizlilik + ton).
- Milestone paylaşımı → v2 değerlendirmesi (paylaşılırsa hassas veri sızabilir, dikkat).

> **Tasarım notu:** Pin'ler drift görselinin _üstüne_ binmemeli; ayrı bir ince şeritte
> (timeline gutter) durmalı ki müzikal anlatı ile hayat notu görsel olarak ayrışsın
> ama hizalı kalsın. `design.md` motion kuralları geçerli.

### B4.4 Erişim & yer

- ⚙ TERCİH: Journey nerede yaşasın?
  - (a) `/journey` ayrı rota — "büyük anlatı", ara sıra dönülen.
  - (b) `/profile` içinde gömülü — kimliğin parçası, hep orada.
  - (c) `/recap` arşivinin üstünde "tüm zamanların" sekmesi.
- **Öneri:** Journey "her zaman erişilebilir" olmalı (Recap event'lerin aksine), çünkü
  bir kimlik aynası — kaybolması anlamsız. Profil veya kendi rotası mantıklı.

## B5. Journey Backend Pipeline

```
Tetikleyici: export tamamlandı / büyük sync / haftalık batch
        ↓
pgmq job: { user_id, recompute: 'full' | 'incremental' }
        ↓
Worker
  1. ≥30 filtre uygula → journey-eligible item havuzu
  2. Geçmişi dönemlere böl (adaptif: veri hacmine göre yıl/çeyrek)
  3. Her dönem: tür vektörü + top items + skalerler → journey_snapshots
  4. Drift metrikleri (dönemler arası cosine) → arc
  5. Kronolojik uçlar (ilk/son anlamlı) + evergreen set → arc
  6. Anlatı cümleleri (deterministik şablon + ops. LLM cila) → arc_payload
  7. upsert
        ↓
Realtime → frontend
```

- pgvector HNSW (zaten §1.12'de sosyal eşleşme için var) burada da kullanılabilir —
  benzer dönemleri/kullanıcıları bulmak için ilerde (v2).
- Maliyet: enrichment çoğu zaman `enrichment_cache`'ten gelir (recap ile paylaşımlı).
- **Milestone'lar pipeline'a girmez** → kullanıcı tarafından yazılır, worker hesaplamaz.
  Frontend `journey_milestones`'ı doğrudan okur (RLS altında) ve timeline'a bindirir.
  Yeni milestone eklenince `arc` yeniden hesaplanmaz; yalnızca görsel katman güncellenir.

> **⚠️ Journey "donma" riski (⚙ KARAR — 2026-06-25):** Recap her ay yeni içerik üretir;
> Journey aynı kalırsa kullanıcı ikinci açılışta "değişmemiş" der ve kapatır → modül ölür.
> Bunu önlemek için:
> - **(a)** "son dönem" ucu yeni veri geldikçe **her zaman güncellenir** (arc'ın `last_track`
>   ve güncel decay'li vektörü kayar — B3.3'teki "arc taze tutulur" kuralı bunu garantiler).
> - **(b)** Yeni **milestone** eklendiğinde Journey görsel olarak değişir → kullanıcı kendi
>   etkileşimiyle modülü "canlı" tutar.
> - **(c)** İleride (v2): "Bu ay zevkinde şunu fark ettik" micro-notification → pasif
>   kullanıcıyı Journey'e geri çeken sinyal.

## B6. Spotify Wrapped'in Yapamadığı (konumlandırma)

Bu tablo hem ürün kararı hem pazarlama silahı (`narrative.md` §9 boşluğunu besler):

| Yetenek | Spotify Wrapped | Rosso |
|---------|:---------------:|:-----:|
| Geçmiş yıllara erişim | ❌ (yılda bir, kaybolur) | ✅ (dondurulmuş arşiv, hepsi) |
| Haftalık/aylık ara recap | ❌ | ✅ (canlı feed) |
| Zaman içinde zevk evrimi | ❌ | ✅ (Musical Journey) |
| İlk→son yolculuk anlatısı | ❌ | ✅ |
| Drift / dönüş anları | ❌ | ✅ |
| Cross-platform birleşik | ❌ (sadece Spotify) | ✅ (ISRC ile, §platform-veri) |
| ms bazında gerçek dinleme | kısmi | ✅ (export ms_played) |
| Skip/shuffle/cihaz içgörüsü | ❌ | ✅ (export verisi) |
| Lehine çerçeveleme (yargısız) | kısmi | ✅ (ilke #8) |
| **Yapamadığımız:** canlı "şu an" sosyal hype | ✅ (kültürel an) | ⚠️ (tek kullanıcı odaklı, v1) |
| **Yapamadığımız:** Spotify-içi algoritmik tavsiye | ✅ | ❌ (API kapalı §4) |

> **Dürüst sınır:** Wrapped'in kültürel/viral "herkes aynı anda paylaşıyor" anını
> tek başımıza yaratamayız (ağ etkisi). Bizim avantajımız **derinlik ve süreklilik**,
> onların avantajı **anlık kültürel kütle**. Konumumuz: "Wrapped bir parti, Rosso bir günlük."

---

# BÖLÜM C — ENTEGRASYON & ORTAK KARARLAR

## C1. İki modülün buluştuğu yer

- **Paylaşımlı veri katmanı:** `play_events`, `tracks`, `enrichment_cache` ortak.
  Enrichment bir kez yapılır, ikisi de kullanır.
- **Paylaşımlı görsel dil:** genre→palette (§6.3c), Living Avatar, story export formatı.
- **Çapraz linkler:** Recap kartından ilgili Journey dönemine atlama ("bu yılı yolculukta gör");
  Journey durağından o dönemin tam recap'ine inme.
- **Identity kelimeleri** (§1.8): Recap'te dönemsel ("2024'te Eklektik Gezgindin"),
  Journey'de evrimsel ("Yeraltı Avcısı'ndan Eklektik Gezgin'e dönüştün").

## C2. Performans & maliyet

- Tüm hesaplama **worker'da batch** → frontend sadece hazır `payload` okur (hızlı render).
- `frozen` recap'ler bir kez hesaplanır, sonsuza dek cache (en büyük tasarruf).
- Enrichment kotası: Deezer/MB/Last.fm zinciri + cache → §1.5 kurallarına tabi.
- Frontend: ağır animasyonlar izole `'use client'` + `React.memo` (§8.4); export
  render'ı kullanıcı tetikleyince (her zaman değil).

## C3. Güvenlik & KVKK (Modül 4 ile hizalı)

- Recap/Journey payload'ı **türetilmiş veri** — yine de `user_id` RLS altında, `auth.uid()` wrap'li.
- Export edilen görsel: ip/cinsiyet tercihi/hassas alan **içermez** (§4.2).
- Paylaşım kullanıcının açık eylemiyle; varsayılan hiçbir şey otomatik paylaşılmaz.
- Profiller/taste herkese açık kararı (§4.2) Journey'nin profilde yaşaması durumunu etkiler
  → ⚙ TERCİH: Journey herkese açık mı, yoksa yalnız sahibi mi görür? (Recap'ten farklı olabilir.)

## C4. Veri modeli özeti (yeni tablolar)

| Tablo | Modül | Durum |
|-------|-------|-------|
| `recaps` | Recap | frozen/live ayrımı, payload jsonb |
| `journey_snapshots` | Journey | dönemsel vektör + top items |
| `journey_arc` | Journey | kullanıcı başına anlatı özeti |
| `journey_milestones` | Journey | kullanıcı hayat notları (pin), RLS yalnız sahibi |

> Üçü de migration ile eklenir (`supabase/migrations/`, project rules §2). `rosso-technical.md`
> §6 veri modeli tablosu, bu tablolar eklendiğinde güncellenmeli.

---

## C5. AÇIK TERCİH NOKTALARI (kurucu kararı bekleyenler — özet)

Aşağıdakiler dosyada `⚙ TERCİH` ile işaretli; karar verdikçe ilgili bölüm güncellenir.

**Recap:**
1. Haftalık recap'te hafta başı günü (Pzt varsayıldı) ve cron saati. — *açık*
2. Daha eski export gelince frozen geçmiş: dokunma (varsayılan) vs tümünü yeniden üret. — *açık*
3. Skip içgörüsü recap'te gösterilsin mi? (hassas olabilir — "neyi atladın"). — *açık (bkz. C7 not)*
4. Çerçeve cümleleri ilk sürümde tamamen deterministik mi, LLM cilası eklensin mi? — *açık*
5. Story export render: server-side (kalite) vs client-side (hız). — **HÂLÂ AÇIK**
   - ✅ *Çözüldü:* Export varsayılan seçimi = 3 kart (Identity + Top + Journey hero), A5.4.

**Musical Journey:**
6. ≥30 eşiği sabit mi, veri hacmine adaptif mi? — ✅ **KARAR:** v1 sabit (20–30), v1.1 adaptif (B2.1).
7. Ana metafor: dikey zaman çizelgesi (öneri) vs yatay "yol" şeridi. — *açık*
8. Tür evrimi grafiği: streamgraph vs basit alan grafiği (okunabilirlik). — *açık*
9. Journey nerede yaşasın: `/journey` · `/profile` gömülü · `/recap` sekmesi. — **HÂLÂ AÇIK**
10. Journey görünürlüğü: herkese açık mı (profil gibi) yoksa yalnız sahibine mi? — **HÂLÂ AÇIK**
    - Not: milestone'lar her hâlükârda yalnız sahibine (v1, B4.3b) — Journey'nin geneli ayrı karar.

**Yeni karara bağlananlar (2026-06-25):**
- ✅ Haftalık recap feed'de öne çıkmaz, birincil canlı dönem aylık (A2).
- ✅ Müzikal dönem isimleri deterministik kural tablosuyla (B4.1).
- ✅ Milestone / hayat notları özelliği eklendi (B4.3b, B3.3, B5).

**Kurucu kararı bekleyen tek yeni nokta:**
- Milestone v1'de mi v2'de mi yapılsın? → Spec'e v1 olarak yazıldı, faz sırası kurucu kararı.

**Genel:**
11. Bu modüller `rosso-production-continuous-plan.md`'e hangi faz sırasıyla girsin? — *açık*

---

## C6. Hangi soruda hangi dosya? (navigasyon)

| Soru | Dosya |
|------|-------|
| Recap kart sırası, erişim modeli, journey metaforu? | `docs/vision/rosso-recap-module.md` (bu dosya) |
| Token, motion, story-deck spring, palette? | `docs/design.md` |
| Tür vektörü, decay, enrichment, ≥10/≥50 kapıları? | `docs/vision/rosso-social-media.md` |
| Hangi platform ne veri verir, recap mümkün mü? | `docs/platform-veri-haritasi.md` |
| Yeni tablo migration, API endpoint, stack? | `docs/vision/rosso-technical.md` |
| Renk gradyanları (genre→palette kaynak)? | `docs/design/colour-palettes.md` |

---

## C7. Not Düşülecek (spec değil — tasarım/kopya sürecinde hatırlanacak)

Bunlar dosyaya **kural** olarak girmeyen ama tasarım ve metin (copy) aşamasında
akılda tutulması gereken notlar. Kullanıcı araştırmalarından (GPT-5.5 + Gemini 3.1)
çıkan duygusal ton sinyalleri:

- **Skip içgörüsü:** Paylaşım kartı olarak **değil**, uygulama-içi eğlence kartı olarak
  tasarlanmalı. Örnek: "Bu yıl en çok bıraktığın şarkı → [şarkı adı]". Ton **hafif mizahi,
  asla yargılayıcı değil**. (C5 #3 tercihi bu yönde çözülürse böyle uygulanır.)

- **Evergreen kartı:** Kullanıcı araştırması, evergreen kartının **duygusal olarak Top
  Artist kartından daha güçlü** olabileceğini işaret etti ("yıllardır seninle" hissi).
  Tasarımda öne çıkarılması (belki deste sırasında daha erken/vurgulu) değerlendirilsin.

- **"Sessiz hafta/dönem" kartı kopya tonu:** "Bu hafta sakin geçti 🤫" ifadesi
  yargılayıcı hissedilebilir. Kopya **"hesap soran" değil, gerçekten affedici** olmalı
  (identity.md #3). Alternatif ton: *"Bazen dinlemek de bir dinlenmedir."* — A6'daki
  sessiz hafta kartının metni yazılırken bu nüansa dikkat.

---

*Bu dosya taslaktır. `⚙ TERCİH` noktaları netleştikçe ve modüller plana
işlendikçe güncellenir. UI/zevk-modeli/teknik çelişkilerinde ilgili otorite dosyası kazanır.*
