# Playlist Derin Analiz Raporu — 39 Playlist

> **Kim:** Uğur Acıelma (`holocraftai@gmail.com` · Spotify `muhmmt_msn@outlook.com`)
> **Kapsam:** Elle kurulmuş 39 playlist. Rosso'nun ürettiği 74 dönemsel arşiv hariç.
> **Veri:** Spotify ZIP export (2017-11-03 → 2026-06-23, 122.996 olay) + canlı API (2026-07-02 →, 1.374 olay)
> **Ölçüm tarihi:** 2026-08-03 — ⚠ *Sayılar bu tarihe aittir. Karar anında yeniden ölç (project rules §6.1).*

---

## Yöntem ve sınırlar — önce bunu okuyun

### Ölçüm düzeltmeleri (ikisi de zorunlu)

**1. `played_at` şarkının BİTİŞ anıdır.** Ölçüldü: bitiş varsayımında medyan hata 871 ms, başlangıç varsayımında 48.000 ms (n=57.841). Tüm saat hesapları `played_at - ms_played` ile yapıldı. Düzeltilmezse gece dinlemesi yapay olarak şişer.

**2. `reason_start='unknown'` kayıtlar elendi.** 104 kayıt (%0,08). Bunların 35'i tek günlük bir cihaz anomalisi (2025-03-20, tek şarkı, tam 19 sn aralıkla, başka şarkılarla eşzamanlı). Elenmezse "en çok tekrar edilen şarkı" sorgusu hiç dinlenmemiş bir parçayı 1. sıraya koyuyor.

### ⚠ §5 Ses Karakteristiği hakkında — dürüst uyarı

**Spotify Audio Features verisi bu veritabanında YOKTUR.** Ölçüldü: `energy`, `valence`, `danceability`, `acousticness`, `instrumentalness`, `speechiness`, `tempo`, `loudness` için **sıfır kolon**. Spotify bu API'yi Kasım 2024'te yeni uygulamalara kapattı; hiç çekilmemiş.

Bu sayıları **uydurmadım.** Yerine, gerçekten ölçülebilen davranış sinyallerinden bir profil kurdum:

| İkame metrik | Neyi gösterir | Audio Features karşılığı (yaklaşık) |
|---|---|---|
| **Tamamlanma %** | Şarkı sonuna kadar dinlenmiş mi | — (odak/bağlılık) |
| **Skip %** | Atlama sıklığı | — (tolerans) |
| **Shuffle %** | Karışık mı sıralı mı çalınıyor | — (niyet) |
| **Ort. şarkı süresi** | Kısa/uzun form | ~ tempo eğilimi |
| **Tür ağırlıkları** | Deezer/Last.fm çok kaynaklı slot | ~ genre |
| **Mevsim/saat dağılımı** | Ne zaman çalınıyor | ~ valence/energy bağlamı |

**Bunlar Audio Features değildir ve öyle sunulmamalıdır.** Ama uydurulmuş bir `valence: 0.34` değerinden daha kullanışlıdırlar, çünkü gerçekten ölçüldüler.

### Metriklerin tanımı

| Metrik | Hesap |
|---|---|
| **Dinleme** | Listedeki şarkıların tüm zamanlardaki toplam çalınması. ⚠ Spotify export "hangi playlist bağlamında çalındı" bilgisini **vermez** — bu sayı şarkı üzerindendir, liste üzerinden değil. Bir şarkı 3 listedeyse 3'üne de sayılır. |
| **Tazelik %** | Son 1 yıl (2025-08-03 →) dinlemesinin toplama oranı |
| **Araba kesişimi** | `car_sessions` penceresine düşen dinleme sayısı (114 oturum, 2026-03-29 → 2026-06-24) |
| **Jaccard %** | ortak / (A + B − ortak) — iki listenin gerçek örtüşmesi |
| **Küçüğün %'si** | ortak / min(A,B) — küçük listenin ne kadarı büyüğün içinde |

### Puanlama ölçütleri

Puanlar ölçümden türetilir, keyfi değildir:

