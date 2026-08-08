# Yıllık Recap v2 — 14 Kart Spec (Efendim tasarımı, 2026-07-14)

> **Durum:** ✅ Tasarım tamamlandı, Efendim tarafından karara bağlandı. Uygulama
> öncesi teknik netleştirme bekliyor (§C, §D, §E).
>
> **Felsefe (Efendim):** Aylık recap "Bu ay ne dinledin?" sorusuna cevap verir.
> Yıllık recap "Bu yıl nasıl bir dinleyiciydin?" sorusuna cevap vermeli — aynı
> istatistikleri büyütmek değil, yıl boyunca oluşan müzikal karakteri anlatan
> bir akış. Genel akış: **Kimdin → Nasıl değiştin → Neler dinledin → Seni özel
> yapan neydi → Kapanış.**
>
> **İlkeler:** Her kart tek ana fikir taşır, hiçbir istatistik iki kartta
> tekrarlanmaz; AI kullanılmaz, tüm kartlar deterministik kurallarla üretilir;
> her görsel yalnızca TEK bir kart ailesine ait (görsel = o kartın kimliği).

---

## A. 14 Kart — Tam Liste

| # | Kart | Ana fikir | Görsel |
|---|---|---|---|
| 1 | Hero / Unvan | Yılın müzikal kimliği tek bakışta | 10 Vibe Kartı (dönem-bazlı, **yalnızca burada**) |
| 2 | Yılın Hikâyesi | Kural-tabanlı kısa özet cümlesi | — (tipografi ağırlıklı) |
| 3 | Listening Journey | Yıl boyunca zevk değişimi, tek yatay timeline | `twilight-terraced-hills-monolith` |
| 4 | Top Songs | Yılın en iyi 5 şarkısı, hero+glassmorphism | CoverArt (track kapakları) |
| 5 | Top Artists | Yılın en iyi 5 sanatçısı | CoverArt (sanatçı görselleri) |
| 6 | Genre Identity | Yılın tür kimliği, dominant+top5+çeşitlilik | `statue-rainbow-prism` |
| 7 | Seasons of Your Music | 4 mevsim × dominant tür/renk/sanatçı + Save Playlist | `pastel-valley-river-blossoms` + mevsim başına CoverArt (sanatçı thumbnail) |
| 8 | Peak Moments | Yılın en yoğun günü | `warm-sunset-lake-cactus` |
| 9 | Discovery | Yeni şarkı/sanatçı/tür sayısı + en çok keşif ayı | `hand-blue-light-streak` |
| 10 | Evergreen | Yıl boyu istikrarlı 3 şarkı | `white-pink-peony-macro` + CoverArt (track kapakları) |
| 11 | Music Personality | 4 baskın kişilik etiketi | `purple-flower-red-background` |
| 12 | Signature Moment | Yılın tek en çarpıcı rekoru | `floating-moss-flower-island` |
| 13 | Your Year in One Sentence | Şablon-tabanlı tek cümle | `pastel-pink-ringed-planet` |
| 14 | Closing | Kapanış, istatistik yok, CTA'lar | `cloud-spiral-staircase` (ana) / `ringed-planets-moons-space` (alternatif) |

