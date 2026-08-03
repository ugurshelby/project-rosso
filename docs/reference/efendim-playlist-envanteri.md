# Efendim'in Playlist Envanteri

> **Kim:** Uğur Acıelma (`holocraftai@gmail.com` · Spotify `muhmmt_msn@outlook.com`)
> **Kapsam:** Elle kurulmuş **39 playlist**. Rosso'nun ürettiği 74 dönemsel arşiv (`2023 · Mart` vb.) hariç.
> **Veri:** Spotify ZIP export · 2017-11-03 → 2026-06-23 · 122.996 dinleme olayı
> **Ölçüm tarihi:** 2026-08-03 — ⚠ *Sayılar bu tarihe aittir. Karar anında yeniden ölç (project rules §6.1).*

---

## Ölçüm yöntemi

| Sütun | Nasıl hesaplandı |
|---|---|
| **Dinleme** | Listedeki şarkıların tüm zamanlardaki toplam çalınması (liste üzerinden değil, şarkı üzerinden — Spotify hangi bağlamda çalındığını export'a yazmıyor) |
| **Taze %** | Son 1 yıldaki (2025-08 →) dinlemenin toplama oranı. Listenin hâlâ yaşayıp yaşamadığını gösterir |
| **Gece %** | 00:00–05:59 arası dinleme oranı (Europe/Istanbul) |
| **Omurga** | Listede en çok şarkısı olan sanatçılar |

**İki zorunlu düzeltme uygulandı:**
1. `played_at` şarkının **bitiş** anıdır → başlangıç = `played_at - ms_played`. Düzeltilmezse gece dinlemesi şişer.
2. `reason_start='unknown'` kayıtlar elendi (gerçek dinleme değil, önizleme/takılı cihaz gürültüsü).

---

## 1. Ruh hâli listeleri — isim bir sahne kuruyor

Bu grup Efendim'in playlist dilinin özü: liste adı türü değil, **anı** tarif ediyor.

| Liste | Şarkı | Omurga | Dinleme | Taze | Gece |
|---|---|---|---|---|---|
| **Benimle Kayboldun** | 61 | Madrigal, Dolu Kadehi Ters Tut, Adamlar, Elyas & Taha | 5.457 | %13 | %8,2 |
| **bi'bar çıkışı** | 59 | Adamlar, Skapova, Mavi Gri, Yüzyüzeyken Konuşuruz | 3.444 | %6 | %8,8 |
| **Grace's Secret** | 37 | Madrigal, Batuhan Kordel, Mavi Gri, Selin | 3.621 | %21 | %4,7 |
| **4:am** | 29 | Mavi, Dolu Kadehi Ters Tut, Aspova, Skapova | 2.900 | %13 | %7,2 |
| **Sarıyo** | 46 | Adamlar, Ati242, 163, Şehinşah | 3.153 | %12 | %4,9 |
| **Tragedy** | 18 | TumaniYO, Jacob Lee, Currents | 1.094 | %37 | %6,9 |
| **Hope** | 13 | Palaye Royale, Cigarettes After Sex, Beach Weather | 873 | %13 | %3,9 |
| **Take me instead** | 13 | Holding Absence, Chase Atlantic, Sixlight | 767 | %7 | %8,6 |
| **Scream** | 5 | Apocalyptica, Currents, Sixlight, Skapova | 488 | %8 | %7,4 |
| **I'm the man** | 3 | Buffalo Fuzz, Nicholas Britell, Nick Cave | 91 | %57 | %0 |

**Gözlem — isim ile davranış çelişkisi:** `4:am` adına rağmen gece oranı %7,2 ile ortalamanın altında; gerçek gece listesi `study` (%18,4). İsim bir *niyeti* anlatıyor, dinleme başka şey söylüyor. Bu, öneri motoru için kritik: **liste adına göre bağlam çıkarımı yapılamaz, ölçüm şart.**

---

## 2. Bağlam listeleri — belirli bir ana ait

| Liste | Şarkı | Omurga | Dinleme | Taze | Gece |
|---|---|---|---|---|---|
| **workout** | 125 | Imminence (25), Zero 9:36, Currents, GHØSTKID | 5.749 | %11 | %1,9 |
| **Araba** | 54 | Madrigal, M Lisa, Bengü, Derya Uluğ, Adamlar | 4.159 | %25 | %4,7 |
| **study** | 62 | April Rain (19), CLANN, Sleep Dealer, Crows in the Rain | 1.476 | %2 | **%18,4** |
| **Chill** | 50 | Chase Atlantic, The Neighbourhood, mehro, Barrie | 996 | %2 | %10,6 |
| **Summer Hits** | 52 | Madrigal, Selin, Motive, Mavi Gri, Sade | 4.988 | %37 | %3,9 |
| **Bariyere girmelik** | 16 | Bengü, DJ Shadow, Don Omar, Ed Sheeran | 775 | **%77** | %1,4 |
| **Amalfi** | 14 | Sade, Derik Fein, INNA, Julio Iglesias, Madonna | 671 | **%83** | %2,7 |
| **Ride or Die** | 11 | Don Omar, 2Pac, Ice Cube, Lil' Flip | 178 | %46 | %2,2 |

**Gözlem — "Araba" bir gece listesi değil, sabah listesi.** Gece %4,7; sabah (07–10) %25,7. `car_sessions` tablosu doğruluyor: 114 araç oturumunun yalnızca **2'si** gece 00–05 arasında (32 sabah · 42 öğleden sonra · 38 akşam).

**Gözlem — en taze iki liste:** `Amalfi` (%83) ve `Bariyere girmelik` (%77). Dinlemenin dörtte üçünden fazlası son bir yılda. Bunlar şu anki hayatın listeleri.

---

## 3. Tür listeleri — klasik kütüphane mantığı

| Liste | Şarkı | Omurga | Dinleme | Taze | Gece |
|---|---|---|---|---|---|
| **Metalcore** | 232 | Three Days Grace, Skillet, From Ashes to New, I Prevail | 5.099 | %2 | %2,9 |
| **explicit content** | 91 | Pop Smoke (26), Polo G, Jack Harlow, 6LACK | 2.406 | %3 | %4,7 |
| **Underground** | 79 | Unaverage Gang (18), BONES (12), Night Lovell (10) | 1.815 | %2 | %4,0 |
| **TrapSoul** | 75 | Chef Bi (17), Kiofly, Fredd, Vento, Dest | 7.405 | %3 | %6,9 |
| **Türkçe Pop** | 62 | Bengü, Murat Dalkılıç, Kenan Doğulu, Göksel, Hande Yener | 2.100 | **%69** | %1,5 |
| **Blues** | 43 | Reignwolf (10), KALEO, The Blue Stones, Black Pistol Fire | 1.506 | %11 | %4,1 |
| **PONK** | 27 | OBLXKQ, RXLZQ, akiaura, Kiraw, Lil Revive | 676 | %6 | %3,1 |
| **space** | 43 | Chase Atlantic, Boy In Space, Joshua Golden | 1.116 | %15 | %7,6 |
| **Anadolu Rock** | 19 | Cem Karaca (12), Barış Manço, Barış Akarsu | 305 | %6 | %5,2 |
| **Retro** | 15 | Cem Karaca, Bob Dylan, Dolly Parton, Gülden Karaböcek | 301 | %16 | %2,3 |

**Gözlem — TrapSoul en çok dinlenen liste (7.405) ama tazelik %3.** Bu listenin şarkıları bir dönemin merkeziydi, artık değil. `Metalcore` (%2), `Underground` (%2) aynı durumda: **büyük ama donmuş.**

**Gözlem — `Türkçe Pop` tersine hareket ediyor:** 2.100 dinlemenin %69'u son bir yılda. Ortalama çıkış yılı 2013 — eski müzik, yeni ilgi. Bir geri dönüş yaşanıyor.

---

## 4. Atmosfer / enstrümantal listeler

| Liste | Şarkı | Omurga | Dinleme | Taze | Gece |
|---|---|---|---|---|---|
| **Valhalla** | 67 | Peter Gundry (24), Dzivia, CLANN, Osi And The Jupiter | 1.719 | %2 | %10,0 |
| **𝑬𝒍 𝑪𝒍á𝒔𝒊𝒄𝒐** | 27 | Chopin (5), Evgeny Grinko, Jacob's Piano, Satie | 979 | %4 | %9,3 |
| **Atmosphere** | 23 | Thurisaz, Evgeny Grinko, CLANN, Cecilia Krull | 1.023 | %11 | %9,8 |
| **Soundtracks** | 18 | Hans Zimmer (8), John Powell, Ludwig Göransson, Djawadi | 348 | **%74** | %0 |
| **now I'm become the death** | 25 | Ludwig Göransson (24) — *Oppenheimer soundtrack* | 87 | %24 | %2,3 |

**Gözlem — bu grup gece kümesi.** `Valhalla` %10, `Atmosphere` %9,8, `El Clásico` %9,3 — hepsi ortalamanın üstünde. Enstrümantal müzik geceye ait.

**Gözlem — `now I'm become the death` tek albümlük:** 25 şarkının 24'ü Ludwig Göransson (Oppenheimer). Bu bir liste değil, **bir albümün saklanmış hâli.**

---

## 5. Sanatçı / kimlik listeleri

| Liste | Şarkı | Omurga | Dinleme | Taze | Gece |
|---|---|---|---|---|---|
| **Saye** | 41 | **Elyas & Taha (33/41)** | 4.068 | %2 | %9,1 |
| **Small Heath Riffles** | 61 | PJ Harvey, Nick Cave, Anna Calvi, Radiohead (*Peaky Blinders*) | 1.250 | %3 | %5,8 |
| **Bilemiyorum Altan** | 40 | Second (10), 163, Dengesiz Herifler, Belki Biraz | 1.129 | %4 | %3,0 |
| **İ𝒔𝒕𝒂𝒏𝒃𝒖𝒍** | 23 | Madrigal, Cem Karaca, Sera Savaş, Aspova, Ravend | 2.532 | %4 | %8,7 |
| **Nowadays** | 32 | Motive, The Midnight, Yung Ouzo, Kavinsky, Rosenfeld | 379 | %45 | %6,3 |
| **O yana da bu yana da sallan** | 19 | TSK Armoni Mızıkası, Arslanbek Sultanbekov, Atatürk | 61 | %15 | %3,3 |

**Gözlem — `Saye` bir sanatçı arşivi:** 41 şarkının 33'ü Elyas & Taha. 4.068 dinleme ile en yoğun listelerden biri ama tazelik %2 — **kapanmış bir dönem.**

**Gözlem — `Nowadays` (açıklaması: *"Sonsuz eksi bir: hayatın adı"*) tek açıklamalı liste** ve %45 tazelikle canlı. Synthwave/retrowave ağırlıklı (The Midnight, Kavinsky, Rosenfeld). Şu an inşa hâlinde bir liste.

---

## Envanterin söyledikleri

**1. Üç ayrı adlandırma dili var.**
- *Tür* (Metalcore, Blues, Türkçe Pop) — kütüphane mantığı
- *Bağlam* (workout, study, Araba) — durum mantığı
- *Cümle* (bi'bar çıkışı, Benimle Kayboldun, Bilemiyorum Altan, O yana da bu yana da sallan) — anlatı mantığı

Üçüncü grup Rosso'nun ilgilendiği yer: liste adı bir **an** tarif ediyor, bir kategori değil.

**2. Listelerin çoğu donmuş.** 39 listenin 22'sinde tazelik ≤ %15. En büyük listeler (TrapSoul 7.405, Metalcore 5.099, Saye 4.068) neredeyse tamamen geçmişte kalmış. Bunlar silinmeli değil — **arşiv olarak sunulmalı**, canlı liste gibi değil.

**3. Altı liste canlı:** Amalfi (%83), Bariyere girmelik (%77), Soundtracks (%74), Türkçe Pop (%69), I'm the man (%57), Ride or Die (%46), Nowadays (%45).

**4. İsim, bağlamı garanti etmiyor.** `4:am` gece listesi değil; `Araba` gece değil sabah listesi. **Öneri motoru liste adından bağlam çıkarmamalı** — dinleme saatinden çıkarmalı.

**5. Dört liste terk edilmiş sayılabilir** (≤ 100 dinleme): `I'm the man` (3 şarkı), `now I'm become the death`, `O yana da bu yana da sallan` (son dinleme 2025-10-30). `Scream` 5 şarkıyla küçük ama 488 dinlemeyle canlı — küçük ≠ ölü.

---

## Açık sorular (Efendim'e)

1. `Saye`, `Grace's Secret`, `Bilemiyorum Altan`, `Sarıyo` — bu isimler neye referans? Envanter içeriği ölçtü, **hikâyesini ölçemez.**
2. Donmuş büyük listeler (TrapSoul, Metalcore, Saye) arşiv olarak mı sunulsun, yoksa tazelenme mi önerilsin?
3. `Amalfi` ve `Bariyere girmelik` neden bu kadar canlı — yeni bir dönem mi başladı?