- **İsim** — ad içeriği ve bağlamı doğru vaat ediyor mu (davranış verisiyle sınandı)
- **İç tutarlılık** — tür dağılımının tepe yoğunluğu + baskın türden sapan şarkı oranı
- **Atmosfer** — tek bir his taşıyor mu, yoksa dağınık mı
- **Tekrar dinlenebilirlik** — tazelik % + tamamlanma % + skip %'nin tersi
- **Kimlik** — DNA sorusuna net cevap var mı (bkz. her listede *Playlist DNA'sı*)
- **Kitaplıktaki gereklilik** — silinse boşluk oluşur mu; çakışma matrisi belirler

---

## Genel tablo — 39 playlist tek bakışta

| # | Playlist | Şarkı | Süre | Dinleme | Taze% | Tamamlanma | Skip | Shuffle | Karar |
|---|---|---|---|---|---|---|---|---|---|
| 1 | TrapSoul | 75 | 190 dk | 7.420 | 3 | 85 | 16 | 89 | 🗃 Arşiv |
| 2 | workout | 125 | 432 dk | 5.775 | 11 | 76 | 28 | 93 | 🔧 Düzenle |
| 3 | Benimle Kayboldun | 61 | 214 dk | 5.564 | 14 | 82 | 16 | 84 | ✅ Koru |
| 4 | Summer Hits | 52 | 173 dk | 5.238 | 39 | 85 | 19 | 86 | ✅ Koru |
| 5 | Metalcore | 201 | 688 dk | 5.106 | 3 | 73 | 13 | 90 | ✂ Böl |
| 6 | Araba | 54 | 170 dk | 4.279 | 27 | 81 | 20 | 85 | 🔧 Düzenle |
| 7 | Saye | 35 | 104 dk | 4.095 | 3 | 83 | 7 | 84 | 🗃 Arşiv |
| 8 | Grace's Secret | 37 | 114 dk | 3.669 | 22 | 83 | 18 | 87 | 🔀 Birleştir |
| 9 | bi'bar çıkışı | 59 | 221 dk | 3.523 | 8 | 79 | 19 | 84 | ✅ Koru |
| 10 | Sarıyo | 46 | 154 dk | 3.174 | 13 | 81 | 19 | 84 | 🔧 Düzenle |
| 11 | 4:am | 29 | 102 dk | 2.947 | 14 | 85 | 15 | 83 | 🔧 Yeniden adlandır |
| 12 | İstanbul | 23 | 68 dk | 2.540 | 4 | 85 | 17 | 82 | ✅ Koru |
| 13 | explicit content | 91 | 267 dk | 2.407 | 3 | 79 | 9 | 88 | 🗃 Arşiv |
| 14 | Türkçe Pop | 62 | 236 dk | 2.199 | **70** | 79 | 26 | 91 | ✅ Koru |
| 15 | Underground | 79 | 185 dk | 1.816 | 2 | 82 | 7 | 91 | 🗃 Arşiv |
| 16 | Valhalla | 67 | 317 dk | 1.722 | 2 | 71 | 15 | 90 | 🗃 Arşiv |
| 17 | Blues | 43 | 154 dk | 1.510 | 11 | 73 | 29 | 87 | ✅ Koru |
| 18 | study | 62 | 328 dk | 1.481 | 2 | 76 | 21 | 89 | 🔧 Yeniden adlandır |
| 19 | Small Heath Riffles | 61 | 149 dk | 1.252 | 3 | 68 | 12 | 86 | 🔧 Düzenle |
| 20 | Tragedy | 18 | 76 dk | 1.141 | 40 | 82 | 23 | 85 | ✅ Koru |
| 21 | Bilemiyorum Altan | 40 | 142 dk | 1.131 | 4 | 73 | 15 | 89 | ✅ Koru |
| 22 | space | 42 | 125 dk | 1.116 | 15 | 72 | 12 | 85 | 🔀 Birleştir |
| 23 | Atmosphere | 23 | 98 dk | 1.081 | 15 | 73 | 13 | 82 | 🔧 Düzenle |
| 24 | El Clásico | 27 | 58 dk | 998 | 6 | 79 | 21 | 72 | ✅ Koru |
| 25 | Chill | 50 | 133 dk | 998 | 2 | 72 | 7 | 88 | 🔧 Düzenle |
| 26 | Hope | 13 | 46 dk | 881 | 13 | 81 | 19 | 90 | 🔀 Birleştir |
| 27 | Nowadays | 32 | 69 dk | 877 | **76** | **91** | **7** | **39** | ✅ Koru |
| 28 | Bariyere girmelik | 16 | 55 dk | 783 | **77** | 79 | 27 | 94 | ✅ Koru |
| 29 | Take me instead | 13 | 49 dk | 767 | 7 | 75 | 17 | 90 | 🔀 Birleştir |
| 30 | Amalfi | 14 | 38 dk | 767 | **85** | 82 | 21 | 83 | 🔀 Birleştir |
| 31 | PONK | 27 | 58 dk | 677 | 6 | 83 | 24 | 85 | ✅ Koru |
| 32 | Scream | 5 | 18 dk | 491 | 9 | 83 | 21 | 88 | 🔀 Birleştir |
| 33 | Soundtracks | 18 | 55 dk | 373 | **75** | 80 | 27 | 83 | ✅ Koru |
| 34 | Anadolu Rock | 17 | 63 dk | 305 | 6 | 72 | 30 | 86 | 🔀 Birleştir |
| 35 | Retro | 15 | 54 dk | 301 | 16 | 74 | 29 | 84 | 🔀 Birleştir |
| 36 | Ride or Die | 11 | 22 dk | 178 | 44 | 73 | 33 | 95 | 🔧 Düzenle |
| 37 | I'm the man | 3 | 12 dk | 94 | 59 | 78 | 23 | 84 | 🔀 Birleştir |
| 38 | now I'm become the death | 25 | 76 dk | 91 | 27 | **52** | **55** | 59 | 🗃 Arşiv |
| 39 | O yana da bu yana da sallan | 19 | 49 dk | 61 | 15 | **48** | **61** | 30 | 🗑 Sil |

**Toplam:** 1.789 şarkı · 5.996 dakika (~100 saat) · 87.881 dinleme

---

## Bütünsel bulgular

**1. `Nowadays` istatistiksel olarak eşsiz.** 39 listenin içinde shuffle %39 olan tek liste (diğerleri %82-95). Tamamlanma %91, skip %7 — ikisi de rekor. Son 30 günde 459 dinleme. **Bu, kasten ve sırayla dinlenen tek listeniz.** Diğer 38'i shuffle'a atılmış müzik havuzu; bu bir *albüm gibi* dinleniyor.

**2. Listelerin çoğu donmuş.** 39 listenin 21'inde tazelik ≤%15. En büyük üçü (TrapSoul 7.420, Metalcore 5.106, Saye 4.095) neredeyse tamamen geçmişte.

**3. İsim bağlamı garanti etmiyor — iki net vaka:**
- `4:am` gece listesi değil (%8 gece — ortalama %6, yani neredeyse fark yok). Gerçek gece listesi `study` (%18).
- `Araba` sabah listesi (%34 sabah, %5 gece). `car_sessions` doğruluyor: 114 oturumun 2'si gece. Dahası, araba kesişiminde `Summer Hits` (48) ve `Türkçe Pop` (35) `Araba`nın kendisini (19) geçiyor.

**4. Yedi liste canlı:** Amalfi %85 · Bariyere girmelik %77 · Nowadays %76 · Soundtracks %75 · Türkçe Pop %70 · I'm the man %59 · Ride or Die %44.

**5. Üç adlandırma dili:** *tür* (Metalcore, Blues, Türkçe Pop) · *bağlam* (workout, study, Araba) · *cümle* (bi'bar çıkışı, Benimle Kayboldun, Bilemiyorum Altan). Üçüncü grup en özgün olanı.

---

# BÖLÜM A — Büyük listeler (2.000+ dinleme)

---

## 1. TrapSoul

### 1. Kimlik
Ad: **TrapSoul** · Oluşturma: 2026-07-02 (Rosso'ya senkron tarihi) · Son güncelleme: 2026-07-30 · 75 şarkı · **190 dakika** · Ortalama şarkı: 2 dk 45 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **7.420** (en yüksek) · Son 30 gün: 14 · Son 6 ay: 133 · Son 1 yıl: 246 · **Tazelik %3** · En yoğun dönem: 2022-2023 · Son dinlenme: 2026-07-30 · Hiç dinlenmeyen şarkı: 0

### 3. Sanatçı Analizi
En fazla şarkı: Chef Bi (17), Kiofly (7), Fredd (6), Vento (6), Dest (4), Deha (4)
En çok dinlenen: **Chef Bi (1.640)**, Kiofly (806), Mavi (729), Dest (469), Vento (453)
Tek şarkılık: 8 / 22 sanatçı — **düşük dağınıklık**
Omurga: Chef Bi + Kiofly + Mavi üçlüsü listenin %40'ını taşıyor

### 4. Tür Analizi
hip-hop %66 · pop %15 · r&b %6 · 12 tür çeşidi
**Baskın karakter:** Türkçe trap/R&B melez — "TrapSoul" adı türü doğru tarif ediyor

### 5. Ses Karakteristiği *(davranış profili — Audio Features yok)*
Tamamlanma **%85** (yüksek) · Skip %16 (düşük) · Shuffle %89 · Ort. süre 165 sn (kısa)

Kısa, melodik, sonuna kadar dinlenen parçalar. Yüksek tamamlanma + düşük skip, listenin **hiç zorlamadığını** gösteriyor — her şarkı yerini biliyor. Kısa süre + yüksek shuffle: arka planda akan ama rahatsız etmeyen bir doku.

### 6. Atmosfer
`melankolik` · `romantik` · `gece` · `şehir` · `yalnız`

Türkçe trap-soul'un kendine has hüznü: 808 bası altında kırık bir vokal. Akşam saatlerine kayan (%38), kışa hafif meyilli (%24) bir liste. Ağlamıyor ama neşeli de değil — arada duruyor.

### 7. Dinleme Bağlamı
Gece %7 · Sabah %25 · Öğle %30 · **Akşam %38** · Hafta sonu %27 · Yaz %18 · Kış %24 · **Araba kesişimi: 0**

Akşam listesi. Arabada hiç çalınmamış — bu bir *ev/oda* listesi.

### 8. İç Tutarlılık
**Güçlü.** hip-hop %66 tepe yoğunluğu 39 liste içinde en yüksek üçüncü. Baskın türden sapanlar az ve yakın komşu (r&b, pop).

En uyumsuz 10: *tatlı kızlar, kırık kalpler.* (ambient) · *yağmur.* (ambient) · *mezarıma gelirken bunu dinle.* (alternatif) · *Seni Tanımamak İsterdim* (alternatif) · *senden kalan* (alternatif) · *YAKMA* (alternatif) · *Sen ve Yıldız* (pop) · *ah insanlar* (pop) · *erkekler ağlayamaz* (pop) · *Uçmak Zor* (pop)

Neden: bu 10 parça trap ritmi taşımıyor; ambient/alternatif dokular listenin nabzını kesiyor. Ancak hepsi aynı duygusal dünyada olduğu için **tolere edilebilir sapma** — tür sapması var, atmosfer sapması yok.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| 4:am | 5 | %5 | %17 | Chef Bi, Mavi | gece/melankoli |
| İstanbul | 4 | %4 | %17 | Chef Bi, Kiofly | şehir/hüzün |
| Grace's Secret | 3 | %3 | %8 | Mavi | melankoli |

**Düşük çakışma — liste kendi alanında duruyor.** En büyük listelerden biri olmasına rağmen başka listeyi doldurmuyor.

### 10. Kimlik Cümlesi
> "Akşam odasında tek başına dinlenen Türkçe trap-soul'un altın çağı arşivi."

### 11. Güçlü Yanlar
7.420 dinleme ile kitaplığın en çok çalınmış listesi. Tür saflığı %66 ile yüksek, tamamlanma %85, skip %16 — **teknik olarak kusursuz kurulmuş bir liste.** Chef Bi/Kiofly/Mavi üçlüsü başka hiçbir listede bu yoğunlukta yok. Korunmalı çünkü bir dönemin tam kaydı.

### 12. Sorunlar
- **Tazelik %3.** Son 6 ayda 133 dinleme — pratikte terk edilmiş.
- 10 ambient/alternatif parça tür saflığını gereksiz bozuyor.
- İsim İngilizce ama içerik %90 Türkçe — küçük bir uyumsuzluk.

### 13. Öneriler
**🗃 Arşive kaldır** (birincil) — 7.420 dinlemenin neredeyse tamamı 2022-2023'te. Bu bir *dönem kaydı*, canlı liste değil. Rosso'da "2022-2023 TrapSoul dönemi" olarak sunulmalı.
**Alternatif:** İçerik temizliği (10 ambient parçayı çıkar) + yeniden canlandırma denemesi. Ama veri bunu desteklemiyor — 3 yıldır düşüşte.

### 14. Puanlama
İsim **7**/10 · İç Tutarlılık **9**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **4**/10 · Kimlik **8**/10 · Gereklilik **7**/10 → **Genel 73/100**

### 15. Son Karar
**🗃 Arşive Kaldır**

Kitaplığın en çok dinlenmiş listesi ama tazeliği %3. Son 6 ayda 133 dinleme, üç yıl önce günde onlarca. Teknik kalitesi yüksek olduğu için silinmemeli — bu bir dönemin eksiksiz kaydı. Arşiv olarak sunulursa değeri artar; canlı liste gibi durursa kitaplığı yanıltır.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Chef Bi (1.640 dinleme), Kiofly (806), Dest (469), Vento (453) — bu dört sanatçı kitaplıkta **yalnız burada** bu yoğunlukta. Türkçe trap-soul alt türünün tek temsilcisi.

**Silinirse oluşan boşluk:** 2022-2023 arası Türkçe underground trap-soul sahnesinin tamamı kaybolur. `4:am` ve `İstanbul` birkaç parça taşıyor ama omurgayı taşımıyor.

**Kimlik gücü: GÜÇLÜ.** Soru net cevaplanıyor.

---

## 2. workout

### 1. Kimlik
Ad: **workout** · 2026-07-02 → 2026-07-30 · 125 şarkı · **432 dakika** (7,2 saat) · Ortalama şarkı: 3 dk 36 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **5.775** · Son 30 gün: 25 · Son 6 ay: 329 · Son 1 yıl: 638 · **Tazelik %11** · Son dinlenme: 2026-08-02 (dün) · Hiç dinlenmeyen: 2 (*I Hate Everything About You* — Three Days Grace, *Save Yourself* — My Darkest Days)

### 3. Sanatçı Analizi
En fazla şarkı: **Imminence (25)**, Zero 9:36 (9), Lil Revive (7), Currents (5), GHØSTKID (4), Seether (4)
En çok dinlenen: **Imminence (986)**, Zero 9:36 (500), Currents (405), Lil Revive (351), The Plot In You (299)
Tek şarkılık: **49 / 64 sanatçı** — kitaplığın en dağınık listesi
Omurga: Imminence tek başına listenin %20'si

### 4. Tür Analizi
rock %32 · metal %12 · pop %10 · hip-hop %10 · elektronik %8 · alternatif %8 · **22 tür çeşidi (rekor)**
**Baskın karakter:** metalcore çekirdek + phonk/hardstyle kanat

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %76 · **Skip %28 (yüksek)** · **Shuffle %93** · Ort. süre 216 sn

Yüksek skip + yüksek shuffle: bu liste **taranıyor**, dinlenmiyor. Doğru şarkı gelene kadar geçiliyor. Spor listesi için işlevsel olarak normal ama liste kalitesi açısından zayıflık sinyali — 125 şarkının dörtte biri istenmiyor.

### 6. Atmosfer
`enerjik` · `öfkeli` · `spor` · `isyan`

Metalcore'un agresyonu üzerine phonk'un mekanik tekrarı binmiş. Tek amaçlı bir liste: nabzı yükseltmek. Duygusal derinlik aramıyor, aramamalı da.

### 7. Dinleme Bağlamı
Gece %2 (en düşük) · Sabah %25 · **Öğle %49** · Akşam %24 · Hafta sonu %28 · Yaz %26 · Kış %25 · Araba kesişimi: 3

**Öğleden sonra listesi** — %49 ile net. Mevsim ayrımı yok (yaz %26 / kış %25), yani yıl boyu sabit bir rutin. Gece %2: uykuya değil harekete ait.

### 8. İç Tutarlılık
**Zayıf.** 22 tür çeşidi kitaplık rekoru. rock %32 tepe yoğunluğu düşük — hiçbir tür hakim değil.

En uyumsuz 10: *Lose Yourself* (hip-hop) · *Only Girl* (elektronik) · *All The Things She Said 2020 - Sub Sonik Remix* (elektronik) · *DERNIERE DANSE (HARDSTYLE)* · *Sleepwalker - Slowed* (house) · *Phonk Demon* (hip-hop) · *Come What May - Live at Ystads Teater* (pop) · *Floodlights on the square* (punk) · *God Fearing Man* (pop) · *Sonne* (metal/Rammstein)

Neden: liste **iki ayrı listeymiş gibi** davranıyor — (a) metalcore/rock çekirdeği (Imminence, Currents, The Plot In You), (b) phonk/hardstyle/elektronik kanadı (Lil Revive, AVANGARD, DERNIERE DANSE). Bu ikisi aynı antrenmanda çalışmaz; biri kas, diğeri kardiyo.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak amaç |
|---|---|---|---|---|---|
| **Metalcore** | **21** | %7 | **%17** | Three Days Grace, Falling In Reverse, Slipknot | enerji/öfke |
| PONK | 4 | %3 | %15 | Lil Revive | phonk enerji |

**Metalcore ile 21 ortak şarkı** — kitaplığın en büyük çakışması. İki liste aynı kaynaktan besleniyor.

### 10. Kimlik Cümlesi
> "Öğleden sonra antrenmanı için kurulmuş, metalcore ve phonk'un birbirine karışmış olduğu 7 saatlik enerji deposu."

### 11. Güçlü Yanlar
5.775 dinleme, hâlâ kullanımda (dün çalınmış). Imminence 986 dinlemeyle listenin motoru. Tek işlevi var ve o işlevi görüyor. 432 dakika ile en uzun ikinci liste — uzun antrenmanlarda tükenmiyor.

### 12. Sorunlar
- **Skip %28** — her 4 şarkıdan biri atlanıyor. 125 şarkının ~35'i istenmiyor.
- **22 tür, 49 tek-şarkılık sanatçı** — dağınık.
- **Metalcore ile 21 ortak şarkı** — gereksiz tekrar.
- İki farklı enerji türü (metalcore vs phonk) tek listede.

### 13. Öneriler
**🔧 İçerik temizliği** (birincil) — skip oranı yüksek ~35 şarkıyı çıkar. 125 → ~90.
**✂ Böl** (güçlü alternatif) — `workout / metal` (Imminence, Currents, The Plot In You) ve `workout / phonk` (Lil Revive, AVANGARD, hardstyle). Skip %28'in ana sebebi bu ikisinin karışması.
**Metalcore ile 21 ortak şarkı** gözden geçirilmeli — hangisinin evi olduğuna karar verilmeli.

### 14. Puanlama
İsim **9**/10 (işlevi tam tarif ediyor) · İç Tutarlılık **4**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **6**/10 · Kimlik **6**/10 · Gereklilik **8**/10 → **Genel 67/100**

### 15. Son Karar
**🔧 Yeniden Düzenle**

İşlevsel bir liste ve hâlâ kullanılıyor, o yüzden korunmalı. Ama %28 skip oranı listenin dörtte birinin istenmediğini söylüyor. Asıl sorun metalcore ile phonk'un aynı listede olması — bunlar farklı antrenman anlarına ait. Önce temizlik, sonuç yeterli gelmezse ikiye bölme.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Imminence (986 dinleme) ve The Plot In You (299) yalnız burada. Ayrıca phonk/hardstyle alt türünün ana evi (`PONK` küçük bir uydu).

**Silinirse oluşan boşluk:** Antrenman bağlamının tamamı kaybolur — `Metalcore` öfkeyi taşır ama tempo sürekliliğini taşımaz. Imminence'in 986 dinlemesi evsiz kalır.

**Kimlik gücü: ORTA.** İşlevi net ama müzikal kimliği bulanık — iki listenin gölgesi.

---

## 3. Benimle Kayboldun

### 1. Kimlik
Ad: **Benimle Kayboldun** · 2026-07-02 → 2026-07-30 · 61 şarkı · **214 dakika** · Ortalama şarkı: 3 dk 41 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **5.564** · Son 30 gün: 95 · Son 6 ay: 499 · Son 1 yıl: 802 · **Tazelik %14** · Son dinlenme: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Madrigal (9), Dolu Kadehi Ters Tut (6), Adamlar (5), Elyas & Taha (5), Mavi (3), Selin (3)
En çok dinlenen: **Madrigal (1.024)**, Elyas & Taha (903), Dolu Kadehi Ters Tut (569), Mavi (439), Adamlar (341)
Tek şarkılık: 21 / 31 sanatçı
Omurga: Madrigal + Elyas & Taha + Dolu Kadehi Ters Tut — Türkçe alternatif üçlemesi

### 4. Tür Analizi
pop %31 · alternatif %25 · rock %16 · hip-hop %9 · 16 tür çeşidi
**Baskın karakter:** Türkçe alternatif/indie — şarkı sözü merkezli

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %82 · Skip %16 · Shuffle %84 · Ort. süre 221 sn

Uzun şarkılar (3 dk 41 sn) + yüksek tamamlanma + düşük skip. Bu kombinasyon **söz dinlenen** bir listeyi işaret ediyor — parçalar sonuna kadar takip ediliyor çünkü anlatı var.

### 6. Atmosfer
`melankolik` · `romantik` · `nostaljik` · `yalnız` · `şehir`

Türkçe alternatifin kalbi: kaybetmiş ama kızgın olmayan bir ses. Adı da bunu söylüyor — kaybolmak burada bir şikayet değil, bir davet. Yaza hafif meyilli (%31), günün her saatine dağılmış.

### 7. Dinleme Bağlamı
Gece %9 · Sabah %29 · Öğle %31 · Akşam %32 · Hafta sonu %27 · **Yaz %31** · Kış %23 · Araba kesişimi: 14

**Günün her saatine yayılmış** — belirli bir ana ait değil, ruh hâline ait. Bu 39 liste içinde en dengeli saat dağılımlarından biri.

### 8. İç Tutarlılık
**Orta-güçlü.** pop %31 + alternatif %25 = %56 iki türde toplanıyor, ama bu ikisi Türkçe müzikte iç içe geçtiği için gerçek bir bölünme değil.

En uyumsuz 10: *Sign of the Times* (funk/Harry Styles) · *Glimpse of Us* (art pop/Joji) · *505* (rock/Arctic Monkeys) · *Mia & Sebastian's Theme* (film müziği/La La Land) · *We Are The People* (alternatif) · *Cinderella* (trap) · *bi'tanem* (hip-hop) · *HANIMEFENDİ* (hip-hop) · *şimşekler* (hip-hop) · *Haydi Gel İçelim* (rock)

Neden: liste %90 Türkçe alternatif; yukarıdaki 4 yabancı parça (Harry Styles, Joji, Arctic Monkeys, La La Land) dil ve doku olarak dışarıda kalıyor. Türkçe hip-hop parçaları (Cinderella, bi'tanem, HANIMEFENDİ) ise duygu olarak uyuyor ama ritim olarak kopuyor.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **bi'bar çıkışı** | **21** | %21 | %36 | Madrigal, Adamlar, Elyas & Taha | melankolik/Türkçe alt. |
| **Grace's Secret** | 15 | %18 | %41 | Madrigal, Mavi, Mavi Gri | melankolik |
| Summer Hits | 15 | %15 | %29 | Madrigal, Mavi Gri | Türkçe pop-alt. |
| Araba | 12 | %12 | %22 | Madrigal | yol/melankoli |
| İstanbul | 5 | %6 | %22 | Madrigal | şehir |
| 4:am | 5 | %6 | %17 | Mavi Gri | gece |
| Saye | 5 | %5 | %14 | Elyas & Taha | hüzün |
| Sarıyo | 5 | %5 | %11 | Adamlar | Türkçe alt. |

**Kitaplığın merkezi listesi.** 8 farklı listeyle anlamlı çakışma — Madrigal bu ağın düğüm noktası.

### 10. Kimlik Cümlesi
> "Türkçe alternatifin melankolisini gün boyu taşıyan, kitaplığın duygusal merkezi."

### 11. Güçlü Yanlar
Bugün çalınmış, 5.564 dinleme, 0 ölü şarkı. Madrigal (1.024) ve Elyas & Taha (903) burada zirve yapıyor. **Saat dağılımı dengeli** — bir ana değil bir kişiliğe ait. İsim içerikle tam uyumlu: liste gerçekten "kaybolma" hissi veriyor. Kitaplığın omurgası; silinemez.

### 12. Sorunlar
- **bi'bar çıkışı ile 21 ortak şarkı** (%36) — iki liste tehlikeli derecede yakın.
- 4 yabancı parça (Harry Styles, Joji, Arctic Monkeys, La La Land) atmosferi kırıyor.
- Tazelik %14 — canlı ama yavaşlıyor.

### 13. Öneriler
**✅ Olduğu gibi kalsın** (birincil) — kitaplığın merkezi, dokunulmamalı.
**Küçük müdahale:** 4 yabancı parçayı çıkarmak tutarlılığı %82'den daha yukarı taşır.
**Dikkat:** `bi'bar çıkışı` ile %36 örtüşme var ama **birleştirilmemeli** — ikisinin saat imzası farklı (bu liste gün boyu, o akşam/gece %36). Aynı şarkılar farklı anlara hizmet ediyor.

### 14. Puanlama
İsim **10**/10 · İç Tutarlılık **8**/10 · Atmosfer **10**/10 · Tekrar Dinlenebilirlik **8**/10 · Kimlik **9**/10 · Gereklilik **10**/10 → **Genel 91/100**

### 15. Son Karar
**✅ Koru**

Kitaplığın duygusal merkezi ve bugün hâlâ çalınıyor. 5.564 dinleme, sıfır ölü şarkı, dengeli saat dağılımı — bir ana değil bir kişiliğe ait olduğu için hiç eskimiyor. İsmi içeriğini tam karşılıyor, ki bu 39 listede nadir. Yalnızca dört yabancı parça çıkarılabilir; gerisi olduğu gibi kalmalı.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Madrigal'in 1.024 dinlemeyle zirve yaptığı yer. Ayrıca **gün boyu dengeli dağılan tek melankoli listesi** — diğer melankolik listeler (4:am, bi'bar çıkışı, İstanbul) akşam/geceye kümeleniyor, bu liste sabah 9'da da dinleniyor.

**Silinirse oluşan boşluk:** "Gündüz melankolisi" diye bir alan kalmaz. `bi'bar çıkışı` şarkıların çoğunu taşır ama o bir *gece* listesi; sabah çalınmaz. Madrigal evsiz kalır.

**Kimlik gücü: ÇOK GÜÇLÜ.** Kitaplıktaki en net kimlik.

---

## 4. Summer Hits

### 1. Kimlik
Ad: **Summer Hits** · 2026-07-02 → 2026-07-30 · 52 şarkı · **173 dakika** · Ortalama şarkı: 3 dk 24 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **5.238** · Son 30 gün: **230** · Son 6 ay: 1.323 · Son 1 yıl: 2.064 · **Tazelik %39** · Son dinlenme: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Madrigal (7), Selin (3), Motive (3), Mavi Gri (3), Sade (3), Mabel Matiz (2)
En çok dinlenen: **Madrigal (846)**, Mavi Gri (472), Motive (458), Mavi (411), Selin (265)
Tek şarkılık: 19 / 31 sanatçı
Omurga: Madrigal + Mavi Gri + Motive

### 4. Tür Analizi
pop %46 · alternatif %15 · hip-hop %14 · elektronik %8 · rock %7 · 12 tür çeşidi
**Baskın karakter:** Türkçe pop-alternatif melez, yüksek melodi yoğunluğu

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma **%85** · Skip %19 · Shuffle %86 · Ort. süre 204 sn

Yüksek tamamlanma, orta skip. Şarkılar tanıdık ve sevilen — atlanmıyor çünkü hepsi seçilmiş.

### 6. Atmosfer
`yaz` · `enerjik` · `umutlu` · `yolculuk` · `şehir` · `sabah`

Adı yazı söylüyor, veri doğruluyor: **%50 yaz, %12 kış** — 39 liste içindeki en keskin mevsim imzası. Ama "hit" kelimesi yanıltıcı; bunlar radyo hitleri değil, kişisel yaz şarkıları.

### 7. Dinleme Bağlamı
Gece %4 · **Sabah %36** · Öğle %31 · Akşam %28 · Hafta sonu %25 · **Yaz %50 · Kış %12** · **Araba kesişimi: 48 (rekor)**

**Kitaplığın gerçek araba listesi.** `Araba` adlı listenin kesişimi 19; bu liste 48. Sabah + araba + yaz = işe/yola çıkış müziği.

### 8. İç Tutarlılık
**Güçlü.** pop %46 net bir tepe. Mevsim imzası (%50 yaz) listenin gerçekten tek bir şeye hizmet ettiğini kanıtlıyor.

En uyumsuz 10: *ŞEHRİME BOMBALAR* (hip-hop) · *MAN DOWN FREESTYLE* (hip-hop) · *Sign of the Times* (funk) · *Ölmem Gerek* (rock) · *Yangın Var* (rock) · *Bulamam Seni* (rock) · *Kül* (alternatif) · *Toksik* (alternatif) · *Lose My Mind (feat. Doja Cat)* (hip-hop) · *Dip* (alternatif)

Neden: yaz enerjisi taşımayan ağır/karanlık parçalar. Özellikle *ŞEHRİME BOMBALAR* ve *MAN DOWN FREESTYLE* — agresif rap, listenin güneşli dokusuna ters.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Amalfi** | 10 | %18 | **%71** | Sade, INNA | yaz/akdeniz |
| **Grace's Secret** | **17** | %24 | %46 | Madrigal, Mavi Gri | yaz/melankoli |
| Benimle Kayboldun | 15 | %15 | %29 | Madrigal, Mavi Gri | Türkçe alt. |
| Araba | 12 | %13 | %23 | Madrigal | yol |
| Türkçe Pop | 8 | %8 | %15 | Mavi Gri | Türkçe pop |
| bi'bar çıkışı | 5 | %5 | %10 | Madrigal | Türkçe alt. |
| Nowadays | 5 | %6 | %16 | Motive | yaz/enerji |
| Sarıyo | 5 | %5 | %11 | Madrigal | Türkçe alt. |

**`Amalfi`nin %71'i bu listenin içinde** — Amalfi neredeyse bir alt kümesi.

### 10. Kimlik Cümlesi
> "Yaz sabahı arabada camlar açık dinlenen Türkçe pop-alternatif yol müziği."

### 11. Güçlü Yanlar
**Kitaplığın en canlı büyük listesi**: 5.238 dinleme + %39 tazelik + bugün çalınmış. Araba kesişiminde rekor (48). Mevsim imzası %50/%12 ile tartışmasız. Sıfır ölü şarkı. Bu liste **çalışıyor** — kurulduğu amaca tam hizmet ediyor.

### 12. Sorunlar
- **Amalfi ile %71 örtüşme** — Amalfi'nin ayrı durmasının gerekçesi zayıf.
- 10 ağır/karanlık parça yaz dokusunu deliyor.
- "Hits" adı yanıltıcı — bunlar kişisel favoriler, popüler hitler değil.

### 13. Öneriler
**✅ Olduğu gibi kalsın** (birincil) — kitaplığın en iyi çalışan listelerinden.
**Küçük müdahale:** *ŞEHRİME BOMBALAR*, *MAN DOWN FREESTYLE*, *Ölmem Gerek*, *Yangın Var* çıkarılırsa yaz imzası daha da keskinleşir.
**`Amalfi` buraya birleştirilebilir** (bkz. Amalfi bölümü) — ama Amalfi'nin akdeniz/lounge dokusu ayrı durmayı hak ediyor olabilir; karar Efendim'in.

### 14. Puanlama
İsim **7**/10 ("Hits" yanıltıcı) · İç Tutarlılık **8**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **10**/10 · Kimlik **8**/10 · Gereklilik **10**/10 → **Genel 87/100**

### 15. Son Karar
**✅ Koru**

Kitaplığın en iyi çalışan listesi: 5.238 dinleme, %39 tazelik, bugün çalınmış, sıfır ölü şarkı. Mevsim imzası %50 yaz / %12 kış ile tartışmasız ve araba kesişiminde 48 ile rekor — yani gerçekten yaz yolculuğu müziği. Yalnızca birkaç ağır parça dokuyu deliyor, onlar çıkarılabilir. İsmindeki "Hits" kelimesi yanıltıcı ama liste o kadar yerleşmiş ki değiştirmeye değmez.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** **En keskin mevsim imzası** (%50 yaz / %12 kış) ve **en yüksek araba kesişimi** (48). Bu ikisinin birleşimi kitaplıkta tek.

**Silinirse oluşan boşluk:** Yaz + araba + sabah üçlüsünün tek adresi kaybolur. `Araba` listesi adına rağmen bu işlevi görmüyor (kesişim 19). Yaz mevsimi kitaplıkta temsilsiz kalır.

**Kimlik gücü: GÜÇLÜ.**

---

## 5. Metalcore

### 1. Kimlik
Ad: **Metalcore** · 2026-07-02 → 2026-07-30 · **201 şarkı (en büyük)** · **688 dakika (11,5 saat — rekor)** · Ortalama şarkı: 3 dk 41 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **5.106** · Son 30 gün: 7 · Son 6 ay: 61 · Son 1 yıl: 130 · **Tazelik %3** · Son dinlenme: 2026-07-29 · **Hiç dinlenmeyen: 9** (*Blind* — From Ashes to New, *Jekyll And Hyde* — Five Finger Death Punch, *Legends Never Die* — Solence, *Psychosocial* — Slipknot, *RISE* — I Prevail, *Save Yourself* — My Darkest Days, *Ten Million Voices* — Shaman's Harvest, *Unholy Confessions* — Avenged Sevenfold, *Unsainted* — Slipknot)

### 3. Sanatçı Analizi
En fazla şarkı: Three Days Grace (12), Skillet (9), From Ashes to New (8), Five Finger Death Punch (8), I Prevail (7), Thousand Foot Krutch (7)
En çok dinlenen: **Falling In Reverse (455)**, Zero 9:36 (359), Motionless In White (346), Three Days Grace (316), Skillet (313)
Tek şarkılık: **40 / 83 sanatçı (en yüksek sanatçı sayısı)**
Omurga: **Yok** — hiçbir sanatçı %6'yı geçmiyor. Bu bir *tür kütüphanesi*, kişisel bir seçki değil.

### 4. Tür Analizi
rock %52 · metal %10 · pop %9 · alternatif %9 · alternative rock %7 · hard rock %7 · 18 tür çeşidi
**Baskın karakter:** 2010'lar Amerikan metalcore/hard rock ana akımı

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %73 (düşük) · **Skip %13 (düşük)** · Shuffle %90 · Ort. süre 221 sn

İlginç kombinasyon: düşük tamamlanma ama düşük skip. Yani şarkılar atlanmıyor ama sonuna da gelinmiyor — **liste kapatılıyor.** Bir antrenman/sürüş bitiyor ve müzik duruyor.

### 6. Atmosfer
`öfkeli` · `enerjik` · `isyan` · `karanlık`

Ergenlik öfkesinin arşivi. Three Days Grace, Skillet, Five Finger Death Punch — 2010'lar metalcore'unun tam merkez kadrosu. Duygusal olarak tek renkli, ama o rengi tam veriyor.

### 7. Dinleme Bağlamı
Gece %3 · Sabah %19 · **Öğle %47** · Akşam %31 · **Hafta sonu %32** · Yaz %19 · Kış %27 · **Araba kesişimi: 0**

Öğleden sonra + hafta sonu. Arabada hiç çalınmamış.

### 8. İç Tutarlılık
**Orta.** rock %52 iyi bir tepe ama 201 şarkı ve 83 sanatçı listeyi bir *tür deposu* haline getiriyor. Kişisel bir seçki değil — bir Spotify tür radyosu gibi.

En uyumsuz 10: *Impossible* (hip-hop) · *Suffocate* (elektronik) · *Centuries* (pop/Fall Out Boy) · *Unstoppable* (pop/Sia tarzı) · *Legends Never Die* (pop) · *Indestructible* (pop) · *Invincible* (pop) · *The Mountain* (pop) · *Soldiers* (pop) · *Riot* (pop)

Neden: bu 10 parça "motivasyon/spor pop" kategorisine ait — metalcore değil, metalcore *estetiğiyle üretilmiş pop*. Ayrıca **duplikasyon var**: *Psychosocial* iki kez (metal + pop etiketiyle), *Unsainted* iki kez, *Death by a Thousand Cuts* üç varyant.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **workout** | **21** | %7 | **%17** | Three Days Grace, Slipknot, Falling In Reverse | öfke/enerji |

**Yalnız bir anlamlı çakışma.** 201 şarkılık dev bir liste ama kitaplığın geri kalanıyla neredeyse hiç kesişmiyor — kendi adasında.

### 10. Kimlik Cümlesi
> "2010'lar Amerikan metalcore sahnesinin 11,5 saatlik eksiksiz kütüphanesi — bir seçki değil, bir arşiv."

### 11. Güçlü Yanlar
5.106 dinleme ve 688 dakika ile kitaplığın en kapsamlı tür arşivi. Falling In Reverse (455), Motionless In White (346) burada zirve yapıyor. Bir türü **tam** temsil ediyor — eksiksizlik başlı başına bir değer.

### 12. Sorunlar
- **Tazelik %3** — son 6 ayda 61 dinleme, pratik olarak terk edilmiş.
- **9 hiç dinlenmemiş şarkı** — listeye eklenmiş ama hiç açılmamış.
- **Duplikasyonlar:** Psychosocial ×2, Unsainted ×2, Death by a Thousand Cuts ×3.
- **201 şarkı çok büyük** — 83 sanatçı, 40'ı tek şarkılık. Omurga yok.
- **workout ile 21 ortak şarkı.**
- 10 "motivasyon pop" parçası tür saflığını bozuyor.

### 13. Öneriler
**✂ Böl** (birincil) — `Metalcore / çekirdek` (Falling In Reverse, Motionless In White, Three Days Grace, Skillet — en çok dinlenen ~60 şarkı) ve `Metalcore / arşiv` (kalan 140). Çekirdek canlı kalır, arşiv arşivde durur.
**Önce temizlik:** 9 ölü şarkı + duplikasyonlar çıkarılmalı (~15 şarkı kazanç).
**workout ile 21 ortak şarkı** — hangisinin evi olduğuna karar verilmeli.

### 14. Puanlama
İsim **9**/10 · İç Tutarlılık **6**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **3**/10 · Kimlik **5**/10 (omurga yok) · Gereklilik **7**/10 → **Genel 63/100**

### 15. Son Karar
**✂ Böl**

201 şarkı ve 11,5 saatle kitaplığın en büyük listesi ama tazeliği %3 — dev ve donmuş. Asıl sorun boyut değil, omurgasızlık: 83 sanatçının 40'ı tek şarkılık, hiçbiri %6'yı geçmiyor. Bu bir seçki değil tür deposu. En çok dinlenen ~60 şarkı ayrılırsa canlı bir metalcore listesi çıkar, gerisi arşive gider. Öncesinde 9 ölü şarkı ve üç duplikasyon temizlenmeli.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Kapsam. 83 sanatçı ve 11,5 saatle bir türün *tam* haritası — kitaplıkta başka hiçbir liste bu genişlikte değil.

**Silinirse oluşan boşluk:** 2010'lar metalcore sahnesinin tamamı kaybolur. `workout` 21 şarkı taşır ama o bir enerji listesi, tür arşivi değil. Skillet, Three Days Grace, I Prevail evsiz kalır.

**Kimlik gücü: ZAYIF.** Tür kimliği güçlü ama *kişisel* kimliği yok — bu listeyi başka bir metalcore dinleyicisinden ayıran hiçbir şey yok. DNA sorusuna "kapsam" dışında cevap veremiyor.

---

## 6. Araba

### 1. Kimlik
Ad: **Araba** · 2026-07-02 → 2026-07-23 · 54 şarkı · **170 dakika** · Ortalama şarkı: 3 dk 20 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **4.279** · Son 30 gün: 84 · Son 6 ay: 771 · Son 1 yıl: 1.140 · **Tazelik %27** · Son dinlenme: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Madrigal (6), M Lisa (3), Bengü (3), Derya Uluğ (2), Adamlar (2), Dolu Kadehi Ters Tut (2)
En çok dinlenen: **Madrigal (865)**, Mavi (405), Bengü (256), Motive (227), manifest (207)
Tek şarkılık: **26 / 37 sanatçı** — dağınık
Omurga: Madrigal dışında zayıf

### 4. Tür Analizi
pop %35 · alternatif %23 · hip-hop %13 · rock %9 · indie pop %6 · 16 tür çeşidi
**Baskın karakter:** Türkçe pop-alternatif karışımı, tür sınırı yok

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %81 · Skip %20 · Shuffle %85 · Ort. süre 200 sn

### 6. Atmosfer
`yolculuk` · `sabah` · `enerjik` · `nostaljik` · `şehir`

### 7. Dinleme Bağlamı
Gece **%5** · **Sabah %34** · Öğle %35 · Akşam %27 · Hafta sonu %26 · Yaz %31 · Kış %21 · **Araba kesişimi: 19**

⚠ **En önemli bulgu:** Bu bir **gece araba listesi değil.** Gece %5, sabah %34. Ve `car_sessions` ile kesişimi 19 — oysa `Summer Hits` 48, `Türkçe Pop` 35, `Nowadays` 32 kesişiyor. **Adı "Araba" olan liste, arabada en çok çalınan dördüncü liste.**

`car_sessions` verisi: 114 oturum (2026-03-29 → 2026-06-24), ortalama 10 dakika, **gece 00-05 arası yalnız 2 oturum** (32 sabah · 42 öğleden sonra · 38 akşam). Yani arabanız zaten gece kullanılmıyor.

### 8. İç Tutarlılık
**Zayıf.** 16 tür, 37 sanatçının 26'sı tek şarkılık, tepe tür yalnızca %35. Baskın türden sapan 30 şarkı var — listenin yarısından fazlası.

En uyumsuz 10: *Baby, I'm the Devil* (folk) · *Slow Down - 12" Version* (r&b) · *Black and Red* (rock) · *I'm Bad At Life* (rock) · *Softcore* (indie pop) · *Sex, Drugs, Etc.* (alternatif) · *Cinderella* (trap) · *Out Of My Mind* (hip-hop) · *Zombi* (alternatif) · *Dance Up* (hip-hop)

Neden: liste bir *tür* değil bir *bağlam* iddia ediyor, ama bağlam verisi bunu doğrulamıyor. İçerik neredeyse rastgele — "arabada dinlerim" diye eklenmiş ama arabada çalınmamış şarkılar.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Grace's Secret** | **15** | %20 | **%41** | Madrigal, Mavi | yol/melankoli |
| Sarıyo | 12 | %14 | %26 | Madrigal, Adamlar | Türkçe alt. |
| Summer Hits | 12 | %13 | %23 | Madrigal | yaz/yol |
| Benimle Kayboldun | 12 | %12 | %22 | Madrigal | Türkçe alt. |
| bi'bar çıkışı | 7 | %7 | %13 | Madrigal, Adamlar | Türkçe alt. |
| Türkçe Pop | 6 | %5 | %11 | Bengü | Türkçe pop |
| İstanbul | 3 | %4 | %13 | Madrigal | şehir |

### 10. Kimlik Cümlesi
> "Adı arabayı söyleyen ama aslında sabah rutinine ait olan, tür sınırı tanımayan Türkçe karışım."

### 11. Güçlü Yanlar
4.279 dinleme, %27 tazelik, bugün çalınmış. Madrigal (865) burada da güçlü. Sabah bağlamı net (%34) ve bu gerçek bir işlev.

### 12. Sorunlar
- **İsim–içerik uyuşmazlığı (en ciddi vaka):** Adı "Araba" ama araba kesişiminde dördüncü sırada. Gerçek araba listesi `Summer Hits`.
- **İç tutarlılık zayıf:** 16 tür, 26 tek şarkılık sanatçı, 30 sapan parça.
- `Grace's Secret` ile %41 örtüşme.

### 13. Öneriler
**🔧 Yeniden adlandır + içerik temizliği** (birincil).
- **Ad:** "Araba" yanıltıcı. Veri "Sabah Yolu" ya da "Güne Çıkış" diyor (%34 sabah, %5 gece).
- **Alternatif:** Adı korunacaksa **içerik gerçek araba dinlemesinden yeniden kurulmalı** — `car_sessions` penceresinde en çok çalınan 54 şarkı alınmalı. O zaman ad doğru olur.
**Bu, öneri motoru için örnek vaka:** kullanıcının liste adı ile davranışı çelişebilir; motor davranışa güvenmeli.

### 14. Puanlama
İsim **3**/10 (veri çürütüyor) · İç Tutarlılık **4**/10 · Atmosfer **6**/10 · Tekrar Dinlenebilirlik **8**/10 · Kimlik **4**/10 · Gereklilik **6**/10 → **Genel 52/100**

### 15. Son Karar
**🔧 Yeniden Düzenle**

Liste canlı ve çok dinleniyor, o yüzden değerli — ama adı yanlış. Araba oturumlarıyla kesişimi 19 iken `Summer Hits` 48 kesişiyor; yani kitaplığın gerçek araba listesi bu değil. Gece %5, sabah %34 — bu bir sabah listesi. Ya ad davranışa uydurulmalı ("Sabah Yolu"), ya içerik ada uydurulmalı (gerçek araba dinlemesinden yeniden kurularak). İkisinden biri yapılmadan liste kitaplığı yanıltmaya devam eder.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Zayıf. Madrigal-merkezli Türkçe karışım — bu tanım `Grace's Secret`, `Sarıyo`, `Benimle Kayboldun` için de geçerli. Ayırt edici olan tek şey **iddia ettiği bağlam**, ve o iddia veriyle çürütülüyor.

**Silinirse oluşan boşluk:** Neredeyse yok. 54 şarkının 15'i `Grace's Secret`te, 12'si `Sarıyo`da, 12'si `Summer Hits`te, 12'si `Benimle Kayboldun`da zaten var.

**Kimlik gücü: ZAYIF.** DNA sorusuna net cevap yok — bu, listenin yeniden düzenlenmesi gerektiğinin en güçlü kanıtı.

---

## 7. Saye

### 1. Kimlik
Ad: **Saye** · 2026-07-02 → 2026-07-03 · 35 şarkı (Spotify'da 41) · **104 dakika** · Ortalama şarkı: 3 dk 03 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **4.095** · Son 30 gün: 27 · Son 6 ay: 59 · Son 1 yıl: 117 · **Tazelik %3** · Son dinlenme: 2026-08-02 · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: **Elyas & Taha (33/35 — %94)**, Taha (1), Deeperise (1)
En çok dinlenen: **Elyas & Taha (3.825)**, Taha (166), Deeperise (104)
Tek şarkılık: 2 / **3 sanatçı** — kitaplığın en saf listesi
Omurga: Tek sanatçı

### 4. Tür Analizi
alternatif %53 · indie pop %17 · pop %11 · indie rock %9 · hip-hop %8 · 6 tür çeşidi
**Baskın karakter:** Tek bir grubun tüm diskografisi

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %83 · **Skip %7 (en düşük ikinci)** · Shuffle %84 · Ort. süre 183 sn

**Skip %7** — kitaplığın en düşük ikinci değeri. Hiçbir şarkı atlanmıyor çünkü hepsi aynı grubun ve hepsi seviliyor.

### 6. Atmosfer
`melankolik` · `romantik` · `gece` · `nostaljik` · `yalnız`

Elyas & Taha'nın kendine has hüznü — Türkçe indie'nin en yumuşak ucu. **Gece %10** ile ortalamanın üstünde, akşam %39.

### 7. Dinleme Bağlamı
**Gece %10** · Sabah %23 · Öğle %28 · **Akşam %39** · Hafta sonu %29 · Yaz %19 · Kış %21 · Araba kesişimi: 0

Akşam/gece listesi. Arabada hiç çalınmamış.

### 8. İç Tutarlılık
**Kitaplığın en yüksek tutarlılığı.** 35 şarkının 33'ü tek grup. Tür sapması diye bir şey yok — sapanlar aynı grubun farklı tarzdaki parçaları.

En uyumsuz: *Hokus Pokus* (hip-hop) ve *Bir Dünyanın İki Ucunda - Akustik* (pop) — ikisi de grup dışı/farklı formatta. Sadece 2 sapan var; 10 tane listelenecek kadar uyumsuzluk yok.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| Benimle Kayboldun | 5 | %5 | %14 | Elyas & Taha | melankoli |
| bi'bar çıkışı | 3 | %3 | %9 | Elyas & Taha | Türkçe alt. |

**Çok düşük çakışma** — 4.095 dinlemelik bir liste kitaplığın geri kalanına neredeyse hiç sızmıyor.

### 10. Kimlik Cümlesi
> "Elyas & Taha'nın tüm diskografisini akşam üstü tek nefeste dinlemek için kurulmuş sanatçı arşivi."

### 11. Güçlü Yanlar
**Skip %7** ve **%94 tek sanatçı** — kitaplığın en saf, en tutarlı listesi. 3.825 dinlemeyle Elyas & Taha buranın mutlak sahibi. Bir sanatçıya duyulan bağlılığın tam kaydı.

### 12. Sorunlar
- **Tazelik %3** — son 6 ayda 59 dinleme. Donmuş.
- İsim ("Saye") içerikle ilişkisi belirsiz — sanatçı adı değil, şarkı adı değil. *Efendim'e soru: bu isim neye referans?*
- Sanatçı arşivi olduğu için Spotify'ın kendi "sanatçı sayfası" ile işlevi çakışıyor.

### 13. Öneriler
**🗃 Arşive kaldır** (birincil) — 3 yıllık bir bağlılığın kaydı, ama artık aktif değil. Rosso'da "Elyas & Taha dönemi" olarak sunulmalı.
**Not:** Silinmemeli. Skip %7 ve 4.095 dinleme, bunun ne kadar önemli olduğunu gösteriyor.

### 14. Puanlama
İsim **5**/10 (anlamı belirsiz) · İç Tutarlılık **10**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **4**/10 · Kimlik **8**/10 · Gereklilik **6**/10 → **Genel 70/100**

### 15. Son Karar
**🗃 Arşive Kaldır**

Kitaplığın en saf listesi: 35 şarkının 33'ü tek grup, skip oranı %7 ile neredeyse sıfır. 4.095 dinleme bir sanatçıya duyulan gerçek bağlılığın kaydı. Ama tazelik %3 — son 6 ayda 59 dinleme kalmış. Bu bir dönemin kapanmış hâli; arşiv olarak sunulursa değerini korur, canlı liste sanılırsa kitaplığı yanıltır.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** **Tek sanatçılı olma.** Kitaplıkta bir grubun diskografisini toplu tutan başka liste yok (`now I'm become the death` tek albüm ama film müziği). Ayrıca skip %7 ile en düşük ikinci.

**Silinirse oluşan boşluk:** Elyas & Taha'nın 3.825 dinlemesi dağılır — `Benimle Kayboldun` (903) ve `bi'bar çıkışı` (441) parça taşır ama diskografi bütünlüğü kaybolur.

**Kimlik gücü: GÜÇLÜ.** Ancak kimliği *müzikal* değil *arşivsel* — bu yüzden arşive uygun.

---

## 8. Grace's Secret

### 1. Kimlik
Ad: **Grace's Secret** · 2026-07-02 → 2026-07-30 · 37 şarkı · **114 dakika** · Ortalama şarkı: 3 dk 09 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **3.669** · Son 30 gün: 34 · Son 6 ay: 498 · Son 1 yıl: 793 · **Tazelik %22** · Son dinlenme: 2026-07-30 · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Madrigal (3), Batuhan Kordel (3), Mavi Gri (2), Dolu Kadehi Ters Tut (2), Mavi (2), Selin (2)
En çok dinlenen: **Madrigal (472)**, Mavi (400), Mavi Gri (329), Motive (227), Dolu Kadehi Ters Tut (220)
Tek şarkılık: **23 / 29 sanatçı**
Omurga: Zayıf — hiçbir sanatçı 3 şarkıyı geçmiyor

### 4. Tür Analizi
pop %38 · alternatif %20 · rock %13 · hip-hop %9 · elektronik %6 · 15 tür çeşidi

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %83 · Skip %18 · Shuffle %87 · Ort. süre 189 sn

### 6. Atmosfer
`melankolik` · `romantik` · `yaz` · `şehir`

### 7. Dinleme Bağlamı
Gece %5 · **Sabah %33** · Öğle %33 · Akşam %29 · Hafta sonu %27 · **Yaz %38** · Kış %21 · Araba kesişimi: 12

### 8. İç Tutarlılık
**Orta.** pop %38 tepe var ama 29 sanatçının 23'ü tek şarkılık — bir *seçki* değil bir *derleme*.

En uyumsuz 10: *I Wanna Be Yours* (rock/Arctic Monkeys) · *umakemenotwannadie* (rock) · *I'm Bad At Life* (rock) · *Cinderella* (trap) · *İHTİRAS* (r&b) · *HANIMEFENDİ* (hip-hop) · *bi'tanem* (hip-hop) · *gözlerindeki ay* (hip-hop) · *Sex, Drugs, Etc.* (alternatif) · *Ve Ben* (rock)

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Summer Hits** | **17** | %24 | **%46** | Madrigal, Mavi Gri | yaz/melankoli |
| **Benimle Kayboldun** | 15 | %18 | **%41** | Madrigal, Mavi | melankoli |
| **Araba** | 15 | %20 | **%41** | Madrigal, Mavi | yol |
| Sarıyo | 7 | %9 | %19 | Madrigal | Türkçe alt. |
| bi'bar çıkışı | 6 | %7 | %16 | Madrigal | Türkçe alt. |
| Hope | 4 | %9 | %31 | — | umut |
| TrapSoul | 3 | %3 | %8 | Mavi | melankoli |
| Türkçe Pop | 3 | %3 | %8 | — | Türkçe pop |

**Kitaplığın en çakışan listesi.** Üç ayrı listeyle %41+ örtüşüyor. 37 şarkısının neredeyse tamamı başka yerlerde de var.

### 10. Kimlik Cümlesi
> "Yaz sabahlarına ait Türkçe melankoli derlemesi — ama içeriğinin çoğu başka üç listede zaten var."

### 11. Güçlü Yanlar
3.669 dinleme, %22 tazelik — canlı. Yaz imzası (%38) belirgin. Sıfır ölü şarkı.

### 12. Sorunlar
- **En ciddi sorun: çakışma.** Summer Hits %46, Benimle Kayboldun %41, Araba %41. Bu liste kendi başına bir şey söylemiyor.
- **Omurga yok:** 29 sanatçının 23'ü tek şarkılık.
- İsim içerikle bağlantısız — "Grace's Secret" neye referans belirsiz. *Efendim'e soru.*

### 13. Öneriler
**🔀 Birleştir** (birincil) — `Summer Hits` ile birleştirilmeli. Ortak 17 şarkı, ortak yaz imzası (%38 vs %50), ortak sabah bağlamı (%33 vs %36), ortak omurga (Madrigal, Mavi Gri).
**Alternatif:** Ayrı kalacaksa **ayırt edici bir şey kazanmalı** — şu an üç listenin gölgesi.

### 14. Puanlama
İsim **4**/10 · İç Tutarlılık **6**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **7**/10 · Kimlik **3**/10 · Gereklilik **3**/10 → **Genel 50/100**

### 15. Son Karar
**🔀 Birleştir**

3.669 dinleme ile canlı bir liste ama kendi başına bir şey söylemiyor. Summer Hits ile %46, Benimle Kayboldun ve Araba ile %41 örtüşüyor — 37 şarkısının çoğu zaten başka üç listede var. Omurgası da yok: 29 sanatçının 23'ü tek şarkılık. Summer Hits'e birleştirilmeli; yaz imzası, sabah bağlamı ve omurga sanatçıları aynı. Ayrı kalması için önce ayırt edici bir kimlik kazanması gerekir.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Bulunamadı. Batuhan Kordel (3 şarkı) dışında hiçbir sanatçı burada zirve yapmıyor; Madrigal `Benimle Kayboldun`da, Mavi Gri `Summer Hits`te daha güçlü.

**Silinirse oluşan boşluk:** **Yok.** 37 şarkının 17'si Summer Hits'te, 15'i Benimle Kayboldun'da, 15'i Araba'da zaten mevcut.

**Kimlik gücü: ÇOK ZAYIF.** DNA sorusuna cevap verilemiyor — birleştirme kararının kanıtı.

---

## 9. bi'bar çıkışı

### 1. Kimlik
Ad: **bi'bar çıkışı** · 2026-07-02 → 2026-07-30 · 59 şarkı · **221 dakika** · Ortalama şarkı: 3 dk 57 sn (uzun) · Açıklama yok

### 2. Dinleme Analizi
Toplam **3.523** · Son 30 gün: 75 · Son 6 ay: 189 · Son 1 yıl: 299 · **Tazelik %8** · Son dinlenme: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 1 (*505* — Arctic Monkeys)

### 3. Sanatçı Analizi
En fazla şarkı: Adamlar (9), Skapova (9), Mavi Gri (5), Madrigal (4), Yüzyüzeyken Konuşuruz (4), Dolu Kadehi Ters Tut (3)
En çok dinlenen: **Madrigal (621)**, Skapova (614), Elyas & Taha (441), Adamlar (429), Mavi Gri (267)
Tek şarkılık: **12 / 23 sanatçı** — düşük dağınıklık
Omurga: Adamlar + Skapova + Madrigal — güçlü

### 4. Tür Analizi
**alternatif %33 · pop %31 · rock %21** · yalnız 9 tür çeşidi
**Baskın karakter:** Türkçe alternatif rock — "meyhane rock" damarı

Tür çeşidi 9 ile kitaplığın **en odaklı listelerinden biri** (ortalama 12-16).

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %79 · Skip %19 · Shuffle %84 · **Ort. süre 237 sn (uzun)**

En uzun ortalama şarkı süresine sahip listelerden. Uzun, sözlü, hikâyeli parçalar.

### 6. Atmosfer
`melankolik` · `nostaljik` · `gece` · `isyan` · `şehir` · `yalnız`

Adı her şeyi söylüyor: bardan çıkmışsın, gece, yürüyorsun. Adamlar ve Yüzyüzeyken Konuşuruz'un ironik hüznü + Skapova'nın ağırlığı. **Gece %10, akşam %36** — atmosfer ile davranış birbirini doğruluyor.

### 7. Dinleme Bağlamı
**Gece %10** · Sabah %26 · Öğle %28 · **Akşam %36** · Hafta sonu %29 · Yaz %22 · **Kış %31** · Araba kesişimi: 0

**Akşam + gece + kış.** Arabada hiç çalınmamış — yürüme/ev müziği. İsim ile bağlam tam örtüşüyor.

### 8. İç Tutarlılık
**Güçlü.** 9 tür çeşidi (kitaplık ortalaması 12-16), alternatif+pop+rock = %85. Sapanlar aynı dünyanın içinde.

En uyumsuz 10: *505* (Arctic Monkeys — hiç dinlenmemiş) · *We Could Be The Same - Istanbul* (rock) · *Dibine Kadar* (rock) · *Delilik* (rock) · *Rüyalarda Buruşmuşum* (rock) · *Kafam Senden Bile Güzel* (rock) · *Hepsi Senin Yüzünden* (rock) · *E Tabi* (rock) · *Ve Ben* (rock) · *Acının İlacı* (rock)

Neden: bunlar aslında listeye *ait* — sadece tür etiketleri "rock" olarak farklı. **Gerçek uyumsuz tek parça: *505* (Arctic Monkeys)** — İngilizce, hiç dinlenmemiş, listeye yanlışlıkla girmiş görünüyor.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Benimle Kayboldun** | **21** | %21 | **%36** | Madrigal, Adamlar, Elyas & Taha | melankolik/Türkçe alt. |
| Sarıyo | 9 | %9 | %20 | Adamlar, Madrigal | Türkçe alt. |
| Araba | 7 | %7 | %13 | Madrigal, Adamlar | Türkçe alt. |
| Grace's Secret | 6 | %7 | %16 | Madrigal | melankoli |
| Summer Hits | 5 | %5 | %10 | Madrigal | Türkçe alt. |
| İstanbul | 3 | %4 | %13 | Madrigal | şehir/gece |
| Saye | 3 | %3 | %9 | Elyas & Taha | hüzün |

### 10. Kimlik Cümlesi
> "Kış gecesi bardan çıkıp yürürken dinlenen Türkçe alternatif rock — ironi ile hüznün aynı anda taşındığı liste."

### 11. Güçlü Yanlar
**İsim–içerik–bağlam üçlüsü tam uyumlu** — 39 liste içinde bunu başaran az sayıda listeden. 9 tür çeşidiyle en odaklı listelerden. Adamlar (429) ve Skapova (614) burada zirve yapıyor. Uzun şarkılar + yüksek tamamlanma = gerçek dinleme. Bugün çalınmış.

### 12. Sorunlar
- **Benimle Kayboldun ile 21 ortak şarkı (%36)** — en büyük risk.
- *505* hiç dinlenmemiş, listeye ait değil.
- Tazelik %8 — yavaşlıyor.

### 13. Öneriler
**✅ Olduğu gibi kalsın** (birincil).
**Küçük müdahale:** *505* çıkarılmalı (hiç dinlenmemiş, dil ve doku olarak dışarıda).
**`Benimle Kayboldun` ile birleştirilmemeli** — %36 örtüşmeye rağmen saat imzaları farklı: bu liste akşam/gece (%36/%10) ve kış (%31); diğeri gün boyu dengeli ve yaz (%31). **Aynı şarkılar farklı anlara hizmet ediyor** — bu, iki listenin de var olma gerekçesi.

### 14. Puanlama
İsim **10**/10 · İç Tutarlılık **9**/10 · Atmosfer **10**/10 · Tekrar Dinlenebilirlik **6**/10 · Kimlik **9**/10 · Gereklilik **8**/10 → **Genel 87/100**

### 15. Son Karar
**✅ Koru**

Kitaplığın en iyi adlandırılmış listesi: "bi'bar çıkışı" ne vaat ediyorsa veri onu doğruluyor — akşam %36, gece %10, kış %31, arabada sıfır. 9 tür çeşidiyle en odaklı listelerden biri ve Adamlar, Skapova burada zirve yapıyor. Benimle Kayboldun ile %36 örtüşse de birleştirilmemeli; o gün boyu ve yaz listesi, bu akşam ve kış listesi. Yalnızca hiç dinlenmemiş *505* çıkarılmalı.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Adamlar (429) ve Skapova (614) burada zirve yapıyor. Daha önemlisi: **"meyhane rock" alt türünün tek adresi** — Yüzyüzeyken Konuşuruz + Adamlar + Dolu Kadehi Ters Tut kombinasyonu başka listede yok. Ayrıca kış imzası (%31) en yüksek üçüncü.

**Silinirse oluşan boşluk:** Kış gecesi/yürüyüş bağlamı tamamen kaybolur. `Benimle Kayboldun` 21 şarkı taşır ama o gün boyu ve yaz listesi — gece ironisini taşımaz.

**Kimlik gücü: ÇOK GÜÇLÜ.**

---

## 10. Sarıyo

### 1. Kimlik
Ad: **Sarıyo** · 2026-07-02 → 2026-07-03 · 46 şarkı · **154 dakika** · Ortalama şarkı: 3 dk 26 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **3.174** · Son 30 gün: 13 · Son 6 ay: 217 · Son 1 yıl: 403 · **Tazelik %13** · Son dinlenme: 2026-07-30 · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Adamlar (8), Ati242 (6), 163 (2), Dolu Kadehi Ters Tut (2), Madrigal (2), Şehinşah (2)
En çok dinlenen: **Ati242 (532)**, Adamlar (301), Madrigal (294), Mavi (197), Motive (176)
Tek şarkılık: **24 / 30 sanatçı**
Omurga: Adamlar + Ati242 — ama ikisi çok farklı türde (alternatif rock vs rap)

### 4. Tür Analizi
alternatif %25 · pop %23 · **hip-hop %23** · rock %11 · indie rock %6 · 12 tür çeşidi
**Baskın karakter:** Üç türün eşit ağırlıkta olduğu karışım — net bir merkez yok

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %81 · Skip %19 · Shuffle %84 · Ort. süre 206 sn

### 6. Atmosfer
`enerjik` · `nostaljik` · `şehir` · `isyan` · `yaz`

Ad muhtemelen "sarıyor" (etkiliyor/hoşuma gidiyor) anlamında argo. Liste de öyle davranıyor — tür gözetmeksizin "iyi gelen" şarkılar.

### 7. Dinleme Bağlamı
Gece %5 · **Sabah %32** · **Öğle %37** · Akşam %26 · Hafta sonu %27 · Yaz %26 · Kış %25 · Araba kesişimi: 1

Gündüz listesi. Mevsim ayrımı yok.

### 8. İç Tutarlılık
**Zayıf.** Üç tür (%25/%23/%23) neredeyse eşit — hiçbiri hakim değil. 30 sanatçının 24'ü tek şarkılık. Baskın türden sapan 45 şarkı — **listenin neredeyse tamamı.**

En uyumsuz 10: *The Real Slim Shady* (Eminem) · *La Isla Bonita* (Madonna) · *Espresso* (Sabrina Carpenter) · *ZITTI E BUONI* (Måneskin) · *Why'd You Only Call Me When You're High?* (Arctic Monkeys) · *Softcore* (indie pop) · *WOW* (hip-hop) · *KYOTO/GEISHA* (trap) · *La Vida Loca* (hip-hop) · *Spoilin' for a Fight* (AC/DC)

Neden: liste bir *atmosfer* değil bir *beğeni kovası*. Eminem, Madonna, Måneskin, AC/DC ve Adamlar aynı listede — ortak nokta yalnızca "hoşuma gitti".

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Araba** | 12 | %14 | %26 | Madrigal, Adamlar | Türkçe karışım |
| bi'bar çıkışı | 9 | %9 | %20 | Adamlar, Madrigal | Türkçe alt. |
| Grace's Secret | 7 | %9 | %19 | Madrigal | Türkçe alt. |
| Bilemiyorum Altan | 5 | %6 | %13 | 163 | Türkçe alt. |
| Benimle Kayboldun | 5 | %5 | %11 | Adamlar | Türkçe alt. |
| Summer Hits | 5 | %5 | %11 | Madrigal | yaz |
| Hope | 4 | %7 | %31 | — | umut |

### 10. Kimlik Cümlesi
> "Tür tanımayan bir beğeni kovası — gündüz çalınan, 'iyi gelen' her şeyin toplandığı liste."

### 11. Güçlü Yanlar
3.174 dinleme, sıfır ölü şarkı. Ati242 (532) burada zirve yapıyor. Bir tür listesi olmadığı için sürpriz kapasitesi yüksek — shuffle'da beklenmedik şeyler çıkıyor.

### 12. Sorunlar
- **İç tutarlılık en zayıf üçlüden:** 3 tür eşit, 45 sapan şarkı, 24 tek şarkılık sanatçı.
- İsim içeriği tarif etmiyor (ama bir *niyeti* tarif ediyor).
- Tazelik %13 — yavaşlıyor.

### 13. Öneriler
**🔧 İçerik temizliği** (birincil) — yabancı pop/rock kanadı (Madonna, Sabrina Carpenter, Måneskin, AC/DC, Eminem) ayrılırsa geriye tutarlı bir Türkçe alternatif+rap listesi kalır.
**Alternatif — ✂ böl:** `Sarıyo / Türkçe` ve `Sarıyo / yabancı`.
**Not:** Bu listenin "kova" niteliği bir kusur olmayabilir — eğer Efendim bunu bilinçli bir *keşif havuzu* olarak kullanıyorsa korunmalı. *Efendim'e soru.*

### 14. Puanlama
İsim **6**/10 · İç Tutarlılık **3**/10 · Atmosfer **5**/10 · Tekrar Dinlenebilirlik **7**/10 · Kimlik **5**/10 · Gereklilik **6**/10 → **Genel 53/100**

### 15. Son Karar
**🔧 Yeniden Düzenle**

3.174 dinlemeyle canlı ama iç tutarlılığı kitaplığın en zayıflarından: alternatif %25, pop %23, hip-hop %23 — hiçbiri hakim değil, 30 sanatçının 24'ü tek şarkılık. Eminem, Madonna, Måneskin ve Adamlar aynı listede; ortak nokta yalnızca "hoşuma gitti". Yabancı pop/rock kanadı ayrılırsa geriye tutarlı bir Türkçe liste kalır. Ancak bu dağınıklık bilinçli bir keşif havuzuysa korunmalı — bu, veriden çıkarılamayacak bir soru.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Ati242 (532) burada zirve yapıyor. Daha önemlisi **tür tanımama** — kitaplıkta üç türün eşit ağırlıkta olduğu tek liste. Bu bir kusur *ya da* bir özellik olabilir.

**Silinirse oluşan boşluk:** Ati242 evsiz kalır. "Sürpriz/keşif" işlevi kaybolur — diğer 38 listenin hepsi bir türe ya da atmosfere bağlı.

**Kimlik gücü: ORTA.** Kimliği "kimliksizlik" — bu paradoks çözülmeden karar netleşmez.

---

## 11. 4:am

### 1. Kimlik
Ad: **4:am** · 2026-07-02 → 2026-07-30 · 29 şarkı · **102 dakika** · Ortalama şarkı: 3 dk 31 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **2.947** · Son 30 gün: 46 · Son 6 ay: 269 · Son 1 yıl: 418 · **Tazelik %14** · Son dinlenme: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Mavi (3), Dolu Kadehi Ters Tut (3), Aspova (3), Skapova (2), Mavi Gri (2), Chef Bi (1)
En çok dinlenen: **Mavi Gri (414)**, Mavi (357), Chef Bi (281), Aspova (278), Dolu Kadehi Ters Tut (257)
Tek şarkılık: **16 / 21 sanatçı**
Omurga: Zayıf-orta

### 4. Tür Analizi
pop %30 · hip-hop %25 · rock %10 · elektronik %10 · r&b %10 · alternatif %6 · 12 tür çeşidi

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma **%85** · Skip %15 · Shuffle %83 · Ort. süre 212 sn

Yüksek tamamlanma + düşük skip — şarkılar gerçekten dinleniyor.

### 6. Atmosfer
`gece` (iddia) · `melankolik` · `yalnız` · `şehir` · `romantik`

⚠ Adın vaat ettiği "sabaha karşı 4" atmosferi **içerikte var ama davranışta yok.**

### 7. Dinleme Bağlamı
**Gece %8** · Sabah %30 · Öğle %28 · **Akşam %35** · Hafta sonu %28 · Yaz %17 · **Kış %29** · Araba kesişimi: 11

⚠ **Kritik bulgu:** Adı "4:am" ama gece oranı **%8**. Kitaplık ortalaması ~%6, yani neredeyse fark yok. Gerçek gece listeleri: `study` %18, `Chill` %11, `bi'bar çıkışı` %10, `Valhalla` %10, `Saye` %10, `Atmosphere` %10. **`4:am` bu sıralamada 7. sırada.**

Liste aslında **akşam (%35) ve kış (%29)** listesi.

### 8. İç Tutarlılık
**Orta.** pop %30 + hip-hop %25 — iki merkezli. 18 sapan şarkı listenin yarısından fazlası.

En uyumsuz 10: *Nightcall* (Kavinsky — synthwave) · *Sign of the Times* (funk) · *Rainy Day* (reggae) · *Slide (Remix)* (r&b/Pop Smoke) · *You Look Lonely I Can Fix That* (elektronik) · *Goodbye* (elektronik) · *Duş* (rock) · *Hepsi Senin Yüzünden* (rock) · *Yalnız Başıma* (rock) · *POP* (hip-hop)

Neden: liste Türkçe melankoli merkezli ama synthwave (Nightcall), reggae (Rainy Day), Amerikan r&b (Pop Smoke) ve funk (Harry Styles) parçaları farklı dünyalardan.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Tragedy** | 4 | %9 | %22 | — | hüzün |
| Benimle Kayboldun | 5 | %6 | %17 | Mavi Gri | melankoli |
| TrapSoul | 5 | %5 | %17 | Chef Bi, Mavi | gece/melankoli |

**Düşük çakışma** — içerik olarak kendi alanında.

### 10. Kimlik Cümlesi
> "Adı sabaha karşı dörtü söyleyen ama gerçekte kış akşamlarına ait olan Türkçe melankoli seçkisi."

### 11. Güçlü Yanlar
Tamamlanma %85 — yüksek. Bugün çalınmış. 2.947 dinleme, sıfır ölü şarkı. Düşük çakışma (içerik özgün). Mavi Gri ve Aspova burada güçlü.

### 12. Sorunlar
- **İsim–davranış uyuşmazlığı:** "4:am" ama gece %8. Gerçek gece listesi `study`.
- 21 sanatçının 16'sı tek şarkılık — omurga zayıf.
- 4 yabancı parça (Kavinsky, Harry Styles, Pop Smoke, reggae) atmosferi deliyor.

### 13. Öneriler
**🔧 Yeniden adlandır** (birincil) — ad bir vaat veriyor ve tutmuyor. Veri "kış akşamı" diyor.
**Alternatif — içeriği ada uydur:** Gerçekten bir gece listesi isteniyorsa, 00-05 arasında en çok çalınan şarkılardan yeniden kurulmalı. O şarkılar ölçüldü: **Aspova** (gece yoğunluğu %21 *Nefes Alamam*, %19 *Sağanak*, %18 *Gitmem Gerek*), April Rain *Leave Me No Light* (%18). Bunlar zaten kısmen listede — çekirdek var, etrafı yanlış.
**Küçük müdahale:** 4 yabancı parça çıkarılmalı.

### 14. Puanlama
İsim **4**/10 (güzel ad, yanlış vaat) · İç Tutarlılık **6**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **8**/10 · Kimlik **6**/10 · Gereklilik **7**/10 → **Genel 63/100**

### 15. Son Karar
**🔧 Yeniden Düzenle**

Güzel bir isim ama tutmayan bir vaat: "4:am" diyor, gece oranı %8 — kitaplık ortalamasıyla neredeyse aynı. Gerçek gece listesi `study` (%18). Liste aslında kış akşamlarına ait (%35 akşam, %29 kış). İki yol var: ad davranışa uydurulur, ya da içerik gerçek gece dinlemesinden yeniden kurulur — Aspova'nın gece yoğunluğu yüksek parçaları (%18-21) zaten çekirdekte var. İçerik kalitesi iyi (tamamlanma %85, sıfır ölü şarkı), sorun yalnızca çerçeve.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** Düşük çakışma (%22 en yüksek) — içerik gerçekten özgün. Mavi Gri (414) ve Aspova (278) kombinasyonu burada.

**Silinirse oluşan boşluk:** Orta. 29 şarkının çoğu başka listede yok, ama taşıdığı *atmosfer* `Benimle Kayboldun` ve `TrapSoul` tarafından kısmen karşılanıyor. Asıl kayıp **isim** olur — kitaplıkta "gece" iddiası taşıyan tek liste bu, iddia yanlış olsa bile.

**Kimlik gücü: ORTA.** İçerik özgün ama çerçeve yanlış — düzeltilirse GÜÇLÜ olur.

---

## 12. İstanbul

### 1. Kimlik
Ad: **İ𝒔𝒕𝒂𝒏𝒃𝒖𝒍** (süslü unicode) · 2026-07-02 → 2026-07-26 · 23 şarkı · **68 dakika** · Ortalama şarkı: 3 dk 15 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **2.540** · Son 30 gün: 6 · Son 6 ay: 69 · Son 1 yıl: 113 · **Tazelik %4** · Son dinlenme: 2026-07-29 · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Madrigal (3), Cem Karaca (3), Sera Savaş (2), Aspova (2), Ravend (2), Ezgi Erdoğan (1)
En çok dinlenen: **Madrigal (529)**, Chef Bi (281), Mavi Gri (271), Kiofly (246), Sera Savaş (209)
Tek şarkılık: **11 / 16 sanatçı**
Omurga: Madrigal + Cem Karaca — iki kuşak

### 4. Tür Analizi
alternatif %27 · hip-hop %25 · pop %19 · rock %9 · indie pop %8 · r&b %6 · 10 tür çeşidi

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma **%85** · Skip %17 · Shuffle %82 · Ort. süre 195 sn

**Şarkı başına 110 dinleme** — kitaplığın en yoğun ikinci listesi (Saye 117'den sonra). 23 şarkı, 2.540 dinleme.

### 6. Atmosfer
`şehir` · `nostaljik` · `melankolik` · `gece` · `yalnız`

Bir şehre yazılmış mektup. Cem Karaca'dan Aspova'ya iki kuşak aynı şehri anlatıyor.

### 7. Dinleme Bağlamı
**Gece %9** · Sabah %29 · Öğle %29 · **Akşam %33** · Hafta sonu %28 · Yaz %21 · Kış %19 · Araba kesişimi: 0

Akşam/gece listesi, mevsimsiz. Arabada hiç çalınmamış — yürüyüş/ev müziği.

### 8. İç Tutarlılık
**Orta-güçlü.** Tema (şehir) türden daha güçlü bir bağ kuruyor: alternatif %27 + hip-hop %25 iki merkez ama ikisi de aynı şehri anlatıyor.

En uyumsuz 10: *Bu Son Olsun* (rock/Cem Karaca) · *Değmesinler Keyfime* (rock) · *Ceviz Ağacı* (pop) · *Göklerde Süzülürken* (pop) · *Islak Islak* (pop) · *eylülü 10 geçe* (pop) · *HeartVroken* (r&b) · *niye ben?* (hip-hop) · *Masal Kanunu* (pop) · *Düşüyorum Tekrar* (hip-hop)

Neden: bu parçalar İstanbul'a değil, genel bir hüzne ait. Tema listesi olduğu için tür sapması değil, **konu sapması** asıl sorun.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| Benimle Kayboldun | 5 | %6 | %22 | Madrigal | melankoli/şehir |
| Anadolu Rock | 3 | %8 | %18 | Cem Karaca | nostalji |
| TrapSoul | 4 | %4 | %17 | Chef Bi, Kiofly | şehir/hüzün |
| Araba | 3 | %4 | %13 | Madrigal | şehir |
| bi'bar çıkışı | 3 | %4 | %13 | Madrigal | gece/şehir |

### 10. Kimlik Cümlesi
> "Cem Karaca'dan Aspova'ya iki kuşağın aynı şehri anlattığı, akşamüstü dinlenen İstanbul mektubu."

### 11. Güçlü Yanlar
**Şarkı başına 110 dinleme** — inanılmaz yoğunluk. 23 şarkıyla 2.540 dinleme demek, her parçanın gerçekten seçilmiş olması demek. Tamamlanma %85. Cem Karaca + Madrigal + Aspova kuşak köprüsü kitaplıkta eşsiz. **Tema listesi olarak kurulmuş tek liste** — tür değil, konu.

### 12. Sorunlar
- **Tazelik %4** — son 6 ayda 69 dinleme. Donmuş.
- 10 parça temaya ait değil (genel hüzün şarkıları).
- Süslü unicode ad (İ𝒔𝒕𝒂𝒏𝒃𝒖𝒍) arama/sıralamada sorun çıkarabilir.
- 23 şarkı — tema için biraz küçük.

### 13. Öneriler
**✅ Olduğu gibi kalsın** (birincil) — kimliği çok net, kitaplıkta benzeri yok.
**Küçük müdahale:** Temaya ait olmayan 10 parça çıkarılıp yerine gerçekten İstanbul anlatan parçalar eklenebilir. 23 → 30-35 arası ideal.
**Unicode ad** düz metne çevrilebilir (İstanbul) — işlevsel iyileştirme.

### 14. Puanlama
İsim **9**/10 · İç Tutarlılık **7**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **5**/10 · Kimlik **10**/10 · Gereklilik **9**/10 → **Genel 82/100**

### 15. Son Karar
**✅ Koru**

Kitaplığın tek tema listesi — tür değil, konu üzerine kurulmuş. Şarkı başına 110 dinlemeyle en yoğun ikinci liste; 23 parçanın her biri gerçekten seçilmiş. Cem Karaca'dan Aspova'ya uzanan kuşak köprüsü başka hiçbir listede yok. Tazelik %4 ile donmuş olsa da kimliği o kadar net ki arşive değil kitaplıkta kalmalı. Temaya ait olmayan 10 parça çıkarılıp yerine gerçek İstanbul şarkıları eklenirse canlanabilir.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** **Tema/konu üzerine kurulmuş tek liste.** Diğer 38'i tür, bağlam ya da ruh hâli; bu bir *yer*. Ayrıca Cem Karaca (1970'ler) ile Aspova/Chef Bi (2020'ler) arasında kurduğu kuşak köprüsü kitaplıkta eşsiz.

**Silinirse oluşan boşluk:** Şehir teması tamamen kaybolur. Kuşak köprüsü kırılır — `Anadolu Rock` Cem Karaca'yı taşır ama modern tarafı yok; `TrapSoul` modern tarafı taşır ama nostaljiyi yok.

**Kimlik gücü: ÇOK GÜÇLÜ.** Kitaplıktaki en özgün kavram.

---

## 13. explicit content

### 1. Kimlik
Ad: **explicit content** · 2026-07-02 → 2026-07-30 · 91 şarkı · **267 dakika** · Ortalama şarkı: 3 dk 02 sn · Açıklama yok

### 2. Dinleme Analizi
Toplam **2.407** · **Son 30 gün: 0** · Son 6 ay: 11 · Son 1 yıl: 78 · **Tazelik %3** · Son dinlenme: 2026-07-02 · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: **Pop Smoke (26)**, Polo G (6), Jack Harlow (5), 6LACK (4), Juice WRLD (3), Drake (2)
En çok dinlenen: **Pop Smoke (1.034)**, 6LACK (294), Jack Harlow (207), Polo G (144), Big Sean (68)
Tek şarkılık: **33 / 45 sanatçı**
Omurga: Pop Smoke tek başına listenin %29'u

### 4. Tür Analizi
**hip-hop %53 · trap %18** · pop %11 · drill %8 · r&b %6 · 11 tür çeşidi
**Baskın karakter:** 2019-2021 Amerikan drill/trap dalgası

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %79 · **Skip %9 (çok düşük)** · Shuffle %88 · Ort. süre 182 sn

Skip %9 — kitaplığın en düşük üçüncüsü. Liste çalıştığında hiç müdahale edilmiyor.

### 6. Atmosfer
`enerjik` · `karanlık` · `şehir` · `isyan` · `seksi`

Pop Smoke'un Brooklyn drill'i merkezde. 2020'nin sesi — ve o yılın kapanışı.

### 7. Dinleme Bağlamı
Gece %5 · Sabah %17 · **Öğle %49** · Akşam %30 · Hafta sonu %31 · Yaz %14 · **Kış %46 (rekor)** · Araba kesişimi: 0

**Kitaplığın en keskin kış imzası: %46 kış / %14 yaz.** Bu, listenin 2020-2021 kışlarında yoğun dinlendiğini gösteriyor — mevsimsel değil, **dönemsel** bir imza.

### 8. İç Tutarlılık
**Güçlü.** hip-hop %53 + trap %18 + drill %8 = %79 tek ailede. 33 tek şarkılık sanatçı var ama hepsi aynı sahneden.

En uyumsuz 10: *Spicy (feat. Post Malone)* (r&b) · *PRBLMS* (r&b) · *Perkys Calling* (r&b) · *Luving U* (r&b) · *Rules* (r&b) · *Wishing Well* (pop) · *Never Know* (pop) · *21* (pop) · *War* (pop) · *Only Gang (feat. 42 Dugg)* (pop)

Neden: 6LACK'in melodik r&b'si drill'in agresyonuna ters. Ama bu sapma **kasıtlı görünüyor** — sert parçalar arasında nefes alanları.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| Underground | 3 | %2 | %4 | Pop Smoke | karanlık rap |

**Neredeyse sıfır çakışma.** 91 şarkılık bir liste kitaplığın geri kalanına hiç değmiyor — tam bir ada.

### 10. Kimlik Cümlesi
> "2020-2021 kışlarının Brooklyn drill dalgası — Pop Smoke'un anısına kurulmuş, artık hiç açılmayan arşiv."

### 11. Güçlü Yanlar
Skip %9 ile kitaplığın en az müdahale edilen listelerinden. Pop Smoke 1.034 dinlemeyle buranın sahibi. Tür saflığı %79. Bir dönemin (2020-2021) ve bir sanatçının tam kaydı. Kış imzası %46 ile rekor.

### 12. Sorunlar
- **Son 30 günde 0 dinleme, son 6 ayda 11.** Kitaplığın en ölü büyük listesi.
- **91 şarkı, 33'ü tek şarkılık sanatçı** — Pop Smoke dışında derinlik yok.
- Ad içeriği tarif etmiyor ("explicit content" bir Spotify etiketi, bir tür değil).

### 13. Öneriler
**🗃 Arşive kaldır** (birincil) — açık bir dönem kaydı. Son 6 ayda 11 dinleme, canlı liste sayılamaz.
**Yeniden adlandırma değerli olur:** "explicit content" hiçbir şey söylemiyor. "Pop Smoke Kışı" ya da "2020 Drill" içeriği doğru tarif eder.
**Silinmemeli:** Pop Smoke'un 1.034 dinlemesi ve %46 kış imzası gerçek bir dönemi işaretliyor.

### 14. Puanlama
İsim **3**/10 · İç Tutarlılık **8**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **2**/10 · Kimlik **7**/10 · Gereklilik **6**/10 → **Genel 57/100**

### 15. Son Karar
**🗃 Arşive Kaldır**

Son 30 günde sıfır, son 6 ayda 11 dinleme — kitaplığın en ölü büyük listesi. Ama teknik olarak güçlü: skip %9, tür saflığı %79, Pop Smoke 1.034 dinlemeyle net bir omurga. Kış imzası %46 ile rekor kırıyor, ki bu mevsimsel değil dönemsel: 2020-2021 kışları. Bu bir arşiv, canlı liste değil. Arşive alınırken adı da değişmeli — "explicit content" bir Spotify etiketi, içeriği hiç anlatmıyor.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** **Kitaplığın tek Amerikan drill/trap listesi.** Pop Smoke (1.034), 6LACK (294), Jack Harlow (207), Polo G (144) — dördü de yalnız burada. Ayrıca en keskin kış imzası (%46).

**Silinirse oluşan boşluk:** 2019-2021 Amerikan rap sahnesinin tamamı kaybolur. `Underground` yalnız 3 şarkı taşıyor ve o farklı bir alt tür (BONES, Night Lovell — karanlık/lo-fi rap).

**Kimlik gücü: GÜÇLÜ.** Ama kimliği tamamen geçmişte.

---

## 14. Türkçe Pop

### 1. Kimlik
Ad: **Türkçe Pop** · 2026-07-02 → 2026-07-25 · 62 şarkı · **236 dakika** · Ortalama şarkı: 3 dk 56 sn (uzun) · Açıklama yok

### 2. Dinleme Analizi
Toplam **2.199** · Son 30 gün: 91 · Son 6 ay: 840 · Son 1 yıl: **1.535** · **Tazelik %70** · Son dinlenme: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

### 3. Sanatçı Analizi
En fazla şarkı: Bengü (7), Murat Dalkılıç (5), Kenan Doğulu (5), Göksel (5), Hande Yener (4), Sertab Erener (3)
En çok dinlenen: **Bengü (489)**, Kenan Doğulu (291), Mabel Matiz (231), Murat Dalkılıç (162), Mavi Gri (144)
Tek şarkılık: **19 / 31 sanatçı**
Omurga: Bengü + Kenan Doğulu + Murat Dalkılıç — 2000'ler Türkçe pop kadrosu

### 4. Tür Analizi
**pop %73 (en yüksek tür saflığı)** · elektronik %10 · 10 tür çeşidi
**Baskın karakter:** 2000-2015 Türkçe pop ana akımı. Ortalama çıkış yılı **2013**.

### 5. Ses Karakteristiği *(davranış profili)*
Tamamlanma %79 · **Skip %26 (yüksek)** · **Shuffle %91** · Ort. süre 236 sn

Yüksek skip + yüksek shuffle: nostalji listesi davranışı. Rastgele atılıyor, tanıdık olan kalıyor, olmayan geçiliyor.

### 6. Atmosfer
`nostaljik` · `enerjik` · `sabah` · `yaz` · `umutlu`

Çocukluk/gençlik radyosunun sesi. Bengü, Kenan Doğulu, Sertab Erener, Hande Yener — 2000'ler Türkiye'sinin tam sesi.

### 7. Dinleme Bağlamı
**Gece %2 (en düşük)** · **Sabah %41 (rekor)** · Öğle %31 · Akşam %26 · Hafta sonu %31 · Yaz %25 · Kış %22 · **Araba kesişimi: 35 (2. sırada)**

**Kitaplığın en güçlü sabah imzası: %41.** Gece %2 ile en düşük. Araba kesişiminde 2. sırada — sabah + araba kombinasyonu.

### 8. İç Tutarlılık
**Kitaplığın en yüksek tür saflığı: pop %73.** 39 liste içinde rekor.

En uyumsuz: yalnız 4 parça — *Bahsetmem Lazım* (hip-hop) · *Bu Aşk Fazla Sana* (alternatif) · *Bu Böyle* (rock) · *Yangın Var* (rock). **10 tane listelenecek kadar uyumsuzluk yok** — bu, tutarlılığın kanıtı.

### 9. Playlist Çakışmaları
| Playlist | Ortak | Jaccard | Küçüğün %'si | Ortak sanatçı | Ortak atmosfer |
|---|---|---|---|---|---|
| **Bariyere girmelik** | 6 | %8 | **%38** | Bengü | nostalji/enerji |
| Summer Hits | 8 | %8 | %15 | Mavi Gri | yaz/pop |
| Araba | 6 | %5 | %11 | Bengü | sabah/yol |
| Grace's Secret | 3 | %3 | %8 | — | pop |

### 10. Kimlik Cümlesi
> "Sabah arabada açılan 2000'ler Türkçe pop nostaljisi — eski müziğe yeni ilgi."

### 11. Güçlü Yanlar
**Kitaplığın en dikkat çekici trendi:** ortalama çıkış yılı 2013 ama dinlemenin **%70'i son bir yılda**. Eski müziğe yeni bir ilgi doğmuş. Tür saflığı %73 ile rekor. Sabah imzası %41 ile rekor. Bugün çalınmış, 0 ölü şarkı. **Bu liste büyüyor.**

### 12. Sorunlar
- **Skip %26** — 62 şarkının ~16'sı istenmiyor.
- 31 sanatçının 19'u tek şarkılık — derinlik sanatçı bazında zayıf.
- `Bariyere girmelik` ile %38 örtüşme (Bengü üzerinden).

### 13. Öneriler
**✅ Olduğu gibi kalsın** (birincil) — kitaplığın en canlı trendi, dokunulmamalı.
**Küçük müdahale:** Skip oranı yüksek ~16 şarkı temizlenirse liste keskinleşir.
**Büyütülebilir:** %70 tazelik, aktif bir ilginin işareti. Bengü/Kenan Doğulu/Göksel damarında genişletme değerli olur.

### 14. Puanlama
İsim **9**/10 · İç Tutarlılık **10**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **9**/10 · Kimlik **8**/10 · Gereklilik **9**/10 → **Genel 88/100**

### 15. Son Karar
**✅ Koru**

Kitaplığın en canlı listesi ve en ilginç trendi: ortalama çıkış yılı 2013 ama dinlemenin %70'i son bir yılda — eski müziğe yeni doğmuş bir ilgi. Tür saflığı %73 ve sabah imzası %41 ile iki ayrı rekor. Bugün çalınmış, sıfır ölü şarkı, araba kesişiminde ikinci. Skip %26 biraz yüksek, ~16 şarkı temizlenebilir. Bunun dışında liste büyümeye açık ve büyütülmeyi hak ediyor.

### 🧬 Playlist DNA'sı
**Başka hiçbir listede olmayan özelliği:** **En yüksek tür saflığı (%73) ve en güçlü sabah imzası (%41).** Bengü (489), Kenan Doğulu (291), Mabel Matiz (231), Murat Dalkılıç (162), Göksel, Hande Yener, Sertab Erener — bu kadro yalnız burada. Ayrıca **eskiye yönelen tek canlı liste** (ort. yıl 2013, tazelik %70).

**Silinirse oluşan boşluk:** 2000'ler Türkçe pop kuşağının tamamı kaybolur. Kitaplıkta başka hiçbir liste bu döneme dokunmuyor — `Bariyere girmelik` yalnız Bengü'yü kısmen taşıyor.

**Kimlik gücü: ÇOK GÜÇLÜ.**

---

# BÖLÜM B — Orta listeler (900–2.000 dinleme)

---

## 15. Underground

**1. Kimlik** — 2026-07-02 → 2026-07-03 · 79 şarkı · **185 dk** · Ort. şarkı 2 dk 41 sn (kısa) · Açıklama yok

**2. Dinleme** — Toplam **1.816** · 30 gün: 1 · 6 ay: 4 · 1 yıl: 34 · **Tazelik %2 (en düşük)** · Son: 2026-07-27 · **Hiç dinlenmeyen: 3** (*Ashes*, *Mortuary* — BONES; *Bloody Mary* — Unaverage Gang)

**3. Sanatçı** — En fazla şarkı: Unaverage Gang (18), BONES (12), Night Lovell (10), Pop Smoke (6) · En çok dinlenen: **Unaverage Gang (408)**, Pop Smoke (293), BONES (185), Night Lovell (160), Gvllow (98) · Tek şarkılık: 20/30 · Omurga: **güçlü** — üç sanatçı listenin %51'i

**4. Tür** — hip-hop %58 · trap %13 · underground hip-hop %10 · 12 çeşit · **Karakter:** karanlık/lo-fi Amerikan underground rap (Sadboy/Seshollowaterboyz damarı)

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %82 · **Skip %7 (en düşük ikinci)** · Shuffle %91 · Ort. süre 161 sn (en kısa ikinci)

Kısa, tekrarlı, hipnotik parçalar. Skip %7 — liste açıldığında hiç dokunulmuyor, bir doku gibi akıyor.

**6. Atmosfer** — `karanlık` · `yalnız` · `gece` · `şehir` · `melankolik`

BONES ve Night Lovell'ın soğuk, boşluklu prodüksiyonu. Duygu değil, **atmosfer** listesi — anlatmıyor, sarıyor.

**7. Bağlam** — Gece %4 · Sabah %19 · **Öğle %51 (rekor)** · Akşam %26 · Hafta sonu %33 · **Yaz %44** · Kış %21 · Araba: 0

Öğleden sonra %51 ile kitaplık rekoru. Yaz %44 — beklenmedik, karanlık bir liste için.

**8. İç tutarlılık** — **Güçlü.** hip-hop %58 + trap %13 + underground %10 = %81 tek ailede.

En uyumsuz 10: *Blind Boy* (elektronik) · *Rave in the Grave* (alternatif) · *Straight Outta Flames* (alternatif) · *Flesh* (alternatif) · *Extinction* (pop) · *SNOW WHITE* (pop) · *Deira City Centre* (trap) · *Brush Em (feat. Rah Swish)* (trap/Pop Smoke) · *Armed N Dangerous* (trap) · *A Lot* (trap)

Neden: Pop Smoke'un Brooklyn drill'i (6 şarkı) bu listenin lo-fi/karanlık dokusuna ait değil — o `explicit content`e ait.

**9. Çakışma** — Yalnız `explicit content` (3 ortak, %4). **Kitaplığın en izole listelerinden.**

**10. Kimlik cümlesi** — *"Yaz öğleden sonralarında arka planda akan karanlık Amerikan underground rap dokusu."*

**11. Güçlü yanlar** — Skip %7 ile en az müdahale edilen listelerden. Unaverage Gang (408) ve BONES (185) yalnız burada. Tür saflığı %81. Kitaplıkta bu sesin tek adresi.

**12. Sorunlar** — **Tazelik %2 (kitaplığın en düşüğü)**, son 6 ayda 4 dinleme · 3 ölü şarkı · Pop Smoke'un 6 parçası yanlış listede · 79 şarkı bu ölü hâl için fazla büyük

**13. Öneriler** — **🗃 Arşive kaldır.** Son 6 ayda 4 dinleme; tartışmasız donmuş. Pop Smoke parçaları `explicit content`e taşınmalı (o da arşive gidiyor, ikisi birleştirilebilir). 3 ölü şarkı çıkarılmalı.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **8**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **1**/10 · Kimlik **8**/10 · Gereklilik **5**/10 → **Genel 65/100**

**15. Son karar** — **🗃 Arşive Kaldır**

Son 6 ayda 4 dinleme ile kitaplığın en ölü listesi. Ama teknik olarak sağlam: skip %7, tür saflığı %81, üç sanatçı listenin yarısını taşıyor. Bu sesin kitaplıkta başka adresi yok, o yüzden silinmemeli. Pop Smoke'un 6 parçası buraya ait değil, `explicit content`e taşınmalı.

**🧬 DNA** — *Özellik:* Unaverage Gang (408), BONES (185), Night Lovell (160), Gvllow — dördü de yalnız burada. Karanlık/lo-fi underground rap alt türünün tek temsilcisi. Ayrıca öğleden sonra imzası %51 ile rekor. *Boşluk:* Bu alt tür tamamen kaybolur; `explicit content` farklı bir rap (drill, enerjik). *Kimlik gücü:* **GÜÇLÜ**, ama geçmişte.

---

## 16. Valhalla

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 67 şarkı · **317 dk** · **Ort. şarkı 5 dk 07 sn (en uzun ikinci)** · Açıklama yok

**2. Dinleme** — Toplam **1.722** · 30 gün: 3 · 6 ay: 4 · 1 yıl: 41 · **Tazelik %2** · Son: 2026-07-29 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **Peter Gundry (24)**, Dzivia (9), CLANN (5), A Tergo Lupi (3), Osi And The Jupiter (3) · En çok dinlenen: **Peter Gundry (562)**, Dzivia (328), CLANN (213), Osi And The Jupiter (128), Sylvaine (64) · Tek şarkılık: 15/24 · Omurga: Peter Gundry listenin %36'sı

**4. Tür** — **folk %38** · instrumental %13 · ambient %12 · pop %12 · alternatif %7 · film müzikleri %6 · 15 çeşit · **Karakter:** Nordik/pagan folk + dark ambient

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %71 (düşük) · Skip %15 · Shuffle %90 · **Ort. süre 307 sn**

Uzun parçalar ama tamamlanma %71 — şarkılar sonuna gelmiyor çünkü **arka plan müziği**. Bir aktivite bitiyor, müzik kesiliyor.

**6. Atmosfer** — `sinematik` · `karanlık` · `doğa` · `kış` · `odak` · `nostaljik`

Viking/Nordik mitolojisinin sesi. Peter Gundry'nin fantezi enstrümantalleri + Dzivia'nın Belarus pagan folk'u. Bir dünya kuruyor.

**7. Bağlam** — **Gece %10** · Sabah %20 · Öğle %30 · **Akşam %39** · **Hafta sonu %35** · Yaz %11 · **Kış %40** · Araba: 0

**Kış %40 / yaz %11** — kitaplığın en keskin ikinci kış imzası. Akşam + hafta sonu + kış: uzun kış akşamları.

**8. İç tutarlılık** — **Orta.** folk %38 tepe var ama 15 tür ve "pop" etiketli 12 parça (aslında yanlış etiketlenmiş enstrümantaller) resmi bulanıklaştırıyor. Gerçek tutarlılık etiketlerin gösterdiğinden yüksek.

En uyumsuz 10: *Lilith* (hip-hop) · *L'appel Du Vide* (rock) · *Varjo* (rock) · *Caves* (elektronik) · *Herr Mannelig* (metal) · *Dies Irae* (alternatif) · *Freya* (pop) · *Moths* (alternatif) · *A Beautiful Delusion* (alternatif) · *Ragnar Dreams of Home* (film müziği)

Neden: çoğu aslında uyumlu — etiket hatası. Gerçekten sapan: *Lilith* (hip-hop) ve *Caves* (elektronik).

**9. Çakışma** — Yalnız `study` (4 ortak, %6, CLANN + Peter Gundry üzerinden). **Neredeyse izole.**

**10. Kimlik cümlesi** — *"Kış akşamlarında bir başka dünyaya açılan Nordik folk ve dark ambient kapısı."*

**11. Güçlü yanlar** — 317 dakika ile en uzun üçüncü liste. Peter Gundry (562) ve Dzivia (328) yalnız burada. **Kış imzası %40** ve gece %10 — atmosfer ile davranış örtüşüyor. Kitaplıkta enstrümantal/folk dünyasının ana adresi.

**12. Sorunlar** — **Tazelik %2**, son 6 ayda 4 dinleme · Tamamlanma %71 (düşük) · 67 şarkı bu kullanım için fazla · İsim güzel ama içeriğin yalnız yarısını tarif ediyor (Valhalla = Nordik, ama liste ambient/sinematik de içeriyor)

**13. Öneriler** — **🗃 Arşive kaldır.** Son 6 ayda 4 dinleme. Silinmemeli: bu ses kitaplıkta tek. **Alternatif:** `study` ile birleştirilebilir — ikisi de enstrümantal, ikisi de donmuş, ortak sanatçıları var (CLANN, Peter Gundry, Sylvaine). Birleşince ~125 şarkılık tek bir "enstrümantal/atmosfer" listesi olur ve canlanma şansı artar.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **7**/10 · Atmosfer **10**/10 · Tekrar Dinlenebilirlik **2**/10 · Kimlik **9**/10 · Gereklilik **7**/10 → **Genel 71/100**

**15. Son karar** — **🗃 Arşive Kaldır**

Son 6 ayda 4 dinleme ile donmuş, ama atmosferi kitaplığın en güçlülerinden: kış %40, gece %10, akşam %39 — hepsi birbirini doğruluyor. Peter Gundry ve Dzivia burada zirve yapıyor ve başka yerde yoklar. `study` ile birleştirilmesi ciddi bir alternatif; ikisi de enstrümantal, ikisi de donmuş, ortak sanatçıları var. Birleşme canlanma şansı yaratabilir.

**🧬 DNA** — *Özellik:* Peter Gundry (562), Dzivia (328), Osi And The Jupiter — Nordik/pagan folk alt türünün tek adresi. Ayrıca kış imzası %40 (2. sırada) ve ortalama şarkı süresi 307 sn (2. sırada). *Boşluk:* Fantezi/mitolojik enstrümantal dünyası tamamen kaybolur; `study` post-rock/ambient taşır ama Nordik folk'u yok. *Kimlik gücü:* **GÜÇLÜ**.

---

## 17. Blues

**1. Kimlik** — 2026-07-02 → 2026-07-03 · 43 şarkı · **154 dk** · Ort. şarkı 3 dk 40 sn · Açıklama yok

**2. Dinleme** — Toplam **1.510** · 30 gün: 4 · 6 ay: 101 · 1 yıl: 168 · **Tazelik %11** · Son: 2026-08-02 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **Reignwolf (10)**, KALEO (4), The Blue Stones (4), Black Pistol Fire (3), The Blackwater Fever (3) · En çok dinlenen: **Reignwolf (480)**, The Blue Stones (143), KALEO (110), Arctic Monkeys (109), Black Pistol Fire (86) · Tek şarkılık: 15/22 · Omurga: Reignwolf %23

**4. Tür** — rock %37 · alternatif %28 · pop %10 · folk %6 · garage rock %6 · 13 çeşit · **Karakter:** Modern blues-rock / garage revival (blues değil, **blues-rock**)

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %73 · **Skip %29 (yüksek)** · Shuffle %87 · Ort. süre 220 sn

**6. Atmosfer** — `öfkeli` · `enerjik` · `karanlık` · `isyan` · `kış`

Reignwolf'un ham gitar sesi merkezde. Klasik blues değil — 2010'lar garage/blues revival dalgası.

**7. Bağlam** — Gece %4 · Sabah %30 · **Öğle %37** · Akşam %28 · Hafta sonu %23 · Yaz %15 · **Kış %38** · Araba: 2

**8. İç tutarlılık** — **Orta.** rock %37 + alternatif %28 = %65 ama 26 sapan şarkı var.

En uyumsuz 10: *Do I Wanna Know?* (Arctic Monkeys) · *O Mary Don't You Weep* (pop/Springsteen) · *Rolling With the Punches* (pop) · *Lights On* (pop) · *Be My Fire* (pop) · *Black Holes (Solid Ground)* (pop) · *A Million Kittens on Fire* (folk) · *Whores* (folk) · *Break My Baby* (folk) · *Spoilin' for a Fight* (AC/DC — pop etiketli)

Neden: liste iki damar taşıyor — (a) ham garage-blues (Reignwolf, Black Pistol Fire, The Blue Stones), (b) folk-blues (PJ Harvey damarı, `Small Heath Riffles` ile akraba). İkincisi burada yabancı.

**9. Çakışma** — Yalnız `Small Heath Riffles` (3 ortak, %7, Reignwolf üzerinden). **İzole.**

**10. Kimlik cümlesi** — *"Kış öğleden sonralarına ait ham garage blues-rock — Reignwolf'un gitarı etrafında kurulmuş."*

**11. Güçlü yanlar** — Reignwolf (480) yalnız burada ve listenin motoru. Kitaplığın tek blues-rock adresi. Kış imzası %38. Dün çalınmış — tam ölmemiş.

**12. Sorunlar** — **Skip %29 (kitaplığın en yüksek üçüncüsü)** — 43 şarkının ~12'si istenmiyor · Tazelik %11 · İki damar (garage vs folk-blues) karışmış · Ad "Blues" ama içerik blues-rock — küçük ama gerçek bir uyumsuzluk

**13. Öneriler** — **✅ Koru** + içerik temizliği. Skip %29'un sebebi folk-blues damarı; o parçalar `Small Heath Riffles`e taşınabilir (orada PJ Harvey/Nick Cave dünyası zaten var). Geriye ~30 şarkılık keskin bir garage-blues listesi kalır. Ad "Blues Rock" olarak düzeltilebilir.

**14. Puanlama** — İsim **6**/10 · İç Tutarlılık **6**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **5**/10 · Kimlik **8**/10 · Gereklilik **8**/10 → **Genel 68/100**

**15. Son karar** — **🔧 Yeniden Düzenle**

Reignwolf'un 480 dinlemesi etrafında kurulmuş, kitaplığın tek blues-rock adresi — o yüzden korunmalı. Ama skip %29 ile en huzursuz üçüncü liste ve sebebi net: garage-blues ile folk-blues aynı listede. Folk damarı `Small Heath Riffles`e taşınırsa (PJ Harvey/Nick Cave dünyası zaten orada) geriye keskin bir liste kalır. Ad da "Blues Rock" olmalı; içerik klasik blues değil.

**🧬 DNA** — *Özellik:* Reignwolf (480), The Blue Stones (143), KALEO, Black Pistol Fire — hepsi yalnız burada. Kitaplığın tek gitar-merkezli blues-rock listesi. *Boşluk:* Bu tür tamamen kaybolur; `Metalcore` ağır rock taşır ama blues damarı yok. *Kimlik gücü:* **GÜÇLÜ**.

---

## 18. study

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 62 şarkı · **328 dk** · **Ort. şarkı 5 dk 45 sn (en uzun — rekor)** · Açıklama yok

**2. Dinleme** — Toplam **1.481** · 30 gün: 5 · 6 ay: 7 · 1 yıl: 33 · **Tazelik %2** · Son: 2026-07-29 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **April Rain (19)**, CLANN (6), Sleep Dealer (4), Crows in the Rain (4) · En çok dinlenen: **April Rain (395)**, Crows in the Rain (183), CLANN (143), Peter Gundry (69), Sylvaine (64) · Tek şarkılık: 25/31 · Omurga: April Rain %31

**4. Tür** — rock %29 · pop %13 · alternatif %11 · **post-rock %11 · ambient %9 · instrumental %8** · elektronik %6 · 17 çeşit · **Karakter:** Post-rock + ambient (etiketlerdeki "rock/pop" yanıltıcı — bunlar enstrümantal post-rock)

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %76 · Skip %21 · Shuffle %89 · **Ort. süre 345 sn (rekor)**

Kitaplığın en uzun parçaları. Post-rock'ın doğası: yavaş kurulan, uzun formlar.

**6. Atmosfer** — `odak` · `melankolik` · `sinematik` · `gece` · `yalnız` · `rahatlama`

**7. Bağlam** — **Gece %18 (REKOR)** · Sabah %14 (en düşük) · Öğle %30 · Akşam %37 · Hafta sonu %33 · Yaz %16 · Kış %32 · Araba: 0

⚠ **Kitaplığın GERÇEK gece listesi.** %18 ile açık ara birinci (`4:am` %8, kitaplık ortalaması ~%6). Sabah %14 ile en düşük. Adı "study" ama davranışı "gece".

**8. İç tutarlılık** — **Güçlü.** Etiketler dağınık görünse de (17 tür) gerçek doku tek: enstrümantal post-rock/ambient. April Rain, Crows in the Rain, Sleep Dealer, Silent Island, No Clear Mind — hepsi aynı sahne.

En uyumsuz 10: *In the house, in a heartbeat* (metal/28 Days Later) · *Aeon Rains* (metal) · *Cry Me A River* (elektronik) · *snowfall (Slowed + Reverb)* (dance) · *Melting* (jazz) · *say it* (pop) · *Freya* (pop) · *Idea 15* (pop) · *Le Noir* (pop) · *Tabula Rasa* (pop)

Neden: çoğu etiket hatası. Gerçek sapanlar: *snowfall (Slowed+Reverb)* ve *Cry Me A River* — bunlar farklı bir estetik.

**9. Çakışma** — Yalnız `Valhalla` (4 ortak, %6). **İzole.**

**10. Kimlik cümlesi** — *"Adı 'çalışma' olan ama gerçekte kitaplığın tek gece listesi — 5,5 dakikalık post-rock dalgaları."*

**11. Güçlü yanlar** — **Gece imzası %18 ile rekor.** Ortalama şarkı süresi 345 sn ile rekor. April Rain (395) yalnız burada. 328 dakika kesintisiz odak/gece müziği. Kitaplığın tek post-rock adresi.

**12. Sorunlar** — **Tazelik %2**, son 6 ayda 7 dinleme — donmuş · **İsim yanıltıcı**: "study" diyor, veri "gece" diyor · 31 sanatçının 25'i tek şarkılık

**13. Öneriler** — **🔧 Yeniden adlandır** (birincil). Bu liste kitaplığın gece listesi ve adı bunu saklıyor. "gece" ya da "4:am" adı **buraya** ait — mevcut `4:am` listesi ise gece listesi değil. **İki listenin adı yer değiştirmeli** ya da bu liste "Gece / Post-Rock" olmalı.
**Alternatif:** `Valhalla` ile birleştirme (ikisi de enstrümantal, ikisi de donmuş, ortak sanatçı var).

**14. Puanlama** — İsim **3**/10 (gerçeği saklıyor) · İç Tutarlılık **8**/10 · Atmosfer **10**/10 · Tekrar Dinlenebilirlik **2**/10 · Kimlik **8**/10 · Gereklilik **8**/10 → **Genel 66/100**

**15. Son karar** — **🔧 Yeniden Düzenle**

Kitaplığın gerçek gece listesi bu — %18 ile açık ara birinci, `4:am` yalnız %8. Ama adı "study" olduğu için bu gerçek görünmüyor. Ortalama şarkı süresi 345 saniyeyle rekor kırıyor ve April Rain'in 395 dinlemesiyle net bir omurgası var. Tazelik %2 ile donmuş olsa da sorun içerikte değil isimde: doğru adlandırılırsa hangi ana ait olduğu görünür ve canlanabilir. `4:am` ile isimlerinin yer değiştirmesi en temiz çözüm.

**🧬 DNA** — *Özellik:* **Gece imzası %18 ile kitaplık rekoru** ve **ortalama şarkı süresi 345 sn ile rekor.** April Rain (395), Crows in the Rain (183), Sleep Dealer — post-rock alt türünün tek adresi. *Boşluk:* Gece dinleme bağlamının gerçek adresi kaybolur; `4:am` adını taşır ama işlevi görmez. Post-rock tamamen yok olur. *Kimlik gücü:* **ÇOK GÜÇLÜ** — ama adı bunu gizliyor.

---

## 19. Small Heath Riffles

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 61 şarkı · **149 dk** · Ort. şarkı 3 dk 56 sn · Açıklama yok
*(Ad referansı: Peaky Blinders — Small Heath, Birmingham. "Riffles" muhtemelen "Rifles" yazım varyantı.)*

**2. Dinleme** — Toplam **1.252** · 30 gün: 2 · 6 ay: 16 · 1 yıl: 41 · **Tazelik %3** · Son: 2026-07-23 · **Hiç dinlenmeyen: 22 (REKOR)**

Ölü şarkılar: *A Hard Rain's A-Gonna Fall* (Laura Marling) · *Adore* (Savages) · *Atmosphere* (Joy Division) · *Bad Habits* (The Last Shadow Puppets) · *Come On Over* (Royal Blood) · *Devil Inside Me* (Frank Carter) · *Do I Wanna Know?* (Arctic Monkeys) · *I'm The Man* (Jehnny Beth) · *Lazarus* (Bowie) · *Love Is Blindness* (Jack White) · *Never Fight A Man With A Perm* (IDLES) · *Papi Pacify* (Anna Calvi) · *Pyramid Song* (Radiohead) · *Red Right Hand* (Nick Cave) · *River Styx* (BRMC) · *Snake Oil* (Foals) · *St. James Infirmary Blues* (White Stripes) · *The Mercy Seat* (Nick Cave) · *The Prowl* (Dan Auerbach) · *The Wizard* (Black Sabbath) · *You And Whose Army?* (Radiohead) · *You're Not God* (Anna Calvi)

**3. Sanatçı** — En fazla şarkı: PJ Harvey (7), Nick Cave (4), Anna Calvi (4), Radiohead (3) · En çok dinlenen: **PJ Harvey (371)**, Reignwolf (94), Laura Marling (73), Strangers On A Train (72), Adele (70) · Tek şarkılık: **27/38** · Omurga: PJ Harvey %11 — zayıf

**4. Tür** — alternatif %44 · rock %17 · folk %11 · film müzikleri %8 · pop %6 · 15 çeşit · **Karakter:** Peaky Blinders soundtrack evreni (İngiliz alternatif/gothic rock)

**5. Ses karakteristiği** *(davranış)* — **Tamamlanma %68 (en düşük üçüncü)** · Skip %12 · Shuffle %86 · Ort. süre 236 sn

Düşük tamamlanma + düşük skip: liste **açılıyor ama bitirilmiyor**. 22 şarkının hiç dinlenmemiş olması bu resmi tamamlıyor — liste kurulmuş ama yaşanmamış.

**6. Atmosfer** — `karanlık` · `sinematik` · `nostaljik` · `isyan` · `kış` · `şehir`

**7. Bağlam** — Gece %6 · Sabah %30 · Öğle %35 · Akşam %30 · Hafta sonu %27 · Yaz %20 · **Kış %32** · Araba: 1

**8. İç tutarlılık** — **Güçlü (tematik).** alternatif %44 net tepe. Dizi soundtrack'i olduğu için doğal bir bütünlük var.

En uyumsuz 10: *Adele — Rolling in the Deep* tarzı pop parçalar · *Shutdown / New Workers Arrive* (film müziği kesitleri) · *Shutdown / The Strike Begins* · *Frank's Choice* · *Ballad Of Polly Gray* · ve *Red Right Hand*'in **üç ayrı versiyonu** (duplikasyon)

Neden: soundtrack'ten alınan kısa geçiş parçaları (Shutdown, Frank's Choice) müzik değil sahne kesiti — shuffle'da akışı bozuyor.

**9. Çakışma** — Yalnız `Blues` (3 ortak, %7, Reignwolf). **İzole.**

**10. Kimlik cümlesi** — *"Peaky Blinders'ın müzikal evreni — kurulmuş ama üçte biri hiç açılmamış bir koleksiyon."*

**11. Güçlü yanlar** — PJ Harvey (371) yalnız burada. Nick Cave, Anna Calvi, Radiohead, Bowie, White Stripes — kitaplığın en prestijli sanatçı kadrosu. Tematik bütünlük güçlü. Kitaplığın tek İngiliz alternatif/gothic adresi.

**12. Sorunlar** — **22 hiç dinlenmemiş şarkı (rekor)** — listenin %36'sı ölü doğmuş · **Tamamlanma %68** · *Red Right Hand* üç kez · Soundtrack geçiş parçaları müzik değil · Tazelik %3

**13. Öneriler** — **🔧 İçerik temizliği** (birincil ve acil). 22 ölü şarkı + 2 duplikasyon + 4 geçiş parçası = **28 şarkı çıkarılmalı.** 61 → ~33. Kalan liste gerçekten dinlenen çekirdek olur.
**Not:** Bu liste bir *niyet* listesi — "dinlemeliyim" diye kurulmuş, dinlenmemiş. Temizlik sonrası gerçek hâli görünür.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **7**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **3**/10 · Kimlik **8**/10 · Gereklilik **7**/10 → **Genel 63/100**

**15. Son karar** — **🔧 Yeniden Düzenle**

61 şarkının 22'si hiç dinlenmemiş — kitaplık rekoru ve listenin %36'sı. Bu bir "dinlemeliyim" listesi: kurulmuş ama yaşanmamış. Sanatçı kadrosu kitaplığın en prestijlisi (PJ Harvey, Nick Cave, Radiohead, Bowie) ve tematik bütünlüğü güçlü, o yüzden değerli. 22 ölü şarkı, *Red Right Hand*'in üç kopyası ve 4 soundtrack geçiş parçası çıkarılırsa 61'den 33'e iner ve gerçek çekirdek görünür.

**🧬 DNA** — *Özellik:* PJ Harvey (371), Nick Cave, Anna Calvi, Radiohead, Bowie, White Stripes — İngiliz alternatif/gothic kadrosu yalnız burada. Ayrıca **bir diziye ait tek liste** (`now I'm become the death` bir filme ait ama tek albüm). *Boşluk:* İngiliz alternatif sahnesi tamamen kaybolur. *Kimlik gücü:* **GÜÇLÜ** kavram, **ZAYIF** uygulama — %36'sı hiç dinlenmemiş.

---

## 20. Tragedy

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 18 şarkı · **76 dk** · Ort. şarkı 4 dk 15 sn (uzun) · Açıklama yok

**2. Dinleme** — Toplam **1.141** · 30 gün: 46 · 6 ay: 248 · 1 yıl: 454 · **Tazelik %40** · Son: 2026-08-02 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: TumaniYO (2), Jacob Lee (2), Currents (1), Empire Of The Sun (1) · En çok dinlenen: **TumaniYO (175)**, Jacob Lee (165), Skapova (120), Strangers On A Train (103), Currents (102) · Tek şarkılık: **14/16** · Omurga: yok — ama 18 şarkılık listede bu normal

**4. Tür** — pop %21 · alternatif %16 · rock %15 · elektronik %13 · folk %6 · metal %6 · 13 çeşit · **Karakter:** Tür tanımayan hüzün seçkisi — bağ *duygu*, tür değil

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %82 · Skip %23 · Shuffle %85 · Ort. süre 255 sn

**6. Atmosfer** — `melankolik` · `karanlık` · `sinematik` · `yalnız` · `umutsuz`

**7. Bağlam** — Gece %7 · **Sabah %34** · Öğle %29 · Akşam %30 · Hafta sonu %27 · Yaz %27 · Kış %26 · Araba: 11

Mevsimsiz, sabaha hafif meyilli. Hüzün burada bir ana değil bir hâle ait.

**8. İç tutarlılık** — **Tür olarak zayıf, duygu olarak güçlü.** 13 tür, hiçbiri %21'i geçmiyor. Ama liste **duygusal olarak** tek renkli — bu, tür ölçümünün yakalayamadığı bir tutarlılık.

En uyumsuz 10: *Better Days* (rock) · *Fallen Star* (indie pop) · *Goodbye* (elektronik) · *Hepsi Senin Yüzünden* (rock) · *Kırmış Kalbini* (rock) · *Lost Her to Wolves* (folk) · *New Person, Same Old Mistakes* (Tame Impala) · *Rainy Day* (reggae) · *Saudade* (alternatif) · *Sokak Güvercini* (hip-hop)

Neden: hiçbiri gerçekten uyumsuz değil — tür etiketleri farklı ama duygu aynı. **Bu liste tür ölçümüne meydan okuyor.**

**9. Çakışma** — `4:am` (4 ortak, %22). Başka anlamlı çakışma yok.

**10. Kimlik cümlesi** — *"Tür tanımayan, yalnızca aynı hüznü paylaşan 18 şarkının seçkisi."*

**11. Güçlü yanlar** — **Tazelik %40** — büyük listeler arasında en canlılardan. 18 şarkı, 1.141 dinleme = **şarkı başına 63 dinleme.** Sıfır ölü şarkı. Küçük ve keskin. TumaniYO ve Jacob Lee yalnız burada.

**12. Sorunlar** — Skip %23 · Tür dağınıklığı (ölçüm açısından; dinleyici açısından sorun değil) · Ad İngilizce, içerik karışık dilli · 18 şarkı biraz küçük

**13. Öneriler** — **✅ Olduğu gibi kalsın.** Küçük, canlı, keskin. Tür dağınıklığı bir kusur değil — listenin *tanımı* bu. Büyütülebilir ama dikkatli: 18 şarkı bu keskinliği sağlıyor.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **5**/10 (tür) / **9**/10 (duygu) · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **9**/10 · Kimlik **8**/10 · Gereklilik **7**/10 → **Genel 78/100**

**15. Son karar** — **✅ Koru**

Küçük ama canlı: 18 şarkı, 1.141 dinleme, tazelik %40, sıfır ölü şarkı. Tür dağılımı dağınık görünüyor (13 tür, hiçbiri %21'i geçmiyor) ama bu bir kusur değil — listenin tanımı zaten tür değil duygu. Aynı hüznü paylaşan parçalar bir araya gelmiş ve bu bağ tür ölçümünün yakalayamadığı bir tutarlılık üretiyor. Büyütülebilir ama dikkatle; keskinliğini boyutuna borçlu.

**🧬 DNA** — *Özellik:* **Duygu üzerine kurulmuş, türü tamamen yok sayan tek liste.** TumaniYO (175) ve Jacob Lee (165) yalnız burada. Şarkı başına 63 dinleme ile yoğunluk üst sıralarda. *Boşluk:* "Saf hüzün" kategorisi kaybolur — diğer melankolik listeler bir türe (Türkçe alternatif) ya da bir ana (gece, bar çıkışı) bağlı; bu yalnızca duyguya bağlı. *Kimlik gücü:* **GÜÇLÜ**.

---

## 21. Bilemiyorum Altan

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 40 şarkı · **142 dk** · Ort. şarkı 3 dk 33 sn · Açıklama yok
*(Ad referansı belirsiz — muhtemelen bir replik/şaka. Efendim'e soru.)*

**2. Dinleme** — Toplam **1.131** · 30 gün: 1 · 6 ay: 16 · 1 yıl: 43 · **Tazelik %4** · Son: 2026-08-01 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **Second (10)**, 163 (5), Dengesiz Herifler (3), Belki Biraz (3), Barış Kocatürk (2), Düz Mantık (2) · En çok dinlenen: **163 (262)**, Belki Biraz (156), Second (147), Düz Mantık (133), Kadro (61) · Tek şarkılık: 13/20 · Omurga: **güçlü** — Second + 163 listenin %38'i

**4. Tür** — **alternatif %54 (en yüksek ikinci)** · rock %24 · indie rock %14 · **yalnız 7 tür çeşidi (en odaklı ikinci)** · **Karakter:** 2000'ler-2010'lar Türkçe indie/alternatif rock

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %73 · Skip %15 · Shuffle %89 · Ort. süre 213 sn

**6. Atmosfer** — `melankolik` · `nostaljik` · `isyan` · `şehir` · `sabah`

Second, 163, Dengesiz Herifler — Türkçe indie rock'ın ironik/kırgın damarı.

**7. Bağlam** — Gece %3 · **Sabah %40** · Öğle %34 · Akşam %24 · Hafta sonu %26 · Yaz %13 · Kış %26 · Araba: 0

Sabah %40 — kitaplığın en güçlü ikinci sabah imzası.

**8. İç tutarlılık** — **Çok güçlü.** alternatif %54 + rock %24 + indie rock %14 = **%92 tek ailede.** 7 tür çeşidiyle kitaplığın en odaklı ikinci listesi.

En uyumsuz: yalnız 2 gerçek sapan — *Aşık Mıyız?* (pop) ve *OLMAZ OLSUN* (pop). Diğerleri (Hey, Kadın, Mesafe, Şarap...) "rock" etiketli ama aynı sahnenin parçaları. **10 tane listelenecek uyumsuzluk yok.**

**9. Çakışma** — Yalnız `Sarıyo` (5 ortak, %13, 163 üzerinden). **Neredeyse izole.**

**10. Kimlik cümlesi** — *"Sabah saatlerine ait Türkçe indie rock — Second ve 163'ün ironik kırgınlığı."*

**11. Güçlü yanlar** — **%92 tür saflığı** (kitaplığın en yüksek ikincisi) ve **7 tür çeşidi** (en odaklı ikinci). Second (147), 163 (262), Belki Biraz (156), Düz Mantık — hepsi yalnız burada. Sıfır ölü şarkı. Sabah imzası %40. Kitaplığın en temiz kurulmuş listelerinden.

**12. Sorunlar** — **Tazelik %4** — son 6 ayda 16 dinleme, donmuş · Ad içeriği hiç tarif etmiyor (bir şaka/replik) · 40 şarkı için 20 sanatçı — orta derinlik

**13. Öneriler** — **✅ Koru.** Teknik olarak kitaplığın en temiz listelerinden; donmuş olması içerik kusuru değil, ilgi kayması. Tür saflığı %92 ve sıfır ölü şarkı — dokunulmamalı.
**Not:** Ad çok özgün ama hiçbir şey söylemiyor. Rosso'da gösterilirken alt açıklama eklenebilir ("Türkçe indie rock").

**14. Puanlama** — İsim **6**/10 (özgün ama sessiz) · İç Tutarlılık **10**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **4**/10 · Kimlik **8**/10 · Gereklilik **8**/10 → **Genel 74/100**

**15. Son karar** — **✅ Koru**

Kitaplığın teknik olarak en temiz listelerinden: %92 tür saflığı, 7 tür çeşidi, sıfır ölü şarkı, güçlü omurga (Second + 163 listenin %38'i). Tazelik %4 ile donmuş ama bu içerik kusuru değil, ilgi kayması — liste kusursuz kurulmuş. Second, 163, Belki Biraz, Düz Mantık kitaplıkta başka yerde yok. Dokunulmamalı; yalnızca adı hiçbir şey anlatmadığı için Rosso'da alt açıklama eklenebilir.

**🧬 DNA** — *Özellik:* Second (147), 163 (262), Belki Biraz (156), Dengesiz Herifler, Düz Mantık, Kadro — Türkçe indie rock sahnesi yalnız burada. Ayrıca **%92 ile en yüksek ikinci tür saflığı.** *Boşluk:* Türkçe indie rock tamamen kaybolur — `Sarıyo` yalnız 163'ü kısmen taşıyor, `bi'bar çıkışı` farklı bir damar (Adamlar/Skapova). *Kimlik gücü:* **GÜÇLÜ**.

---

## 22. space

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 42 şarkı · **125 dk** · Ort. şarkı 3 dk 18 sn · Açıklama yok

**2. Dinleme** — Toplam **1.116** · **30 gün: 0** · 6 ay: 10 · 1 yıl: 166 · **Tazelik %15** · Son: 2026-06-18 · Hiç dinlenmeyen: 2 (*Penance* — Restless Modern, *Sitting In Fire* — MASN)

**3. Sanatçı** — En fazla şarkı: **Chase Atlantic (9)**, Boy In Space (4), Joshua Golden (2), Lil Tjay (2) · En çok dinlenen: **Chase Atlantic (411)**, Elyas & Taha (188), Boy In Space (158), Dutch Melrose (69), PERSONPERSON (65) · Tek şarkılık: **25/29** · Omurga: Chase Atlantic %21

**4. Tür** — pop %41 · alternatif %19 · hip-hop %10 · r&b %8 · pop rap %6 · 13 çeşit · **Karakter:** Dark pop / alternatif R&B (Chase Atlantic ekolü). **Çıkış yılları 2016-2022 — en dar yıl aralığı.**

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %72 · **Skip %12 (düşük)** · Shuffle %85 · Ort. süre 198 sn

**6. Atmosfer** — `karanlık` · `seksi` · `gece` · `melankolik` · `yalnız`

**7. Bağlam** — Gece %8 · Sabah %28 · **Öğle %36** · Akşam %28 · Hafta sonu %31 · Yaz %25 · Kış %17 · Araba: 0

**8. İç tutarlılık** — **Orta.** pop %41 tepe iyi, yıl aralığı dar (2016-2022) — bu bir *dönem* listesi. Ama 29 sanatçının 25'i tek şarkılık.

En uyumsuz 10: *Calling My Phone* (Lil Tjay) · *F.N* (hip-hop) · *Endless Love* (hip-hop) · *do me wrong* (hip-hop) · *Reasons* (hip-hop) · *Memory* (dance) · *Lower East Side* (r&b) · *Stay (Don't Go)* (r&b) · *Sleeping in the Rain* (r&b) · *Bonnie & Clyde* (alternatif)

Neden: liste dark-pop merkezli; Amerikan rap parçaları (Lil Tjay, F.N) farklı bir dünyadan.

**9. Çakışma** — `Chill` (4 ortak, %10, Chase Atlantic üzerinden). Düşük.

**10. Kimlik cümlesi** — *"2016-2022 arası dark pop dalgası — Chase Atlantic'in etrafında kurulmuş, artık açılmayan bir dönem."*

**11. Güçlü yanlar** — Chase Atlantic (411) burada zirve yapıyor. En dar yıl aralığı (2016-2022) — net bir dönem kimliği. Skip %12 düşük.

**12. Sorunlar** — **Son 30 günde 0 dinleme**, son 6 ayda 10 — donmuş · 25/29 tek şarkılık sanatçı — omurga zayıf · Ad "space" içeriği tarif etmiyor · `Chill` ile Chase Atlantic çakışması

**13. Öneriler** — **🔀 `Chill` ile birleştir** (birincil). Gerekçe: ikisinin de omurgası Chase Atlantic (411 vs 457) ve The Neighbourhood; ikisi de donmuş (%15 vs %2); ikisi de dark-pop/alternatif R&B; 4 ortak şarkı. Birleşince ~88 şarkılık tek bir "dark pop" listesi olur ve iki zayıf listeden bir güçlü liste çıkar.

**14. Puanlama** — İsim **4**/10 · İç Tutarlılık **6**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **3**/10 · Kimlik **5**/10 · Gereklilik **4**/10 → **Genel 48/100**

**15. Son karar** — **🔀 Birleştir**

Son 30 günde sıfır dinleme ve 29 sanatçının 25'i tek şarkılık — kendi başına ayakta duramıyor. Omurgası Chase Atlantic (411), ki aynı sanatçı `Chill` listesinde 457 dinlemeyle daha da güçlü. İki liste de dark-pop, ikisi de donmuş, dört ortak şarkıları var. Birleşmeleri iki zayıf listeden bir güçlü liste çıkarır. Adı da zaten içeriği anlatmıyor.

**🧬 DNA** — *Özellik:* En dar yıl aralığı (2016-2022) — net dönem kimliği. Boy In Space (158) yalnız burada. *Boşluk:* Az. Chase Atlantic `Chill`de daha güçlü; dark-pop dokusu orada da var. *Kimlik gücü:* **ZAYIF** — birleştirme kararının gerekçesi.

---

## 23. Atmosphere

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 23 şarkı · **98 dk** · Ort. şarkı 4 dk 15 sn · Açıklama yok

**2. Dinleme** — Toplam **1.081** · 30 gün: **57** · 6 ay: 156 · 1 yıl: 167 · **Tazelik %15** · Son: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: Thurisaz (2), Evgeny Grinko (2), diğerleri 1'er · En çok dinlenen: **CLANN (111)**, the bootleg boy (103), Falling In Reverse (95), Michele Morrone (83), SATV Music (80) · Tek şarkılık: **19/21** · Omurga: **yok**

**4. Tür** — pop %16 · rock %13 · elektronik %12 · alternatif %12 · folk %7 · **19 tür çeşidi (en dağınık ikinci)** · **Karakter:** Tanımsız — hiçbir tür %16'yı geçmiyor

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %73 · Skip %13 · Shuffle %82 · Ort. süre 255 sn

**6. Atmosfer** — `sinematik` · `karanlık` · `melankolik` · `gece` · `odak`

Ad "atmosfer" diyor ve gerçekten bir atmosfer listesi — ama hangi atmosfer olduğu belirsiz.

**7. Bağlam** — **Gece %10** · Sabah %23 · Öğle %36 · Akşam %31 · Hafta sonu %27 · **Yaz %37** · Kış %20 · Araba: 13

**8. İç tutarlılık** — **Kitaplığın en zayıf ikinci tutarlılığı.** 19 tür, 23 şarkı — neredeyse her şarkı farklı türde. 21 sanatçının 19'u tek şarkılık.

En uyumsuz 10 (liste zaten 23 şarkı, çoğu birbirine uyumsuz): *Endless...* (black metal) · *Years of Silence* (metal) · *Deathbeds* (Bring Me The Horizon) · *Carry On* (Falling In Reverse) · *Am I Human* (rock) · *Sign of the Times* (funk) · *Prisoner* (r&b) · *Valse* (jazz) · *Like a Tattoo* (Sade) · *my Life is Going On* (La Casa de Papel)

Neden: black metal + Sade + jazz + La Casa de Papel + Bring Me The Horizon aynı listede. Ortak nokta yalnız "atmosferik hissettirdi".

**9. Çakışma** — `Summer Hits` (3 ortak, %13). Düşük.

**10. Kimlik cümlesi** — *"Atmosferik hissettiren her şeyin toplandığı, 19 türlük tanımsız bir seçki."*

**11. Güçlü yanlar** — **Bugün çalınmış**, son 30 günde 57 dinleme — canlı. Sıfır ölü şarkı. 23 şarkı, 1.081 dinleme = şarkı başına 47. Küçük ve kullanılıyor.

**12. Sorunlar** — **19 tür / 23 şarkı** — kitaplığın en tanımsız listesi · Omurga yok (19/21 tek şarkılık) · Ad bir his söylüyor ama içerik o hissi tek bir şekilde vermiyor · CLANN, Evgeny Grinko, Peter Gundry gibi sanatçılar `study`/`Valhalla`/`El Clásico` ile örtüşüyor (şarkı düzeyinde değil ama ruh düzeyinde)

**13. Öneriler** — **🔧 İçerik temizliği** (birincil). Metal parçaları (Endless..., Years of Silence, Deathbeds, Carry On) çıkarılırsa geriye tutarlı bir sinematik/ambient liste kalır. 23 → ~17.
**Alternatif:** `study` ya da `El Clásico` ile birleştirme — ama bu liste **canlı**, onlar donmuş. Canlı listeyi ölü listeye katmak yanlış olur.

**14. Puanlama** — İsim **6**/10 · İç Tutarlılık **2**/10 · Atmosfer **6**/10 · Tekrar Dinlenebilirlik **8**/10 · Kimlik **4**/10 · Gereklilik **5**/10 → **Genel 52/100**

**15. Son karar** — **🔧 Yeniden Düzenle**

Bugün çalınmış ve son 30 günde 57 dinleme almış — canlı bir liste, bu yüzden korunmalı. Ama 23 şarkıda 19 tür var; black metal, Sade, jazz ve La Casa de Papel aynı listede. Omurga yok: 21 sanatçının 19'u tek şarkılık. Metal parçaları çıkarılırsa geriye tutarlı bir sinematik/ambient çekirdek kalır. Donmuş enstrümantal listelerle birleştirilmemeli — canlı listeyi ölü listeye katmak yanlış olur.

**🧬 DNA** — *Özellik:* Zayıf. "Atmosferik" iddiası `study`, `Valhalla`, `El Clásico` tarafından daha net karşılanıyor. Tek gerçek ayırt edici: **canlı olması** (bugün çalındı, diğer üçü donmuş). *Boşluk:* Küçük — ama canlı olduğu için işlevsel bir boşluk oluşur. *Kimlik gücü:* **ZAYIF** — ama kullanım gücü yüksek. Bu çelişki temizlikle çözülür.

---

## 24. El Clásico

**1. Kimlik** — Ad: **𝑬𝒍 𝑪𝒍á𝒔𝒊𝒄𝒐** (süslü unicode) · 2026-07-02 → 2026-07-03 · 27 şarkı · **58 dk** · Ort. şarkı 3 dk 26 sn · Açıklama yok

**2. Dinleme** — Toplam **998** · 30 gün: 19 · 6 ay: 24 · 1 yıl: 63 · **Tazelik %6** · Son: 2026-07-30 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **Frédéric Chopin (5)**, Evgeny Grinko (4), Jacob's Piano (2), Erik Satie (2) · En çok dinlenen: **Evgeny Grinko (209)**, Chopin (160), Jacob's Piano (79), Erik Satie (78), Eleni Karaindrou (55) · Tek şarkılık: 14/18 · Omurga: Chopin + Grinko %33

**4. Tür** — **klasik %28 · instrumental %20 · jazz %16** · alternatif %12 · pop %10 · film müzikleri %8 · 8 çeşit · **Karakter:** Solo piyano ağırlıklı klasik/neoklasik

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %79 · Skip %21 · **Shuffle %72 (en düşük ikinci)** · Ort. süre 206 sn

⚠ **Shuffle %72** — kitaplığın en düşük ikinci değeri (`Nowadays` %39'dan sonra). Yani bu liste **sırayla dinlenme eğiliminde.** Klasik müzik için anlamlı: parçalar bir akış içinde.

**6. Atmosfer** — `melankolik` · `odak` · `sinematik` · `gece` · `rahatlama` · `nostaljik`

**7. Bağlam** — **Gece %9** · Sabah %22 · Öğle %34 · **Akşam %35** · Hafta sonu %28 · Yaz %33 · **Kış %35** · Araba: 0

**8. İç tutarlılık** — **Güçlü.** klasik %28 + instrumental %20 + jazz %16 = %64 enstrümantal ailede. 8 tür çeşidi ile odaklı.

En uyumsuz 10: *Səncə Nədən - Piano Version* (pop) · *Idea 10* (pop) · *G Minor Bach (From "Piano Tiles 2")* — oyun versiyonu · *Uzun Ince* (folk) · *Taghatam Deh* (klasik/İran) · *Jane Maryam* (jazz/İran) · *Carousel* (jazz) · *Once Upon a Time* (jazz) · *Recours en grâce* (film müziği) · *Mariage d'Amour* (alternatif)

Neden: liste iki damar taşıyor — (a) Batı klasik/neoklasik piyano (Chopin, Satie, Grinko), (b) Orta Doğu/Anadolu enstrümantal (Uzun İnce, Taghatam Deh, Jane Maryam). İkincisi güzel ama ayrı bir dünya.

**9. Çakışma** — Anlamlı çakışma **yok.** Tam izole.

**10. Kimlik cümlesi** — *"Kış akşamlarında sırayla dinlenen solo piyano seçkisi — Chopin'den Grinko'ya."*

**11. Güçlü yanlar** — **Shuffle %72** ile sırayla dinlenen ikinci liste — bir akış olarak kurulmuş. Chopin (160), Satie (78), Grinko (209), Eleni Karaindrou — hepsi yalnız burada. Kitaplığın tek klasik adresi. Sıfır çakışma. Sıfır ölü şarkı.

**12. Sorunlar** — **Tazelik %6** — donmuş · İki damar (Batı klasik vs Orta Doğu) karışmış · Süslü unicode ad · Ad ("El Clásico" — futbol maçı) içerikle ilgisiz; muhtemelen "klasik" kelimesiyle oynanmış bir şaka

**13. Öneriler** — **✅ Koru.** Kitaplığın tek klasik adresi, sıfır çakışma, kendi dünyası var. Donmuş olması içerik kusuru değil.
**Küçük müdahale:** Orta Doğu enstrümantalleri (4-5 parça) ayrılabilir; ya da liste bilinçli olarak "dünya enstrümantali" olarak genişletilebilir. Ad düz metne çevrilebilir.

**14. Puanlama** — İsim **5**/10 · İç Tutarlılık **8**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **5**/10 · Kimlik **9**/10 · Gereklilik **9**/10 → **Genel 75/100**

**15. Son karar** — **✅ Koru**

Kitaplığın tek klasik/neoklasik adresi ve hiçbir listeyle çakışmıyor — tam bir ada. Shuffle %72 ile kitaplığın sırayla dinlenen ikinci listesi; bir akış olarak kurulmuş ve öyle dinleniyor. Chopin, Satie, Grinko, Eleni Karaindrou başka hiçbir yerde yok. Tazelik %6 ile donmuş ama bu içerik kusuru değil. Yalnızca Orta Doğu enstrümantalleri ayrı bir damar oluşturuyor; ayrılabilir ya da liste bilinçli olarak genişletilebilir.

**🧬 DNA** — *Özellik:* **Kitaplığın tek klasik müzik listesi.** Chopin, Satie, Shostakovich, Eleni Karaindrou, Evgeny Grinko — hiçbiri başka listede yok. Ayrıca shuffle %72 ile sırayla dinlenen ikinci liste. *Boşluk:* Klasik/neoklasik piyano tamamen kaybolur; `study` ve `Valhalla` enstrümantal ama post-rock/folk — piyano geleneği yok. *Kimlik gücü:* **ÇOK GÜÇLÜ**.

---

## 25. Chill

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 50 şarkı · **133 dk** · Ort. şarkı 3 dk 42 sn · Açıklama yok

**2. Dinleme** — Toplam **998** · 30 gün: 2 · 6 ay: 6 · 1 yıl: 24 · **Tazelik %2** · Son: 2026-07-29 · **Hiç dinlenmeyen: 12**

Ölü şarkılar: *4:38am* (ford.) · *affection* (BETWEEN FRIENDS) · *blue* (Pools) · *cherry wine* (Zachary Knowles) · *Cinnamon* (Jome) · *dayDREAM* (Collin Selman) · *I Need U* (yaeow) · *notice me - acoustic* (ROLE MODEL) · *On Repeat* (Goody Grace) · *perfume* (mehro) · *So Damn Into You* (Vlad Holiday) · *Sola* (Nina Cobham)

**3. Sanatçı** — En fazla şarkı: **Chase Atlantic (9)**, The Neighbourhood (4), mehro (3), Barrie (3), Nina Cobham (3) · En çok dinlenen: **Chase Atlantic (457)**, The Neighbourhood (209), Belfa (74), Kevitch (49), Barrie (36) · Tek şarkılık: **22/30** · Omurga: Chase Atlantic %18

**4. Tür** — pop %34 · alternatif %28 · indie pop %9 · elektronik %6 · rock %6 · 14 çeşit · **Karakter:** Bedroom pop / dark pop / lo-fi indie

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %72 · **Skip %7 (en düşük ikinci)** · Shuffle %88 · Ort. süre 222 sn

Skip %7 ama tamamlanma %72 — liste **arka planda** çalışıyor: müdahale edilmiyor ama takip de edilmiyor.

**6. Atmosfer** — `rahatlama` · `melankolik` · `gece` · `romantik` · `yalnız`

**7. Bağlam** — **Gece %11 (3. sırada)** · Sabah %28 · Öğle %35 · Akşam %27 · Hafta sonu %30 · Yaz %26 · Kış %20 · Araba: 0

**8. İç tutarlılık** — **Orta.** pop %34 + alternatif %28 = %62. Ama 12 ölü şarkı ve 22 tek şarkılık sanatçı listeyi seyreltiyor.

En uyumsuz 10: *Sweater Weather* (The Neighbourhood — çok popüler, dokuya ters değil ama bağlam farklı) · *Late Night Thoughts* (lo-fi hip-hop) · *Te extraño, pero...* (r&b/İspanyolca) · *Way down We Go - Stripped* (folk/KALEO) · *Bandito* (twenty one pilots) · *hideous* (indie pop) · *Geology* (alternatif) · *Cherry Flavoured* (alternatif) · *3,000 Miles From Home.* (alternatif) · *Wavvy* (alternatif)

Neden: 12 şarkı hiç dinlenmemiş; bu liste bir *keşif kuyruğu* — "sonra dinlerim" diye eklenmiş bedroom pop parçaları.

**9. Çakışma** — `space` (4 ortak, %10, Chase Atlantic üzerinden).

**10. Kimlik cümlesi** — *"Chase Atlantic çekirdeği etrafında kurulmuş, dörtte biri hiç açılmamış bedroom pop kuyruğu."*

**11. Güçlü yanlar** — Chase Atlantic (457) burada zirve — kitaplıktaki en yüksek değeri. The Neighbourhood (209). Gece %11 ile 3. sırada. Skip %7.

**12. Sorunlar** — **12 hiç dinlenmemiş şarkı (%24)** · **Tazelik %2** — son 6 ayda 6 dinleme · 22/30 tek şarkılık sanatçı · Ad çok jenerik ("Chill" — kitaplığın en az özgün adı)

**13. Öneriler** — **🔀 `space` ile birleştir** + temizlik. Gerekçe: ortak omurga (Chase Atlantic, The Neighbourhood), ortak tür (dark/bedroom pop), ikisi de donmuş, 4 ortak şarkı. **Önce 12 ölü şarkı çıkarılmalı** (50 → 38), sonra birleştirme. Sonuç: ~78 şarkılık tek bir dark-pop listesi.
**Ad değişmeli:** "Chill" hiçbir şey söylemiyor.

**14. Puanlama** — İsim **3**/10 · İç Tutarlılık **5**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **2**/10 · Kimlik **4**/10 · Gereklilik **5**/10 → **Genel 45/100**

**15. Son karar** — **🔀 Birleştir**

50 şarkının 12'si hiç dinlenmemiş ve son 6 ayda toplam 6 dinleme almış — bu bir "sonra dinlerim" kuyruğu. Omurgası Chase Atlantic (457) ve The Neighbourhood (209), ki aynı ikili `space` listesinin de omurgası. İkisi de dark-pop, ikisi de donmuş, dört ortak şarkıları var. Önce 12 ölü şarkı çıkarılmalı, sonra `space` ile birleştirilmeli. Adı da değişmeli — "Chill" kitaplığın en az özgün adı.

**🧬 DNA** — *Özellik:* Chase Atlantic'in en yüksek değeri (457) burada. Ama `space` de aynı sanatçıyı taşıyor (411) — ayırt edicilik zayıf. *Boşluk:* Küçük. Bedroom pop dokusu `space`de de var. *Kimlik gücü:* **ZAYIF**.

---

# BÖLÜM C — Küçük listeler (900 dinlemenin altı)

---

## 26. Hope

**1. Kimlik** — 2026-07-02 → 2026-07-03 · 13 şarkı · **46 dk** · Ort. şarkı 3 dk 32 sn

**2. Dinleme** — Toplam **881** · 30 gün: 7 · 6 ay: 47 · 1 yıl: 116 · **Tazelik %13** · Son: 2026-07-30 · Hiç dinlenmeyen: 0 · **Şarkı başına 68 dinleme**

**3. Sanatçı** — En fazla şarkı: **Palaye Royale (3)**, Cigarettes After Sex (2) · En çok dinlenen: **Palaye Royale (161)**, Falling In Reverse (142), Derik Fein (135), Adamlar (101), Elyas & Taha (97) · Tek şarkılık: 8/10 · Omurga: Palaye Royale

**4. Tür** — pop %38 · alternatif %23 · rock %19 · indie pop %6 · hip-hop %6 · 8 çeşit

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %81 · Skip %19 · Shuffle %90 · Ort. süre 212 sn

**6. Atmosfer** — `umutlu` · `enerjik` · `romantik` · `sinematik`

Kitaplıkta **umut** duygusuna adanmış tek liste. Diğer 38'i melankoli, öfke, nostalji ya da enerji.

**7. Bağlam** — Gece %4 · **Sabah %33** · Öğle %34 · Akşam %29 · Hafta sonu %27 · Yaz %27 · Kış %30 · Araba: 1

**8. İç tutarlılık** — **Orta.** 13 şarkıda 8 tür — küçük liste için dağınık. 7 sapan var.

En uyumsuz (13 şarkılık listede 10 listelenemez): *Hokus Pokus* (hip-hop) · *E Tabi* (rock) · *I'm Bad At Life* (Falling In Reverse) · *Sex, Drugs, Etc.* · *Worlds End* (rock) · *Don't Cry* (alternatif) · *Hello Sunshine* (alternatif)

Neden: "umut" teması ile Falling In Reverse'ün öfkeli rock'ı ve *Sex, Drugs, Etc.* çelişiyor.

**9. Çakışma** — `Sarıyo` (4 ortak, **%31**) · `Grace's Secret` (4 ortak, **%31**). 13 şarkılık listede 4'ü iki başka listede — yüksek oran.

**10. Kimlik cümlesi** — *"Kitaplığın tek umut listesi — 13 şarkı, sabaha meyilli, ama teması tam tutmuyor."*

**11. Güçlü yanlar** — Şarkı başına 68 dinleme — yoğun. Sıfır ölü şarkı. Palaye Royale (161) yalnız burada. **Duygusal olarak eşsiz konum**: kitaplıkta umut/aydınlık taşıyan tek liste.

**12. Sorunlar** — 13 şarkı çok küçük · 8 tür — tema için dağınık · 7 şarkı temaya ters (öfkeli rock) · `Sarıyo`/`Grace's Secret` ile %31 örtüşme · Tazelik %13

**13. Öneriler** — **🔀 Birleştir ya da büyüt.** İki yol: (a) temaya ters 7 şarkı çıkarılıp **büyütülür** — kitaplığın tek umut listesi olduğu için bu değerli; (b) `Grace's Secret` ile birleştirilir (ikisi de yaz/sabah, %31 örtüşme). **Önerim (a)** — bu duygusal konum korunmalı.

**14. Puanlama** — İsim **9**/10 · İç Tutarlılık **4**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **7**/10 · Kimlik **7**/10 · Gereklilik **7**/10 → **Genel 68/100**

**15. Son karar** — **🔧 Yeniden Düzenle** (büyüterek)

Kitaplığın tek umut listesi — 38 listenin geri kalanı melankoli, öfke, nostalji ya da enerji taşıyor. Bu duygusal konum korunmayı hak ediyor. Ama 13 şarkıda 8 tür var ve 7'si temaya ters (Falling In Reverse'ün öfkeli rock'ı, *Sex, Drugs, Etc.*). Ters parçalar çıkarılıp liste büyütülmeli. Birleştirme alternatifi var ama uygulanmamalı; birleşirse bu duygu kaybolur.

**🧬 DNA** — *Özellik:* **Kitaplığın tek "umut" listesi.** Palaye Royale (161) yalnız burada. *Boşluk:* Aydınlık/umutlu duygu tamamen kaybolur — kitaplık tamamen melankoli, öfke ve nostaljiden ibaret kalır. *Kimlik gücü:* **ORTA** (kavram güçlü, uygulama zayıf).

---

## 27. Nowadays ⭐

**1. Kimlik** — 2026-07-02 → **2026-08-03 (bugün güncellendi)** · 32 şarkı · **69 dk** · Ort. şarkı 3 dk 26 sn · **Açıklama: "Sonsuz eksi bir: hayatın adı"** — *kitaplıktaki tek açıklamalı liste*

**2. Dinleme** — Toplam **877** · **30 gün: 459 (rekor)** · 6 ay: 592 · 1 yıl: 667 · **Tazelik %76** · Son: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: Motive (3), The Midnight (3), Yung Ouzo (2), Kavinsky (2), Rosenfeld (2) · En çok dinlenen: **Kavinsky (156)**, Motive (114), Yüzyüzeyken Konuşuruz (84), Rosenfeld (64), Yung Ouzo (60) · Tek şarkılık: 20/25

**4. Tür** — pop %30 · **elektronik %18** · hip-hop %16 · alternatif %7 · 17 çeşit · **Karakter:** Synthwave/retrowave + Türkçe rap melezi

**5. Ses karakteristiği** *(davranış)* — **Tamamlanma %91 (REKOR)** · **Skip %7 (REKOR — en düşük)** · **Shuffle %39 (REKOR — en düşük)** · Ort. süre 206 sn

⚠ **Bu liste üç ayrı rekor kırıyor** ve üçü aynı şeyi söylüyor: **kitaplığın sırayla, baştan sona, kasten dinlenen tek listesi.** Diğer 38 listede shuffle %72-95 arasında; burada %39. Bu bir müzik havuzu değil, **bir albüm gibi** dinleniyor.

**6. Atmosfer** — `gece` · `şehir` · `sinematik` · `nostaljik` · `yolculuk` · `enerjik`

Synthwave'in neon estetiği (Kavinsky *Nightcall*, The Midnight, Rosenfeld) + Türkçe rap'in şehir anlatısı (Motive, Yung Ouzo). İki dünya, tek atmosfer.

**7. Bağlam** — Gece %6 · **Sabah %39** · Öğle %29 · Akşam %26 · Hafta sonu %25 · **Yaz %69 (REKOR)** · Kış %18 · **Araba: 32 (3. sırada)**

**Yaz %69** — kitaplığın en keskin mevsim imzası. Sabah + araba + yaz. Bu, **şu anda yaşanan** bir listenin imzası (son 30 günde 459 dinleme, şu an yaz).

**8. İç tutarlılık** — **Orta (tür), çok güçlü (akış).** 17 tür çeşidi dağınık görünüyor ama shuffle %39 gösteriyor ki liste **sıralı bir akış** olarak kurulmuş — tür değil, sıra önemli.

En uyumsuz 10: *Crestfallen* (metal) · *Maybach Music VII* (hip-hop) · *Love Me Not (feat. Rex Orange County)* (r&b) · *Sign of the Times* (funk) · *Roxanne* (alternatif) · *Kazılı Kuyum* (alternatif) · *Self Aware* (alternatif) · *Planet* (indie pop) · *ŞEHRİME BOMBALAR* (hip-hop) · *ZEMINLER* (hip-hop)

Neden: synthwave çekirdeğine (Kavinsky, The Midnight, Rosenfeld) Türkçe rap parçaları ekleniyor. **Ama bu bilinçli görünüyor** — tamamlanma %91, yani hiçbiri rahatsız etmiyor.

**9. Çakışma** — `Summer Hits` (5 ortak, %16, Motive üzerinden). Düşük.

**10. Kimlik cümlesi** — *"Bu yaz sabahlarında arabada baştan sona dinlenen synthwave-Türkçe rap melezi — kitaplığın tek 'albüm gibi' listesi."*

**11. Güçlü yanlar** — **Üç rekor:** tamamlanma %91, skip %7, shuffle %39. **Tazelik %76** ve son 30 günde 459 dinleme — kitaplığın en canlı listesi. **Tek açıklamalı liste** ("Sonsuz eksi bir: hayatın adı") — Efendim bu listeye bir *anlam* yüklemiş. Bugün güncellenmiş. Sıfır ölü şarkı. Yaz %69 ile rekor.

**12. Sorunlar** — 17 tür (ama bu, akış listesi için sorun değil olabilir) · 32 şarkı — büyümeye yer var · 25 sanatçının 20'si tek şarkılık

**13. Öneriler** — **✅ Olduğu gibi kalsın — ve incelensin.** Bu liste kitaplığın en sağlıklı örneği. **Rosso için asıl değeri:** neden bu liste sırayla dinleniyor da diğerleri değil? Cevap muhtemelen **sıra** — parçalar bir yolculuk kuracak şekilde dizilmiş. Bu, öneri motorunun öğrenmesi gereken şey.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **6**/10 (tür) / **10**/10 (akış) · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **10**/10 · Kimlik **10**/10 · Gereklilik **9**/10 → **Genel 90/100**

**15. Son karar** — **✅ Koru**

Kitaplığın en sağlıklı listesi ve üç ayrı rekorun sahibi: tamamlanma %91, skip %7, shuffle %39. Bu üçü aynı şeyi söylüyor — bu liste bir müzik havuzu değil, baştan sona dinlenen bir akış. Diğer 38 listede shuffle %72-95 arası; burada %39. Tazelik %76, son 30 günde 459 dinleme, bugün güncellenmiş, sıfır ölü şarkı. Tek açıklamalı liste olması da tesadüf değil: Efendim buraya bir anlam yüklemiş ve liste o anlamı taşıyor.

**🧬 DNA** — *Özellik:* **Shuffle %39 — kitaplıkta sırayla dinlenen tek liste.** Ayrıca tek açıklamalı liste, en yüksek tamamlanma (%91), en düşük skip (%7), en keskin yaz imzası (%69). Kavinsky (156), The Midnight, Rosenfeld — synthwave alt türünün tek adresi. *Boşluk:* Synthwave tamamen kaybolur. Daha önemlisi: **"albüm gibi dinlenen liste" kavramı** kitaplıktan silinir. *Kimlik gücü:* **ÇOK GÜÇLÜ — kitaplığın en güçlüsü.**

---

## 28. Bariyere girmelik

**1. Kimlik** — 2026-07-02 → 2026-07-03 · 16 şarkı · **55 dk** · Ort. şarkı 3 dk 54 sn

**2. Dinleme** — Toplam **783** · 30 gün: 7 · 6 ay: **450** · 1 yıl: 603 · **Tazelik %77** · Son: 2026-07-25 · Hiç dinlenmeyen: 1 (*Six Days - Remix* — DJ Shadow) · **Şarkı başına 49 dinleme**

**3. Sanatçı** — En fazla şarkı: Bengü (2), diğerleri 1'er · En çok dinlenen: **Bengü (200)**, Roddy Ricch (101), Tate McRae (91), Şebnem Ferah (77), Don Omar (68) · Tek şarkılık: **14/15** · Omurga: yok

**4. Tür** — **pop %50** · hip-hop %9 · film müzikleri %8 · elektronik %7 · dance %7 · alternatif %7 · 13 çeşit

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %79 · **Skip %27 (yüksek)** · **Shuffle %94 (en yüksek ikinci)** · Ort. süre 234 sn

**6. Atmosfer** — `enerjik` · `isyan` · `yolculuk` · `sabah`

Ad araba yarışı/hız argosu ("bariyere girmek" = kaza yapmak). Liste de öyle: adrenalin müziği.

**7. Bağlam** — **Gece %1 (en düşük)** · **Sabah %43 (REKOR)** · Öğle %30 · Akşam %26 · Hafta sonu %25 · Yaz %14 · Kış %17 · Araba: 11

**Sabah %43 — kitaplık rekoru.** Gece %1 ile en düşük.

**8. İç tutarlılık** — **Zayıf.** pop %50 tepe var ama 16 şarkıda 13 tür ve 15 sanatçının 14'ü tek şarkılık. Bengü + Roddy Ricch + Şebnem Ferah + Don Omar + Ed Sheeran aynı listede.

En uyumsuz: *33 Max Verstappen* (dance/F1 şarkısı) · *AVANGARD - Slowed* (elektronik) · *Six Days - Remix* (hiç dinlenmemiş) · *Underdog* (hip-hop) · *Bu Aşk Fazla Sana* (alternatif)

**9. Çakışma** — `Türkçe Pop` (6 ortak, **%38**, Bengü üzerinden). 16 şarkılık listede 6'sı başka listede.

**10. Kimlik cümlesi** — *"Sabah adrenalini için kurulmuş, tür tanımayan 16 şarkılık hız listesi."*

**11. Güçlü yanlar** — **Tazelik %77** — kitaplığın en canlı ikinci listesi. Sabah imzası %43 ile rekor. Şarkı başına 49 dinleme. Ad çok özgün ve işlevi tam tarif ediyor.

**12. Sorunlar** — Skip %27 · 13 tür / 16 şarkı — çok dağınık · `Türkçe Pop` ile %38 örtüşme · 1 ölü şarkı · Omurga yok

**13. Öneriler** — **✅ Koru** + küçük temizlik. Canlı ve işlevsel. *Six Days - Remix* çıkarılmalı. Tür dağınıklığı bir "hız listesi" için sorun değil — ortak nokta tempo, tür değil. **Büyütülebilir**: 16 şarkı bu tazelik için az.

**14. Puanlama** — İsim **10**/10 · İç Tutarlılık **3**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **9**/10 · Kimlik **7**/10 · Gereklilik **7**/10 → **Genel 73/100**

**15. Son karar** — **✅ Koru**

Tazelik %77 ile kitaplığın en canlı ikinci listesi ve sabah imzası %43 ile rekor sahibi. Adı ("bariyere girmelik") işlevini tam tarif ediyor — sabah adrenalini. 16 şarkıda 13 tür var ama bu bir kusur değil; listeyi bir arada tutan tempo, tür değil. Yalnızca hiç dinlenmemiş *Six Days - Remix* çıkarılmalı. Bu tazelikte bir liste için 16 şarkı az; büyütülmeyi hak ediyor.

**🧬 DNA** — *Özellik:* **Sabah imzası %43 ile kitaplık rekoru** ve gece %1 ile en düşük. Roddy Ricch, Tate McRae, Şebnem Ferah yalnız burada. *Boşluk:* Sabah adrenalin bağlamı kaybolur — `Türkçe Pop` sabah listesi ama nostaljik, adrenalin değil. *Kimlik gücü:* **GÜÇLÜ** (işlev), **ZAYIF** (müzikal).

---

## 29. Take me instead

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 13 şarkı · **49 dk** · Ort. şarkı 3 dk 45 sn

**2. Dinleme** — Toplam **767** · **30 gün: 0** · 6 ay: 5 · 1 yıl: 52 · **Tazelik %7** · Son: 2026-06-12 · Hiç dinlenmeyen: 0 · **Şarkı başına 59 dinleme**

**3. Sanatçı** — En fazla şarkı: **Holding Absence (3)**, Chase Atlantic (2), Sixlight (2) · En çok dinlenen: **Chase Atlantic (155)**, Holding Absence (151), Sixlight (142), Michele Morrone (83), Dutch Melrose (69) · Tek şarkılık: 6/9

**4. Tür** — rock %40 · alternatif %24 · pop %23 · elektronik %6 · 7 çeşit · **Karakter:** Post-hardcore / emo revival

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %75 · Skip %17 · Shuffle %90 · Ort. süre 225 sn

**6. Atmosfer** — `melankolik` · `öfkeli` · `karanlık` · `umutsuz` · `gece`

Ad bir feragat cümlesi ("beni al onun yerine"). Holding Absence'ın post-hardcore acısı merkezde.

**7. Bağlam** — **Gece %9** · Sabah %26 · Öğle %35 · Akşam %31 · Hafta sonu %28 · Yaz %17 · Kış %20 · Araba: 0

**8. İç tutarlılık** — **Güçlü.** 7 tür çeşidi (en odaklı üçüncü), rock %40 + alternatif %24 = %64.

En uyumsuz: *Smells Like Teen Spirit* (Nirvana) · *Church* (pop) · *Believe I'm Leaving* (pop) · *Feel It* (pop) · *Meddle About* (Chase Atlantic — dark pop) · *Sleepless* (alternatif)

Neden: Chase Atlantic'in dark-pop'u post-hardcore çekirdeğine ait değil — o `Chill`/`space` dünyasından.

**9. Çakışma** — Anlamlı çakışma **yok.**

**10. Kimlik cümlesi** — *"13 şarkılık post-hardcore acı seçkisi — Holding Absence'ın feragat cümlesi."*

**11. Güçlü yanlar** — Şarkı başına 59 dinleme — yoğun. Holding Absence (151) ve Sixlight (142) yalnız burada. 7 tür ile odaklı. Sıfır çakışma. Kitaplığın tek post-hardcore adresi.

**12. Sorunlar** — **Son 30 günde 0 dinleme**, son 6 ayda 5 — donmuş · 13 şarkı çok küçük · Chase Atlantic parçaları listeye ait değil

**13. Öneriler** — **🔀 `Scream` ile birleştir.** Gerekçe: `Scream` de 5 şarkılık post-hardcore/metal listesi (Sixlight, Currents, Apocalyptica, Skapova, TumaniYO) ve ortak sanatçıları var (Sixlight, Currents). İkisi de donmuş, ikisi de çok küçük. Birleşince 18 şarkılık tek bir post-hardcore listesi olur. Chase Atlantic parçaları `Chill`e taşınmalı.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **7**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **3**/10 · Kimlik **6**/10 · Gereklilik **5**/10 → **Genel 62/100**

**15. Son karar** — **🔀 Birleştir**

Son 30 günde sıfır dinleme ve yalnızca 13 şarkı — kendi başına ayakta duracak boyutta değil. Ama içeriği değerli: Holding Absence (151) ve Sixlight (142) kitaplıkta başka yerde yok, tür saflığı iyi (7 çeşit), sıfır çakışma. `Scream` de aynı damardan 5 şarkılık bir liste ve ortak sanatçıları var. İkisi birleşirse 18 şarkılık gerçek bir post-hardcore listesi çıkar. Chase Atlantic parçaları buraya ait değil, `Chill`e taşınmalı.

**🧬 DNA** — *Özellik:* Holding Absence (151), Sixlight (142) — post-hardcore alt türü. Ama `Scream` aynı alanı paylaşıyor. *Boşluk:* Orta — `Scream` ile birleşirse boşluk oluşmaz. *Kimlik gücü:* **ORTA**.

---

## 30. Amalfi

**1. Kimlik** — 2026-07-02 → 2026-07-15 · 14 şarkı · **38 dk** · Ort. şarkı 3 dk 50 sn

**2. Dinleme** — Toplam **767** · 30 gün: **92** · 6 ay: 472 · 1 yıl: 652 · **Tazelik %85 (REKOR)** · Son: **2026-08-03 (bugün)** · Hiç dinlenmeyen: 0 · **Şarkı başına 55 dinleme**

**3. Sanatçı** — En fazla şarkı: **Sade (3)**, Derik Fein (2), INNA (2) · En çok dinlenen: **Sade (196)**, Derik Fein (157), TumaniYO (148), INNA (117), Madonna (59) · Tek şarkılık: 7/10

**4. Tür** — **pop %65** · r&b %16 · electropop %6 · alternatif %6 · hip-hop %6 · **yalnız 5 tür çeşidi (en odaklı)** · **Karakter:** Akdeniz lounge / smooth pop. **Ortalama çıkış yılı 2004** — kitaplığın en eski ikinci listesi.

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %82 · Skip %21 · Shuffle %83 · Ort. süre 230 sn

**6. Atmosfer** — `yaz` · `romantik` · `seksi` · `rahatlama` · `nostaljik` · `yolculuk`

Sade'nin smooth jazz-soul'u + Julio Iglesias + Madonna. Akdeniz sahili, gün batımı, sakin lüks.

**7. Bağlam** — Gece %3 · **Sabah %42** · Öğle %29 · Akşam %25 · Hafta sonu %25 · **Yaz %48** · **Kış %7 (en düşük)** · **Araba: 17**

**Yaz %48 / kış %7** — kitaplığın en keskin ikinci mevsim imzası. Sabah %42 (2. sırada).

**8. İç tutarlılık** — **Kitaplığın en yüksek üçüncü tutarlılığı.** 5 tür çeşidi (en odaklı), pop %65.

En uyumsuz: yalnız 3 parça — *Dance Up* (hip-hop) · *I Will Survive* (r&b) · *Sex, Drugs, Etc.* (alternatif). **10 tane listelenecek uyumsuzluk yok.**

**9. Çakışma** — **`Summer Hits` (10 ortak, %71 — KİTAPLIK REKORU).** 14 şarkının 10'u `Summer Hits`te de var.

**10. Kimlik cümlesi** — *"Yaz sabahlarının Akdeniz lounge'ı — Sade'nin sesiyle kurulmuş 14 şarkılık sakin lüks."*

**11. Güçlü yanlar** — **Tazelik %85 — kitaplık rekoru.** Bugün çalınmış, son 30 günde 92 dinleme. 5 tür ile en odaklı liste. Sade (196) yalnız burada. Mevsim imzası %48/%7. Sıfır ölü şarkı. **Küçük, keskin, canlı — ideal liste ölçüleri.**

**12. Sorunlar** — **`Summer Hits` ile %71 örtüşme** — kitaplığın en büyük çakışma sorunu · 14 şarkı çok küçük

**13. Öneriler** — **İki geçerli yol, karar Efendim'in:**
**(a) 🔀 `Summer Hits`e birleştir** — %71 örtüşme birleşmeyi haklı çıkarıyor. Ama kaybedilen: Sade/Julio Iglesias/Madonna'nın lounge dokusu `Summer Hits`in Türkçe pop-alternatif kalabalığında erir.
**(b) ✅ Koru ve ayrıştır** — 10 ortak şarkı `Summer Hits`ten çıkarılıp burada bırakılır. Amalfi keskinleşir (lounge), Summer Hits keskinleşir (Türkçe yaz). **Önerim bu** — çünkü %85 tazelik ve 5 tür çeşidi bu listenin *çalıştığını* gösteriyor.

**14. Puanlama** — İsim **9**/10 · İç Tutarlılık **10**/10 · Atmosfer **10**/10 · Tekrar Dinlenebilirlik **10**/10 · Kimlik **8**/10 · Gereklilik **5**/10 (çakışma) → **Genel 84/100**

**15. Son karar** — **🔧 Yeniden Düzenle** (ayrıştırarak koru)

Tazelik %85 ile kitaplık rekoru, bugün çalınmış, 5 tür çeşidiyle en odaklı liste — teknik olarak kusursuz. Tek sorunu `Summer Hits` ile %71 örtüşmesi: 14 şarkının 10'u orada da var. Ama birleştirilmemeli; Sade ve Julio Iglesias'ın Akdeniz lounge dokusu, Summer Hits'in Türkçe pop kalabalığında erir. Doğru çözüm ortak 10 şarkıyı Summer Hits'ten çıkarmak — o zaman iki liste de keskinleşir.

**🧬 DNA** — *Özellik:* **En yüksek tazelik (%85)**, **en az tür çeşidi (5)**, **en keskin ikinci mevsim imzası (%48 yaz / %7 kış)**. Sade (196), Julio Iglesias, INNA — Akdeniz lounge dokusu yalnız burada. Ortalama yıl 2004 ile en eski ikinci liste. *Boşluk:* Lounge/smooth estetiği tamamen kaybolur. `Summer Hits` şarkıları taşır ama dokuyu değil — orada bu 10 şarkı Türkçe alternatifin içinde kaybolur. *Kimlik gücü:* **GÜÇLÜ** — çakışmaya rağmen doku özgün.

---

## 31. PONK

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 27 şarkı · **58 dk** · **Ort. şarkı 2 dk 10 sn (EN KISA)**

**2. Dinleme** — Toplam **677** · 30 gün: 1 · 6 ay: 28 · 1 yıl: 40 · **Tazelik %6** · Son: 2026-07-27 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **OBLXKQ (4)**, RXLZQ (2), akiaura (2), Kiraw (2), Lil Revive (2) · En çok dinlenen: **Lil Revive (102)**, OBLXKQ (66), Vluestar (65), akiaura (61), LONOWN (51) · Tek şarkılık: 15/20

**4. Tür** — **hip-hop %52 · elektronik %23** · dance %9 · 9 çeşit · **Karakter:** Phonk / Brezilya funk / slowed-reverb

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %83 · Skip %24 · Shuffle %85 · **Ort. süre 130 sn (rekor kısa)**

2 dakikalık parçalar — phonk'un doğası. TikTok çağının müzik formatı.

**6. Atmosfer** — `karanlık` · `enerjik` · `spor` · `gece` · `şehir`

**7. Bağlam** — Gece %3 · Sabah %26 · **Öğle %43** · Akşam %28 · Hafta sonu %25 · Yaz %28 · **Kış %9** · Araba: 1

**8. İç tutarlılık** — **Güçlü.** hip-hop %52 + elektronik %23 = %75. 9 tür ile odaklı.

En uyumsuz: *HeartVroken* (r&b) · *MTG - ROCK TARJA PRETA (Slowed + Reverb)* (latin/Brezilya funk) · *Sleepwalker - Slowed* (house) · *Devil Eyes - Sped Up* — bunlar aslında phonk ailesinin varyantları, gerçek sapma değil.

**9. Çakışma** — `workout` (4 ortak, %15, Lil Revive üzerinden).

**10. Kimlik cümlesi** — *"2 dakikalık phonk parçalarından kurulmuş, öğleden sonra enerjisi için 27 şarkılık kısa doz."*

**11. Güçlü yanlar** — **En kısa ortalama şarkı süresi (130 sn)** — belirgin bir format kimliği. OBLXKQ, akiaura, Vluestar, LONOWN yalnız burada. Tür saflığı %75. Sıfır ölü şarkı. Kitaplığın tek phonk adresi.

**12. Sorunlar** — Tazelik %6 — donmuş · Skip %24 · `workout` ile Lil Revive çakışması · Ad ("PONK" — phonk'un yazım varyantı) belirsiz

**13. Öneriler** — **✅ Koru.** Küçük, tutarlı, kendi türünde tek. Donmuş ama içerik kusuru yok. **Alternatif:** `workout`un phonk kanadı buraya taşınırsa (bkz. workout §13) hem `workout` temizlenir hem `PONK` güçlenir — **bu iki listeyi birlikte düzenlemek en verimli hamle.**

**14. Puanlama** — İsim **6**/10 · İç Tutarlılık **8**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **4**/10 · Kimlik **8**/10 · Gereklilik **7**/10 → **Genel 68/100**

**15. Son karar** — **✅ Koru**

Kitaplığın tek phonk listesi ve net bir format kimliği var: ortalama şarkı süresi 130 saniye ile rekor kısa. Tür saflığı %75, sıfır ölü şarkı, OBLXKQ ve akiaura başka yerde yok. Tazelik %6 ile donmuş ama içerikte kusur yok. En verimli hamle bunu `workout` ile birlikte ele almak: `workout`un phonk kanadı buraya taşınırsa iki liste birden düzelir.

**🧬 DNA** — *Özellik:* **En kısa ortalama şarkı süresi (130 sn)** ve kitaplığın tek phonk/Brezilya funk listesi. OBLXKQ, akiaura, Vluestar, LONOWN, RXLZQ yalnız burada. *Boşluk:* Phonk alt türü kaybolur; `workout` birkaç parça taşır ama format kimliği (2 dk'lık parçalar) yok olur. *Kimlik gücü:* **GÜÇLÜ**.

---

## 32. Scream

**1. Kimlik** — 2026-07-02 → 2026-07-03 · **5 şarkı** · **18 dk** · Ort. şarkı 3 dk 36 sn

**2. Dinleme** — Toplam **491** · 30 gün: 3 · 6 ay: 13 · 1 yıl: 43 · **Tazelik %9** · Son: 2026-07-27 · Hiç dinlenmeyen: 0 · **Şarkı başına 98 dinleme (2. sırada)**

**3. Sanatçı** — 5 şarkı, 5 sanatçı: Apocalyptica, Currents, Sixlight, Skapova, TumaniYO · En çok dinlenen: **TumaniYO (162)**, Skapova (120), Sixlight (97), Currents (82), Apocalyptica (30)

**4. Tür** — rock %44 · pop %15 · reggae %15 · alternatif %10 · metal %7 · instrumental %7 · 7 çeşit

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %83 · Skip %21 · Shuffle %88 · Ort. süre 216 sn

**6. Atmosfer** — `öfkeli` · `karanlık` · `umutsuz` · `isyan`

**7. Bağlam** — **Gece %8** · Sabah %31 · Öğle %28 · **Akşam %33** · Hafta sonu %31 · Yaz %22 · Kış %19 · Araba: 0

**8. İç tutarlılık** — 5 şarkı için değerlendirilemez. Ama *Rainy Day* (reggae) beş şarkılık bir öfke listesinde açık bir yabancı.

En uyumsuz: *Rainy Day* (reggae) · *Not Strong Enough* (pop)

**9. Çakışma** — Anlamlı çakışma yok.

**10. Kimlik cümlesi** — *"Beş şarkılık öfke dozu — küçük ama şarkı başına 98 dinlemeyle kitaplığın en yoğun ikinci listesi."*

**11. Güçlü yanlar** — **Şarkı başına 98 dinleme** — kitaplığın en yoğun ikinci listesi (Saye 117'den sonra). 5 şarkı, 491 dinleme. Küçük ama işliyor. TumaniYO (162) burada zirve.

**12. Sorunlar** — **5 şarkı çok küçük** — bir liste değil, bir kısayol · Tazelik %9 · *Rainy Day* (reggae) listeye ait değil

**13. Öneriler** — **🔀 `Take me instead` ile birleştir.** Ortak sanatçılar: Sixlight, Currents. Ortak atmosfer: post-hardcore acı/öfke. İkisi de küçük (5 + 13), ikisi de donmuş. Birleşince 18 şarkılık gerçek bir liste olur. *Rainy Day* çıkarılmalı.

**14. Puanlama** — İsim **7**/10 · İç Tutarlılık **5**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **6**/10 · Kimlik **4**/10 · Gereklilik **3**/10 → **Genel 55/100**

**15. Son karar** — **🔀 Birleştir**

Beş şarkı bir liste değil, bir kısayol — ama şarkı başına 98 dinlemeyle kitaplığın en yoğun ikinci listesi, yani çalışıyor. `Take me instead` ile aynı damardan (post-hardcore öfke) ve ortak sanatçıları var (Sixlight, Currents). İkisi de donmuş, ikisi de çok küçük; birleşirse 18 şarkılık gerçek bir liste olur. Reggae parçası *Rainy Day* bu birleşmeye dahil edilmemeli.

**🧬 DNA** — *Özellik:* Yoğunluk (şarkı başına 98). TumaniYO (162) burada zirve. Ama alan olarak `Take me instead` ile örtüşüyor. *Boşluk:* Küçük — birleşme sonrası boşluk oluşmaz. *Kimlik gücü:* **ZAYIF** (boyut nedeniyle).

---

## 33. Soundtracks

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 18 şarkı · **55 dk** · Ort. şarkı 3 dk 15 sn

**2. Dinleme** — Toplam **373** · 30 gün: 24 · 6 ay: 96 · 1 yıl: 280 · **Tazelik %75** · Son: 2026-07-27 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **Hans Zimmer (8)**, John Powell (3), Ludwig Göransson (3), Ramin Djawadi (2) · En çok dinlenen: **Hans Zimmer (134)**, John Powell (88), Ramin Djawadi (63), Ludwig Göransson (48), Nicholas Britell (36) · Tek şarkılık: 2/**6 sanatçı** · Omurga: **çok güçlü** — Hans Zimmer %44

**4. Tür** — **film müzikleri %42** · pop %26 · klasik %13 · rock %10 · instrumental %7 · **6 tür çeşidi (en odaklı ikinci)**

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %80 · Skip %27 · Shuffle %83 · Ort. süre 195 sn

**6. Atmosfer** — `sinematik` · `umutlu` · `enerjik` · `nostaljik` · `odak`

Hans Zimmer'in *Interstellar*'ı, John Powell'ın *How To Train Your Dragon*'ı, Djawadi'nin *Game of Thrones*'u. Epik/yükseltici.

**7. Bağlam** — **Gece %0 (tek sıfır)** · **Sabah %40** · Öğle %26 · Akşam %32 · Hafta sonu %24 · **Yaz %40** · Kış %17 · Araba: 0

**Gece %0** — kitaplıkta gece hiç çalınmayan tek liste.

**8. İç tutarlılık** — **Güçlü.** 6 tür çeşidi (en odaklı ikinci), film müzikleri %42 + klasik %13 + instrumental %7 = %62. "pop %26" etiketi yanıltıcı — bunlar da soundtrack.

En uyumsuz: gerçek sapma yok. *Succession (Main Title Theme)*, *American Prometheus*, *Can You Hear The Music* — hepsi soundtrack.

**9. Çakışma** — `now I'm become the death` (3 ortak, %17, Ludwig Göransson/Oppenheimer üzerinden).

**10. Kimlik cümlesi** — *"Hans Zimmer merkezli epik film müziği seçkisi — sabahları çalışan, geceleri hiç açılmayan."*

**11. Güçlü yanlar** — **Tazelik %75** — kitaplığın en canlı dördüncü listesi. Hans Zimmer (134) yalnız burada. **6 tür ile en odaklı ikinci liste.** Sıfır ölü şarkı. Omurga çok güçlü (6 sanatçı, 18 şarkı).

**12. Sorunlar** — Skip %27 · 18 şarkı — büyümeye yer var · `now I'm become the death` ile Göransson çakışması

**13. Öneriler** — **✅ Koru** + **`now I'm become the death`i buraya birleştir.** Gerekçe: o liste 25 Göransson parçasından oluşuyor (Oppenheimer soundtrack'i), bu liste zaten 3 Göransson parçası içeriyor. O liste ölü (%52 tamamlanma, %55 skip), bu liste canlı (%75 tazelik). Birleşme: Oppenheimer'ın en iyi 4-5 parçası buraya alınır, gerisi çıkarılır.

**14. Puanlama** — İsim **9**/10 · İç Tutarlılık **9**/10 · Atmosfer **9**/10 · Tekrar Dinlenebilirlik **8**/10 · Kimlik **8**/10 · Gereklilik **8**/10 → **Genel 85/100**

**15. Son karar** — **✅ Koru**

Tazelik %75 ile en canlı dördüncü liste ve 6 tür çeşidiyle en odaklı ikinci. Hans Zimmer 18 şarkının 8'ini taşıyor — kitaplığın en güçlü omurgalarından. Gece %0 ile hiç gece çalınmayan tek liste, sabah %40 ile net bir bağlamı var. Sıfır ölü şarkı. Doğru hamle `now I'm become the death`i buraya katmak: o liste ölü, bu canlı ve ikisi de Ludwig Göransson taşıyor.

**🧬 DNA** — *Özellik:* Hans Zimmer (134), John Powell (88), Ramin Djawadi (63) — film müziği bestecileri yalnız burada. **Gece %0** ile tek liste. En odaklı ikinci (6 tür). *Boşluk:* Epik/sinematik enstrümantal kaybolur; `Valhalla` fantezi enstrümantal ama Hollywood epiği değil. *Kimlik gücü:* **GÜÇLÜ**.

---

## 34. Anadolu Rock

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 17 şarkı · **63 dk** · Ort. şarkı 3 dk 55 sn

**2. Dinleme** — Toplam **305** · **30 gün: 0** · 6 ay: 16 · 1 yıl: 17 · **Tazelik %6** · Son: 2026-06-18 · Hiç dinlenmeyen: 1 (*Özlem* — Erkut Taçkın)

**3. Sanatçı** — En fazla şarkı: **Cem Karaca (12/17 = %71)**, Barış Manço (3), Barış Akarsu (1), Erkut Taçkın (1) · En çok dinlenen: **Cem Karaca (276)**, Barış Manço (16), Barış Akarsu (13) · **Yalnız 4 sanatçı**

**4. Tür** — pop %59 · rock %25 · anadolu rock %9 · 5 çeşit · **Karakter:** 1970'ler Anadolu rock. **Ortalama çıkış yılı 2002** (derleme sürümleri), **gerçek dönem 1975-1980.**

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %72 · **Skip %30 (en yüksek üçüncü)** · Shuffle %86 · Ort. süre 235 sn

**6. Atmosfer** — `nostaljik` · `isyan` · `şehir` · `kış`

**7. Bağlam** — Gece %5 · **Sabah %37** · Öğle %30 · Akşam %27 · Hafta sonu %26 · Yaz %14 · **Kış %54 (REKOR)** · Araba: 0

**Kış %54 — kitaplığın en keskin mevsim imzası.** Yaz %14.

**8. İç tutarlılık** — **Güçlü ama tek sanatçılı.** 5 tür çeşidi. Cem Karaca %71 — bu bir tür listesi değil, **bir sanatçı listesi.**

En uyumsuz: sapma yok. Tüm parçalar aynı dönemden ve sahneden.

**9. Çakışma** — `Retro` (4 ortak, %27, Cem Karaca) · `İstanbul` (3 ortak, %18, Cem Karaca).

**10. Kimlik cümlesi** — *"Kış sabahlarına ait Cem Karaca arşivi — adı 'Anadolu Rock' ama içeriği %71 tek sanatçı."*

**11. Güçlü yanlar** — **Kış imzası %54 ile kitaplık rekoru.** Cem Karaca (276) — 1970'ler kuşağının kitaplıktaki tek temsilcisi. Tür saflığı yüksek.

**12. Sorunlar** — **Son 30 günde 0 dinleme** · **Skip %30** — 17 şarkının 5'i istenmiyor · **17 şarkı, 4 sanatçı** — çok dar · Ad "Anadolu Rock" ama içerik Cem Karaca · `Retro` ile %27 örtüşme (aynı sanatçı)

**13. Öneriler** — **🔀 `Retro` ile birleştir.** Gerekçe: `Retro` da Cem Karaca merkezli (5 şarkı), ortalama çıkış yılı 2001, ikisi de nostalji listesi, 4 ortak şarkı, ikisi de donmuş. Birleşince 32 şarkılık tek bir "eski Türkçe/retro" listesi olur.
**Alternatif:** Ad "Cem Karaca" olarak değişip sanatçı arşivine dönüşür (`Saye` modeli).

**14. Puanlama** — İsim **6**/10 (içerik %71 tek sanatçı) · İç Tutarlılık **8**/10 · Atmosfer **8**/10 · Tekrar Dinlenebilirlik **3**/10 · Kimlik **6**/10 · Gereklilik **5**/10 → **Genel 60/100**

**15. Son karar** — **🔀 Birleştir**

Adı "Anadolu Rock" ama 17 şarkının 12'si Cem Karaca — bu bir tür listesi değil, sanatçı listesi. Son 30 günde sıfır dinleme, skip %30. Kış imzası %54 ile kitaplık rekoru kırıyor, ki bu değerli. `Retro` da Cem Karaca merkezli ve dört ortak şarkıları var; ikisi de nostalji, ikisi de donmuş. Birleşince 32 şarkılık tek bir retro listesi çıkar. Alternatif olarak `Saye` modelinde "Cem Karaca" arşivine dönüşebilir.

**🧬 DNA** — *Özellik:* **Kış imzası %54 ile kitaplık rekoru.** Cem Karaca (276) ve Barış Manço — 1970'ler Anadolu rock kuşağı. *Boşluk:* Orta — `Retro` (Cem Karaca 69) ve `İstanbul` (Cem Karaca 3 şarkı) kısmen taşıyor. *Kimlik gücü:* **ORTA**.

---

## 35. Retro

**1. Kimlik** — Ad: **"Retro "** *(sonda boşluk var — düzeltilmeli)* · 2026-07-02 → 2026-07-03 · 15 şarkı · **54 dk** · Ort. şarkı 3 dk 38 sn

**2. Dinleme** — Toplam **301** · **30 gün: 0** · 6 ay: 27 · 1 yıl: 49 · **Tazelik %16** · Son: 2026-06-18 · Hiç dinlenmeyen: 0

**3. Sanatçı** — En fazla şarkı: **Cem Karaca (5)**, Bob Dylan (1), Clint Black (1), Dolly Parton (1), George Strait (1), Gülden Karaböcek (1) · En çok dinlenen: **Cem Karaca (69)**, April Stevens (58), Nick Cave (42), Gülden Karaböcek (25), Hooverphonic (23) · Tek şarkılık: 10/11

**4. Tür** — pop %48 · rock %27 · alternatif %9 · film müzikleri %6 · 8 çeşit · **Ortalama çıkış yılı 2001 — kitaplığın en eski listesi.**

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %74 · **Skip %29** · Shuffle %84 · Ort. süre 218 sn

**6. Atmosfer** — `nostaljik` · `romantik` · `kış` · `sinematik`

**7. Bağlam** — Gece %2 · **Sabah %41** · Öğle %29 · Akşam %28 · Hafta sonu %30 · Yaz %13 · **Kış %33** · Araba: 0

**8. İç tutarlılık** — **Zayıf.** 15 şarkıda 8 tür ve iki ayrı dünya: (a) Türkçe retro (Cem Karaca, Gülden Karaböcek), (b) Amerikan country/folk (Dolly Parton, George Strait, Clint Black, Bob Dylan).

En uyumsuz: *Knockin' On Heaven's Door* (Dylan) · *Pickup Man* (Clint Black) · *The Mercy Seat - Live from KCRW* (Nick Cave) · *Adsız* (rock) · *Tamirci Çırağı* (Cem Karaca — rock etiketli ama listeye ait)

**9. Çakışma** — `Anadolu Rock` (4 ortak, %27, Cem Karaca).

**10. Kimlik cümlesi** — *"Kitaplığın en eski listesi (ort. 2001) — Türkçe retro ile Amerikan country'nin karıştığı 15 şarkı."*

**11. Güçlü yanlar** — Ortalama çıkış yılı 2001 ile **kitaplığın en eski listesi** — net bir dönem kimliği. April Stevens (58), Dolly Parton, George Strait yalnız burada.

**12. Sorunlar** — **Son 30 günde 0 dinleme** · **Skip %29** · **İki ayrı dünya** (Türkçe retro + Amerikan country) · 15 şarkı çok küçük · **Ad sonunda boşluk var** ("Retro ") — teknik hata

**13. Öneriler** — **🔀 `Anadolu Rock` ile birleştir.** Gerekçe: ortak Cem Karaca omurgası, 4 ortak şarkı, ikisi de nostalji/kış, ikisi de donmuş, ikisi de küçük (15+17). Birleşince 32 şarkılık "Retro / Eski" listesi. **Amerikan country parçaları** (Dolly Parton, George Strait, Clint Black) bu birleşmede ayrı değerlendirilmeli — ya çıkarılır ya ayrı küçük bir liste olur.
**Ad düzeltilmeli:** sondaki boşluk kaldırılmalı.

**14. Puanlama** — İsim **6**/10 · İç Tutarlılık **3**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **4**/10 · Kimlik **5**/10 · Gereklilik **4**/10 → **Genel 49/100**

**15. Son karar** — **🔀 Birleştir**

Son 30 günde sıfır dinleme, 15 şarkıda 8 tür ve iki ayrı dünya: Türkçe retro (Cem Karaca, Gülden Karaböcek) ile Amerikan country (Dolly Parton, George Strait). `Anadolu Rock` ile ortak Cem Karaca omurgası ve dört ortak şarkı var; ikisi de kış/nostalji, ikisi de donmuş, ikisi de küçük. Birleşme 32 şarkılık gerçek bir retro listesi üretir. Country parçaları bu birleşmeye dahil edilmemeli. Ayrıca adın sonundaki boşluk teknik bir hata, düzeltilmeli.

**🧬 DNA** — *Özellik:* **Kitaplığın en eski listesi (ort. 2001).** April Stevens, Dolly Parton, George Strait — Amerikan retro/country yalnız burada. *Boşluk:* Küçük — Cem Karaca `Anadolu Rock`ta daha güçlü. Country damarı kaybolur ama zaten hiç dinlenmiyor. *Kimlik gücü:* **ZAYIF**.

---

## 36. Ride or Die

**1. Kimlik** — 2026-07-02 → 2026-07-30 · 11 şarkı · **22 dk** · **Ort. şarkı 4 dk 23 sn (en uzun üçüncü)**

**2. Dinleme** — Toplam **178** · **30 gün: 0** · 6 ay: 40 · 1 yıl: 79 · **Tazelik %44** · Son: 2026-06-11 · **Hiç dinlenmeyen: 6 (%55 — rekor oran)**

Ölü şarkılar: *Act A Fool* (Ludacris) · *Click Click Boom* (Saliva) · *Hands In The Air* (8Ball) · *Rollin' On 20's* (Lil' Flip) · *Six Days - Remix* (DJ Shadow) · *We Own It (Fast & Furious)* (2 Chainz)

**3. Sanatçı** — En fazla şarkı: **Don Omar (2)**, diğerleri 1'er · En çok dinlenen: **Don Omar (97)**, Ice Cube (42), 2Pac (31), Teriyaki Boyz (8), DJ Shadow (0)

**4. Tür** — **hip-hop %46** · pop %13 · film müzikleri %13 · rock %7 · latin %7 · 10 çeşit · **Karakter:** *Hızlı ve Öfkeli* film serisi soundtrack'i

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %73 · **Skip %33 (en yüksek ikinci)** · **Shuffle %95 (REKOR — en yüksek)** · Ort. süre 263 sn

**6. Atmosfer** — `enerjik` · `yolculuk` · `isyan` · `şehir`

**7. Bağlam** — Gece %2 · Sabah %27 · Öğle %35 · **Akşam %36** · **Hafta sonu %19 (en düşük)** · Yaz %11 · Kış %29 · Araba: 2

**8. İç tutarlılık** — 11 şarkının 6'sı hiç dinlenmemiş — değerlendirme zor. Gerçekte çalışan 5 şarkı: Don Omar (*Danza Kuduro*, *Bandoleros*), Ice Cube, 2Pac, Teriyaki Boyz (*Tokyo Drift*).

**9. Çakışma** — Anlamlı çakışma yok. *(Six Days - Remix* `Bariyere girmelik`te de var ve ikisinde de hiç dinlenmemiş.)*

**10. Kimlik cümlesi** — *"Hızlı ve Öfkeli soundtrack'i — 11 şarkının 6'sı hiç açılmamış, 5'i çalışıyor."*

**11. Güçlü yanlar** — Don Omar (97) yalnız burada. Tazelik %44 — çalışan 5 şarkı gerçekten dinleniyor. Net bir kavram (film serisi).

**12. Sorunlar** — **6/11 hiç dinlenmemiş (%55 — kitaplığın en kötü oranı)** · **Skip %33** · **Shuffle %95** — hiç sırayla dinlenmiyor · 11 şarkı çok küçük · Son 30 günde 0 dinleme

**13. Öneriler** — **🔧 İçerik temizliği** (acil). 6 ölü şarkı çıkarılırsa geriye 5 şarkı kalır — o zaman liste değil, kısayol olur. **İki yol:** (a) 6 ölü çıkarılıp liste **büyütülür** (gerçek Fast&Furious soundtrack'inden ekleme); (b) kalan 5 şarkı `Bariyere girmelik`e taşınır (ikisi de hız/adrenalin, ortak *Six Days*) ve liste silinir. **Önerim (b)** — 11 şarkının 6'sı ölüyken listeyi büyütmek yatırım gerektirir, karşılığı belirsiz.

**14. Puanlama** — İsim **8**/10 · İç Tutarlılık **5**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **3**/10 · Kimlik **5**/10 · Gereklilik **3**/10 → **Genel 52/100**

**15. Son karar** — **🔧 Yeniden Düzenle**

11 şarkının 6'sı hiç dinlenmemiş — kitaplığın en kötü oranı (%55). Skip %33 ve shuffle %95 ile hiç sırayla dinlenmiyor. Çalışan yalnız 5 şarkı var: Don Omar, Ice Cube, 2Pac, Teriyaki Boyz. Ölüler çıkarılırsa geriye liste değil kısayol kalır. En temiz çözüm bu 5 şarkıyı `Bariyere girmelik`e taşımak — ikisi de hız/adrenalin listesi ve ortak bir şarkıları var. Büyütmek de mümkün ama karşılığı belirsiz bir yatırım.

**🧬 DNA** — *Özellik:* Don Omar (97), Ice Cube, 2Pac — Amerikan/Latin rap yalnız burada. **Shuffle %95 ile rekor.** *Boşluk:* Küçük — 5 çalışan şarkı `Bariyere girmelik`e taşınabilir. *Kimlik gücü:* **ZAYIF.**

---

## 37. I'm the man

**1. Kimlik** — 2026-07-02 → 2026-07-03 · **3 şarkı (en küçük)** · **12 dk** · Ort. şarkı 3 dk 58 sn

**2. Dinleme** — Toplam **94** · 30 gün: 2 · 6 ay: 49 · 1 yıl: 55 · **Tazelik %59** · Son: 2026-07-14 · Hiç dinlenmeyen: 0 · **Şarkı başına 31 dinleme**

**3. Sanatçı** — Buffalo Fuzz (56), Nicholas Britell (36), Nick Cave & The Bad Seeds (2)

**4. Tür** — rock %55 · film müzikleri %27 · alternatif %14 · **4 tür çeşidi**

**5. Ses karakteristiği** *(davranış)* — Tamamlanma %78 · Skip %23 · Shuffle %84 · Ort. süre 238 sn

**6. Atmosfer** — `öfkeli` · `sinematik` · `isyan` · `karanlık`

Ad Jehnny Beth'in *I'm The Man* şarkısından (Peaky Blinders). İçerikte o şarkı **yok** — o `Small Heath Riffles`te ve orada hiç dinlenmemiş.

**7. Bağlam** — **Gece %0** · **Sabah %43** · Öğle %35 · Akşam %22 · **Hafta sonu %15 (en düşük)** · Yaz %20 · **Kış %39** · Araba: 0

**8. İç tutarlılık** — 3 şarkı için değerlendirilemez. Buffalo Fuzz (garage rock) + Nicholas Britell (*Succession* teması) + Nick Cave — üç ayrı dünya.

**9. Çakışma** — Anlamlı çakışma yok. *(Nicholas Britell `Soundtracks`te de var.)*

**10. Kimlik cümlesi** — *"Üç şarkılık bir kısayol — adını taşıdığı şarkı bile içinde yok."*

**11. Güçlü yanlar** — Tazelik %59 — çalışıyor. Buffalo Fuzz (56) yalnız burada. Sıfır ölü şarkı.

**12. Sorunlar** — **3 şarkı — liste değil** · Ad, içermediği bir şarkıdan geliyor · Üç şarkı üç ayrı türde · Hafta sonu %15 — çok dar kullanım

**13. Öneriler** — **🔀 Dağıt.** Buffalo Fuzz → `Blues` (garage rock damarı) · Nicholas Britell (*Succession*) → `Soundtracks` (zaten Britell var) · Nick Cave → `Small Heath Riffles` (Nick Cave orada). Liste silinir.
**Alternatif:** Jehnny Beth'in *I'm The Man*'i `Small Heath Riffles`ten buraya taşınıp liste büyütülür — ama 3 şarkı için bu yatırım gereksiz.

**14. Puanlama** — İsim **5**/10 · İç Tutarlılık **3**/10 · Atmosfer **6**/10 · Tekrar Dinlenebilirlik **7**/10 · Kimlik **3**/10 · Gereklilik **2**/10 → **Genel 43/100**

**15. Son karar** — **🔀 Birleştir** (dağıtarak)

Üç şarkı bir liste değil ve üçü üç ayrı türde: garage rock, *Succession* teması, Nick Cave. Adını taşıdığı şarkı (Jehnny Beth — *I'm The Man*) listede bile yok; o `Small Heath Riffles`te duruyor ve orada hiç dinlenmemiş. Tazelik %59 ile çalışıyor ama bu üç şarkının üç ayrı eve dağıtılmasına engel değil: Buffalo Fuzz → `Blues`, Britell → `Soundtracks`, Nick Cave → `Small Heath Riffles`.

**🧬 DNA** — *Özellik:* Buffalo Fuzz (56) yalnız burada. Bunun dışında yok. *Boşluk:* Neredeyse yok — üç şarkı üç ayrı listeye taşınabilir. *Kimlik gücü:* **ÇOK ZAYIF.**

---

## 38. now I'm become the death

**1. Kimlik** — 2026-07-02 → 2026-07-03 · 25 şarkı · **76 dk** · Ort. şarkı 3 dk 02 sn
*(Ad: Oppenheimer'ın Bhagavad Gita alıntısı — "Now I am become Death, the destroyer of worlds.")*

**2. Dinleme** — Toplam **91** · 30 gün: 4 · 6 ay: 8 · 1 yıl: 25 · **Tazelik %27** · Son: 2026-07-14 · **Hiç dinlenmeyen: 5** (*Atmospheric Ignition*, *Colonel Pash*, *Dr. Hill*, *Los Alamos*, *The Trial* — hepsi Ludwig Göransson)

**3. Sanatçı** — **Ludwig Göransson (24/25 = %96)** + ONE PROJECT (1) · En çok dinlenen: Göransson (89), ONE PROJECT (2) · **2 sanatçı**

**4. Tür** — rock %56 · film müzikleri %30 · ambient %11 · 5 çeşit · **Karakter:** *Oppenheimer* film müziği — tek albüm

**5. Ses karakteristiği** *(davranış)* — **Tamamlanma %52 (en düşük ikinci)** · **Skip %55 (en yüksek ikinci)** · **Shuffle %59 (en düşük üçüncü)** · Ort. süre 227 sn

⚠ **Skip %55 + tamamlanma %52:** Bu liste açılıyor, birkaç saniye dinleniyor, geçiliyor. Film müziği bir albüm olarak dinlenmeye uygun değil — sahne müziği bağlamsız çalışmıyor.

**6. Atmosfer** — `karanlık` · `sinematik` · `odak` · `umutsuz`

**7. Bağlam** — Gece %3 · **Sabah %53 (REKOR)** · Öğle %16 · Akşam %27 · **Hafta sonu %43 (REKOR)** · **Yaz %48** · Kış %4 · Araba: 0

**8. İç tutarlılık** — **Mükemmel (tek albüm) ama işlevsiz.** %96 tek sanatçı. Sorun tutarlılık değil, **dinlenebilirlik**.

En uyumsuz: yok — hepsi aynı albümden.

**9. Çakışma** — `Soundtracks` (3 ortak, %17, Göransson).

**10. Kimlik cümlesi** — *"Oppenheimer soundtrack'inin tamamı — bir liste değil, saklanmış bir albüm."*

**11. Güçlü yanlar** — Kavramsal netlik (tek albüm, tam). Ad çok güçlü.

**12. Sorunlar** — **Skip %55, tamamlanma %52** — kitaplığın en işlevsiz iki metriği · **5 hiç dinlenmemiş şarkı** · Toplam 91 dinleme — 25 şarkı için çok az (şarkı başına 3,6) · **Bu bir playlist değil, bir albüm** — Spotify'da albüm olarak zaten var

**13. Öneriler** — **🗃 Arşive kaldır** ya da **🔀 `Soundtracks`e indir.** Gerekçe: film müziği albümü playlist olarak çalışmıyor (skip %55 kanıt). En iyi 4-5 parça (*Can You Hear The Music*, *Trinity*, *American Prometheus*) `Soundtracks`e taşınmalı — orada zaten 3 Göransson parçası var ve o liste canlı (%75 tazelik). Kalan 20 parça albüm olarak dinlenmeli, playlist olarak değil.

**14. Puanlama** — İsim **10**/10 · İç Tutarlılık **10**/10 · Atmosfer **7**/10 · Tekrar Dinlenebilirlik **1**/10 · Kimlik **6**/10 · Gereklilik **3**/10 → **Genel 62/100**

**15. Son karar** — **🗃 Arşive Kaldır**

Skip %55 ve tamamlanma %52 — kitaplığın en işlevsiz iki metriği. Sebep içerik kalitesi değil, format: film müziği sahne bağlamı olmadan çalışmıyor, 25 parçanın 5'i hiç açılmamış. Bu bir playlist değil, saklanmış bir albüm ve Spotify'da zaten albüm olarak var. En iyi 4-5 parça `Soundtracks`e taşınmalı — orada zaten üç Göransson parçası var ve o liste %75 tazelikle canlı. Adı kitaplığın en güçlüsü, o yüzden silinmemeli.

**🧬 DNA** — *Özellik:* Tek albümlük liste olması. Ama bu bir *kusur* — Spotify'da albüm zaten var. *Boşluk:* Yok — `Soundtracks` Göransson'u zaten taşıyor. *Kimlik gücü:* **ZAYIF** (playlist olarak), **GÜÇLÜ** (albüm olarak).

---

## 39. O yana da bu yana da sallan

**1. Kimlik** — 2026-07-02 → 2026-07-03 · 19 şarkı · **49 dk** · Ort. şarkı 3 dk 31 sn

**2. Dinleme** — Toplam **61 (en düşük)** · **30 gün: 0** · **6 ay: 0** · 1 yıl: 9 · **Tazelik %15** · **Son dinlenme: 2025-10-30 (9 ay önce)** · **Hiç dinlenmeyen: 5**

Ölü şarkılar: *10. Yıl Marşı*, *Biz Atatürk Gençleriyiz*, *Gençlik Marşı*, *İzmir Marşı* (TSK Armoni Mızıkası) · *Dombıra* (Arslanbek Sultanbekov)

**3. Sanatçı** — En çok dinlenen: Engin Arslan (13), TSK Bando (6), Sema (6), Turan Ethno-Folk Ensemble (6), Mehter (5) · Tek şarkılık: **13/15** · **Şarkı başına 3,2 dinleme (en düşük)**

**4. Tür** — folk %29 · pop %19 · film müzikleri %18 · hip-hop %14 · alternatif %14 · 7 çeşit · **Karakter:** Marş / Türk-Turan folk / mehter

**5. Ses karakteristiği** *(davranış)* — **Tamamlanma %48 (EN DÜŞÜK)** · **Skip %61 (EN YÜKSEK)** · **Shuffle %30 (en düşük ikinci)** · Ort. süre 211 sn

⚠ **Kitaplığın en kötü iki metriği aynı listede.** Skip %61: her 5 şarkıdan 3'ü atlanıyor. Tamamlanma %48: yarısına bile gelinmiyor.

**6. Atmosfer** — `nostaljik` · `enerjik` · `isyan` — ama veri hiçbirini doğrulamıyor

**7. Bağlam** — Gece %3 · **Sabah %48** · Öğle %41 · **Akşam %8 (en düşük)** · **Hafta sonu %16** · Yaz %26 · Kış %16 · Araba: 0

**8. İç tutarlılık** — **Kitaplığın en zayıfı.** 19 şarkıda 7 tür ve üç ayrı dünya: (a) askeri marşlar (TSK Bando, Mehter), (b) Turan/Orta Asya folk (Dombıra, Ер Тұран, Arslanbek Sultanbekov), (c) alakasız parçalar (*Fikrimin İnce Gülü* — hip-hop, *Atatürk'ün 10. Yıl Nutku*).

En uyumsuz: neredeyse tamamı birbirine uyumsuz.

**9. Çakışma** — Yok.

**10. Kimlik cümlesi** — *"Marş, mehter ve Turan folk'unun karıştığı, 9 aydır açılmamış 19 şarkılık deneme."*

**11. Güçlü yanlar** — Kitaplıkta bu türün tek örneği. Bunun dışında ölçülebilir bir güç yok.

**12. Sorunlar** — **Son 6 ayda 0 dinleme, son dinlenme 9 ay önce** · **Skip %61 (rekor)** · **Tamamlanma %48 (rekor düşük)** · **5 hiç dinlenmemiş şarkı** · **Şarkı başına 3,2 dinleme (rekor düşük)** · Üç ayrı dünya karışmış · Ad içerikle ilgisiz

**13. Öneriler** — **🗑 Sil** (birincil).
Gerekçe: 39 liste içinde silinmesi önerilen tek liste ve gerekçesi tek bir metrik değil, **hepsi birden**: 6 ayda 0 dinleme, skip %61, tamamlanma %48, şarkı başına 3,2 dinleme, 5 ölü şarkı, sıfır çakışma (yani hiçbir şeyi beslemiyor), sıfır iç tutarlılık.
**Alternatif (Efendim isterse): 🗃 arşive kaldır** — duygusal/kültürel değeri varsa saklanabilir. Ama işlevsel olarak ölü.

**14. Puanlama** — İsim **5**/10 · İç Tutarlılık **1**/10 · Atmosfer **3**/10 · Tekrar Dinlenebilirlik **1**/10 · Kimlik **3**/10 · Gereklilik **1**/10 → **Genel 23/100 (en düşük)**

**15. Son karar** — **🗑 Sil**

39 liste içinde silinmesi önerilen tek liste ve gerekçe tek bir metrik değil, hepsi birden: son 6 ayda sıfır dinleme, son dinlenme 9 ay önce, skip %61 ve tamamlanma %48 ile iki kitaplık rekoru, 19 şarkının 5'i hiç açılmamış, şarkı başına 3,2 dinleme. İçerik de dağınık: askeri marşlar, Turan folk ve alakasız parçalar aynı listede. Hiçbir listeyle çakışmıyor, yani silinmesi başka bir listeyi zayıflatmaz. Kültürel/duygusal bir değeri varsa arşive alınabilir — bu, veriden çıkarılamayacak bir karar.

**🧬 DNA** — *Özellik:* Marş/mehter/Turan folk — kitaplıkta tek. Ama bu bir kimlik değil, bir **istisna**. *Boşluk:* İşlevsel olarak yok — 9 aydır açılmıyor, silinse fark edilmez. *Kimlik gücü:* **YOK.** DNA sorusuna cevap verilemiyor ve bu, silme kararının kanıtı.

---

# GENEL SONUÇ

## Kararların dağılımı

| Karar | Sayı | Playlistler |
|---|---|---|
| ✅ **Koru** | 11 | Benimle Kayboldun · Summer Hits · bi'bar çıkışı · İstanbul · Türkçe Pop · Tragedy · Bilemiyorum Altan · El Clásico · Nowadays · Bariyere girmelik · PONK · Soundtracks |
| 🔧 **Yeniden Düzenle** | 10 | workout · Araba · Sarıyo · 4:am · Blues · study · Small Heath Riffles · Atmosphere · Hope · Amalfi · Ride or Die |
| 🔀 **Birleştir** | 8 | Grace's Secret→Summer Hits · space+Chill · Take me instead+Scream · Anadolu Rock+Retro · I'm the man→dağıt |
| 🗃 **Arşive Kaldır** | 6 | TrapSoul · Saye · explicit content · Underground · Valhalla · now I'm become the death |
| ✂ **Böl** | 2 | Metalcore · (workout alternatif) |
| 🗑 **Sil** | 1 | O yana da bu yana da sallan |

## En yüksek ve en düşük puanlar

| Sıra | Playlist | Puan |
|---|---|---|
| 1 | **Benimle Kayboldun** | 91 |
| 2 | **Nowadays** | 90 |
| 3 | **Türkçe Pop** | 88 |
| 4 | **Summer Hits** | 87 |
| 4 | **bi'bar çıkışı** | 87 |
| … | … | … |
| 36 | Chill | 45 |
| 37 | I'm the man | 43 |
| 38 | **O yana da bu yana da sallan** | 23 |

## Rekorlar tablosu

| Metrik | Rekortmen | Değer |
|---|---|---|
| En yüksek tazelik | **Amalfi** | %85 |
| En düşük shuffle (sıralı dinleme) | **Nowadays** | %39 |
| En yüksek tamamlanma | **Nowadays** | %91 |
| En düşük skip | **Nowadays** | %7 |
| En yüksek gece oranı | **study** | %18 |
| En yüksek sabah oranı | **Bariyere girmelik** | %43 |
| En yüksek yaz oranı | **Nowadays** | %69 |
| En yüksek kış oranı | **Anadolu Rock** | %54 |
| En yüksek araba kesişimi | **Summer Hits** | 48 |
| En yüksek tür saflığı | **Türkçe Pop** | pop %73 |
| En az tür çeşidi | **Amalfi** | 5 |
| En çok tür çeşidi | **workout** | 22 |
| En uzun şarkılar | **study** | 345 sn |
| En kısa şarkılar | **PONK** | 130 sn |
| En çok ölü şarkı | **Small Heath Riffles** | 22 |
| En kötü ölü oranı | **Ride or Die** | %55 |
| En büyük çakışma | **Amalfi ⊂ Summer Hits** | %71 |

## Rosso'nun öneri motoru için beş çıkarım

**1. Liste adından bağlam çıkarılamaz.** İki net karşı örnek: `4:am` gece listesi değil (%8), `Araba` araba listesi değil (kesişim 19 vs Summer Hits 48). Motor **davranışa** güvenmeli, ada değil.

**2. Shuffle oranı bir liste tipini ayırt ediyor.** 39 listenin 38'i %72-95 arası; `Nowadays` %39. Bu, "havuz" ile "akış" arasındaki farkı ölçen tek metrik. Bir listenin sıralı mı yoksa karışık mı dinlendiği, ona nasıl öneri yapılacağını belirler.

**3. Tazelik, boyuttan bağımsız.** En büyük üç liste (TrapSoul 7.420, Metalcore 5.106, Saye 4.095) donmuş; en canlı üçü (Amalfi 767, Bariyere girmelik 783, Nowadays 877) küçük. **Motor "çok dinlenmiş" ile "hâlâ dinleniyor" arasında ayrım yapmalı.**

**4. Hiç dinlenmemiş şarkılar bir sinyaldir.** 39 listede toplam **~90 ölü şarkı.** Bunlar "keşif kuyruğu" — kullanıcının niyeti ile davranışı arasındaki fark. Motor bunları öneri girdisi olarak kullanmamalı (dinlenmemiş = beğenilmiş değil), ama **hatırlatma** olarak sunabilir.

**5. Tür ölçümü duygusal tutarlılığı yakalayamıyor.** `Tragedy` 13 türe yayılmış ama duygusal olarak kitaplığın en tutarlı listelerinden. Motor yalnız tür benzerliğine dayanırsa bu tür listeleri "dağınık" sayar ve yanlış öneri verir.

## Efendim'e sorular

Veri içeriği ölçebiliyor, hikâyeyi ölçemiyor. Şu isimler neye referans?

1. **Saye** — 35 şarkının 33'ü Elyas & Taha; ad ne anlama geliyor?
2. **Grace's Secret** — içerikle bağlantısı görünmüyor
3. **Bilemiyorum Altan** — bir replik mi?
4. **Sarıyo** — "sarıyor" argosu mu, yoksa başka bir şey mi?
5. **Nowadays** açıklaması — *"Sonsuz eksi bir: hayatın adı"* — kitaplıktaki tek açıklama, ve liste kitaplığın en sağlıklısı. Bu tesadüf mü?

Karar soruları:

6. **Sarıyo** bilinçli bir keşif havuzu mu? Öyleyse dağınıklığı korunmalı.
7. **Amalfi** ayrı mı kalsın (ayrıştırarak) yoksa `Summer Hits`e mi katılsın?
8. **O yana da bu yana da sallan** — kültürel/duygusal değeri var mı? Varsa silinmez, arşive alınır.