**Kaldırılanlar (v1'den):** Top Albums, Unveiled Skips, Rank Race, Gizli
Hazineler, Milestones — hepsi Efendim'in gerekçesiyle elendi (bkz. orijinal
karar metni, §F'de arşivlendi).

---

## B. Kart Detayları

### 1. Hero / Unvan
Yıl + arketip başlık (mevcut `build_recap` motoru, migration 0090) + toplam
dakika + identity chip'leri (max 3) + **dönem-bazlı vibe kartı görseli**
(büyük, arka plan). Bu ekran zaten var (aylık Kapak kartıyla aynı motor,
`period_type='year'`), yalnızca vibe kartı görselinin arka plana büyük
eklenmesi yeni.

### 2. Yılın Hikâyesi
Kural-tabanlı, AI yok. Girdiler: dominant saat (`is_night_owl`/`peak_hour`),
dominant mevsim, dominant tür değişimi (yıl başı vs yıl sonu), keşif oranı
(`exploration_rate`). Çıktı: 3-4 cümlelik şablon metni (örn. "Bu yıl en çok
geceleri müzik dinledin. Yılın ilk yarısında Rock ağırlıklı ilerledin...").
**Teknik risk:** "yılın ilk yarısı Rock, yaz Elektronik" gibi bir anlatı için
aylık dominant tür dizisi gerekiyor — bu zaten Listening Journey kartının
(§3) ürettiği veri, iki kart aynı ara-hesaplamayı paylaşabilir.

### 3. Listening Journey
12 ay ayrı ayrı LİSTELENMEZ — tek yatay timeline, her ayın alanı o ayın
dominant türünün gradyan rengiyle boyanır (`genre-palettes.ts`, mevcut
sistem). Altında deterministik tek cümle ("En uzun süre Rock döneminde
kaldın" / "Yıl boyunca en istikrarlı türün Indie oldu" — ardışık aynı-etiketli
ay sayısını bulan mantık, `build_journey_arc`'taki "gaps-and-islands" (migration
0066) tekniğiyle birebir aynı, oradan taşınabilir).

### 4-5. Top Songs / Top Artists
Zaten var, aylık Top kartıyla aynı sorgu (`play_events` + `tracks`, dönem
içi `ms_played` toplamı), yalnızca görsel tasarım "hero + glassmorphism"
olarak güçlendirilecek (Top-1 büyük, Top 2-5 grid — story-deck'teki podyum
deseniyle tutarlı).

### 6. Genre Identity
Zaten var (aylık Tür Kimliği kartıyla aynı motor), `statue-rainbow-prism`
arka plan görseli eklenecek.

### 7. Seasons of Your Music
**Yeni.** 4 mevsim (Kış/İlkbahar/Yaz/Sonbahar) — her biri için dominant tür +
dominant renk (genre-palettes) + dominant sanatçı (küçük CoverArt thumbnail).
"Save Playlist" aksiyonu: mevcut `generateManualPlaylist()` altyapısı
(track ID listesi alıp Spotify/YT Music'e yazıyor) o mevsimin top şarkılarıyla
çağrılır — yeni bir platform entegrasyonu gerekmez, sadece track ID listesini
"tarih aralığı" yerine "mevsim" filtresiyle üretecek bir sorgu.

### 8. Peak Moments
**Yeni RPC gerekiyor.** `play_events` üzerinde günlük GROUP BY yapan hiçbir
sorgu şu an yok (saatlik/aylık/yıllık var, günlük yok). Yazılması gereken:
bir yılın en yoğun günü (dakika toplamı max), o günün şarkı/sanatçı sayısı.

### 9. Discovery
**Kısmen var, genişletme gerekiyor.** `get_journey_years` (migration 0070)
`discovery_rate`/`new_artist_count`'ı YILLIK toplam olarak zaten hesaplıyor.
Eksik: (a) yeni TÜR sayısı hiç hesaplanmıyor, (b) "en çok keşif yapılan ay"
için aylık kırılım yok (RPC şu an yalnız `yr` bazında grupluyor). İkisi de
aynı sorgunun ay eksenine genişletilmesiyle çözülür.

### 10. Evergreen
**Karar (Efendim, 2026-07-14): Taste modülünün `is_evergreen` formülüyle
AYNI OLMAK ZORUNDA DEĞİL, yıllık recap'in kendi tanımı olacak.** Yeni tanım:
"≥8 farklı ayda dinlenmiş VE hiçbir ayda aşırı pik yapmamış (düşük varyans,
tek aya yığılmamış) şarkılar." "Bu yıl boyunca sana en istikrarlı eşlik eden
şarkılar" hissi hedefleniyor — Taste'in "en çok dinlenen" mantığından farklı,
"en yayılmış" mantığı. `≥8 ay` başlangıç eşiği, canlı veriyle kalibre edilecek
(project rules ilkesi: tahminle değil, ölçerek — bkz. §C.1).

### 11. Music Personality
**Karar (Efendim): Personality kartındaki HER etiket Rosso'nun kendi
verisiyle ölçülebilir olmalı — istisna yok.** Dance Lover ve Nostalgic (audio
feature gerektirir, bizde yok) listeden ÇIKARILDI, uydurma veriyle
yeniden tanımlanmadı. Nihai etiket havuzu (hepsi mevcut/genişletilebilir
sinyallerden):

| Etiket | Sinyal |
|---|---|
| Night Owl | Gece dinleme oranı (`is_night_owl`) |
| Explorer | Yeni sanatçı/şarkı oranı (`exploration_rate`) |
| Repeat Listener | Tekrar dinleme oranı (`completion_loyalty` / düşük `exploration_rate`) |
| Genre Hopper | Tür çeşitliliği (`entropy` yüksek) |
| Mainstream / Offbeat | `mainstream_ness` skoru (yüksek/düşük iki ayrı etiket) |
| Album Explorer | Albüm tamamlama oranı — YENİ sorgu gerekir (`tracks.album` var, ardışık-aynı-albüm dinleme oranı hesaplanmalı) |

Sistem bu havuzdan en baskın 4'ünü gösterir. Gelecekte mood/audio-feature
desteği gelirse (üçüncü parti kaynak, örn. Deezer/Last.fm) yeni etiketler
eklenebilir — bugün eklenmez.

### 12. Signature Moment
**Karar (Efendim): Kesinlikle TEK kart, öncelik sıralı aday listesi, İLK
eşleşen gösterilir** (z-score/normalize karşılaştırma değil — basit, öngörülebilir
sıralı kural):

1. En uzun streak (ardışık gün serisi)
2. En yoğun gün (Peak Moments'la aynı veri, farklı çerçeve)
3. En büyük keşif (tek günde/ayda en çok yeni sanatçı)
4. En çok tekrar edilen şarkı
5. En yüksek dinleme saati (tek saatlik pencere rekoru)
6. En fazla tür çeşitliliği (tek gün/ay)

Her aday için bir "eşik" tanımlanacak (örn. streak ≥N gün sayılır); eşiği
geçen İLK aday (yukarıdaki sırayla) gösterilir. Kullanıcı iki rekor değil,
tek bir "imza an" hatırlar.

### 13. Your Year in One Sentence
Şablon havuzu + doldurma (dominant genre, ikinci genre, dominant saat, keşif
seviyesi, personality, top artist) — Journey'nin `narratives.ts`'teki modüler
şablon+bağlaç sistemiyle (24 modül, blend connector) AYNI teknik, farklı
girdi seti. Kod tekrar kullanılabilir.

### 14. Closing
**Karar (Efendim): Closing YENİ BİLGİ/ANALİZ vermez ama daha önce gösterilen
istatistikleri ÖZETLEYEBİLİR.** İlke netleşti: "48.921 dakika · 1.428
sanatçı · 5.372 şarkı" gibi zaten başka kartlarda gösterilmiş sayıların
kısa özeti sorun değil — ama "En aktif günün..." gibi YENİ bir analiz/bulgu
closing'de OLAMAZ (o, ilgili kartın işi). Closing bir teşekkür/veda ekranı,
son bir keşif ekranı değil. CTA'lar: Share Story (export, henüz yok),
Download, Explore Friends (`/discover`'a link, zaten var), View Journey
(`/journey`'e link, zaten var).

---

## C. Kritik Teknik Bulgular — KARARA BAĞLANDI

1. **Evergreen — yıllık recap'in KENDİ tanımı, Taste'ten bağımsız.** Eski
   `user_track_weights.is_evergreen` (migration 0033, "≥2 yıl span" şartı)
   burada KULLANILMAYACAK. Yeni tanım (Efendim): "≥8 farklı ayda dinlenmiş
   VE hiçbir ayda aşırı pik yapmamış (düşük varyans)." Ayrı bir sorgu/RPC
   yazılacak, mevcut Taste formülüne dokunulmayacak. `≥8 ay` başlangıç değeri,
   kalibrasyon canlı veriyle yapılacak.

2. **Dance Lover ve Nostalgic — KALDIRILDI, yeniden tanımlanmadı.** Personality
   havuzundaki her etiket Rosso'nun kendi verisiyle ölçülebilir olmalı ilkesi
   (Efendim) — bu ikisi audio-feature gerektirdiği için (bizde yok, Spotify
   2024'te kapattı) tamamen çıkarıldı. Nihai 6 etiketlik havuz için bkz. §B.11.

3. **Üç kart sıfırdan RPC gerektiriyor:** Peak Moments (günlük agregasyon —
   hiç yok), Seasons of Your Music (mevsim gruplama — hiç yok), Discovery'nin
   aylık/tür kırılımı (şu an sadece yıllık/sanatçı var). **Fazlama kararı
   (§G) bu üçünü v1.1'e erteledi** — v1, mevcut veri/küçük genişletmeyle
   mümkün olan 11 kartla çıkar.

4. **Vibe kartı kalıcılık kararı (2026-07-14) burada da geçerli.**
   `matchVibeCard()` şu an TÜM-ZAMAN `TasteProfile`'ı kullanıyor — Hero
   kartındaki vibe görseli dönem-bazlı (o yılın kendi verisi) olmalı, bu
   düzeltme hem aylık hem yıllık recap'i etkiler, ortak bir teknik iş.

---

## D. Görsel Eşleme (Efendim kararı, kesinleşti)

| Görsel | Kart | Not |
|---|---|---|
| 10 Vibe Kartı (`public/vibe-cards/*.webp`) | Hero / Unvan | **Yalnızca burada** — başka hiçbir kartta tekrarlanmaz |
| `cloud-spiral-staircase.webp` | Closing | **Kesinleşti** — spiral merdiven "bu yıl bitti, bir sonrakine çıkıyorsun" hissini taşıyor (Efendim gerekçesi). `ringed-planets-moons-space.webp` closing'den ÇIKARILDI, kullanılmadan bekliyor (bkz. ek-11-görsel hafıza kaydı). |
| `floating-moss-flower-island.webp` | Signature Moment | |
| `hand-blue-light-streak.webp` | Discovery | |
| `pastel-pink-ringed-planet.webp` | Your Year in One Sentence | |
| `pastel-valley-river-blossoms.webp` | Seasons of Your Music | Ana arka plan; mevsim başına ayrıca CoverArt thumbnail |
| `purple-flower-red-background.webp` | Music Personality | |
| `statue-rainbow-prism.webp` | Genre Identity | |
| `twilight-terraced-hills-monolith.webp` | Listening Journey | |
| `warm-sunset-lake-cactus.webp` | Peak Moments | |
| `white-pink-peony-macro.webp` | Evergreen | |

CoverArt (track/artist gerçek görseli) kullanılan yerler: Top Songs, Top
Artists, Evergreen (3 şarkının kapağı), Seasons (mevsim başına dominant
sanatçı thumbnail).

---

## E. Efendim'in Kararları — TÜMÜ KAPANDI (2026-07-14)

1. Dance Lover/Nostalgic **kaldırıldı**, uydurma veriyle yeniden tanımlanmadı — §B.11.
2. Evergreen eşiği: **≥8 ay, düşük varyans, tek aya yığılmamış** — §B.10, kendi tanımı, Taste'ten bağımsız.
3. Signature Moment: **tek kart, öncelik sıralı liste, ilk eşik-geçen aday gösterilir** — §B.12.
4. Closing: **istatistik gösterebilir ama yalnızca ÖZET (başka kartlarda zaten gösterilmiş sayılar); yeni analiz/bulgu OLAMAZ** — §B.14.
5. Closing görseli: **`cloud-spiral-staircase.webp` kesin seçim**, ikinci görsel kullanılmıyor — §D.
6. Fazlama: **kademeli, 3 faz (v1/v1.1/v1.2)** — bkz. §G.

---

## G. Uygulama Fazları (Efendim kararı)

**v1 — ilk sürüm (11 kart, mevcut veri + küçük genişletmelerle mümkün):**
Hero · Yılın Hikâyesi · Listening Journey · Top Songs · Top Artists · Genre
Identity · Peak Moments · Discovery · Music Personality · Signature Moment ·
Closing

**v1.1 — teknik borç kapanınca:**
Seasons of Your Music · Evergreen

**v1.2 — ayrı iş:**
Playlist oluşturma entegrasyonu (Seasons'ın "Save Playlist" aksiyonu) ·
diğer geliştirmeler

> **Kapsam netliği (Efendim onayı, 2026-07-14):** v1 "sıfır yeni kod" demek
> DEĞİL — Peak Moments (günlük agregasyon RPC, hiç yok) ve Discovery'nin tam
> hali (aylık + tür kırılımı, kısmen var) v1'de kalıyor ve ikisi için yeni
> sorgu yazılacak. Yalnızca Seasons'ın mevsim-gruplaması ve Evergreen'in yeni
> tanımı (§C.1) v1.1'e ertelendi. Yani v1 = 9 mevcut/küçük-genişletme kart +
> 2 yeni RPC (günlük agregasyon, Discovery aylık/tür kırılımı).

---

## F. Arşiv — v1 Analizi (2026-07-14, ilk tur, artık geçersiz)

İlk taslak eski `recap-journey-backend-mimarisi.md` §3.1'in 14 kartını (Top Albums, Your
Obsessions, Seasonal Aura, Unveiled Skips, Evergreen, Ruh Hali, Rank Yarışı,
Gizli Hazineler, Milestones, Summary) veri-varlığı açısından incelemişti.
Efendim bu analizi okuyup TAMAMEN YENİ bir 14-kart tasarımı (yukarıdaki §A-E)
üretti — v1'in kart isimleri/sırası artık geçerli değil, yalnızca "export'a
bağımlı veri" tespiti (Wrapped/`user_export_signals` boş) hâlâ doğru ve yeni
spec'te tekrar kullanılmadı (yeni tasarım export'a hiç bağımlı değil, bu da
büyük bir iyileşme).
