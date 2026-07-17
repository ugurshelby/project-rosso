# ChatGPT — Test Profilleri

## Test Kullanıcısı 01

### Sosyal Profil

| Alan | Değer |
|---|---|
| Username | berkay.wav |
| Display Name | Berkay |
| Yaş | 24 |
| Cinsiyet | Erkek |
| İlgilendiği Cinsiyet | Kadın |
| Şehir | Ankara |
| Üniversite | ODTÜ |
| Bölüm | Bilgisayar Mühendisliği |
| Bio | "Arabada playlist yapmak terapi gibi." |
| İlgi Alanları | Formula 1, Fotoğrafçılık, Kahve, Analog kameralar |

### Profil Promptları

**Bir günü tekrar yaşayacak olsan?**
> Sonbaharda yağmurlu bir İstanbul günü.

**Birlikte yapılacak en iyi aktivite?**
> Gece arabayla şehir turu.

### Dinleme Kimliği

**Ana Türler**

- Indie Pop
- Alternative Rock
- Dream Pop
- Synthwave

**Favori Sanatçılar**

- The Neighbourhood
- Arctic Monkeys
- Cigarettes After Sex
- The 1975
- Joji
- Lana Del Rey

### Davranış

- %18 shuffle
- Şarkıları bitirme oranı %93
- Gece 22.00–02.00 arasında aktif
- Playlist odaklı

### Ortak Şarkılar

- `505|arctic monkeys`
- `sweater weather|the neighbourhood`
- `apocalypse|cigarettes after sex`
- `robbers|the 1975`
- `slow dancing in the dark|joji`

---

## Test Kullanıcısı 02

### Sosyal Profil

| Alan | Değer |
|---|---|
| Username | selin.fm |
| Display Name | Selin |
| Yaş | 22 |
| Cinsiyet | Kadın |
| İlgilendiği Cinsiyet | Erkek |
| Şehir | İzmir |
| Üniversite | Ege Üniversitesi |
| Bio | "Kulaklığımı unutursam günüm kötü geçer." |
| İlgi Alanları | Kitaplar, Film, Yoga, Tasarım |

### Profil Promptları

**Sonsuza kadar tek albüm?**
> AM - Arctic Monkeys

### Dinleme Kimliği

**Türler**

- Indie Pop
- Bedroom Pop
- Dream Pop

**Favori Sanatçılar**

- Arctic Monkeys
- The Neighbourhood
- Lana Del Rey
- Joji
- Gracie Abrams
- Cigarettes After Sex

### Davranış

- Shuffle %25
- Tamamlama %90
- Gece kuşu
- Albüm dinlemeyi seviyor

### Ortak Şarkılar

- `505|arctic monkeys`
- `sweater weather|the neighbourhood`
- `apocalypse|cigarettes after sex`
- `slow dancing in the dark|joji`

**Beklenen sonuç:** Berkay ile çok yüksek eşleşme (%85+)

---

## Test Kullanıcısı 03

### Sosyal Profil

| Alan | Değer |
|---|---|
| Username | efe808 |
| Display Name | Efe |
| Yaş | 23 |
| Cinsiyet | Erkek |
| İlgilendiği Cinsiyet | Kadın |
| Şehir | İstanbul |
| Meslek | Yazılım Geliştirici |
| Bio | "808'ler olmadan yaşayamam." |
| İlgi Alanları | Basketbol, Sneakers, AI |

### Prompt

**Konserde ilk sıraya çıkacağın sanatçı?**
> Travis Scott

### Dinleme Kimliği

**Türler**

- Trap
- Hip-Hop
- Rage

**Favori Sanatçılar**

- Travis Scott
- Playboi Carti
- Future
- Don Toliver
- Metro Boomin

### Davranış

- Shuffle %95
- Çok fazla skip
- Spor yaparken dinliyor
- Gündüz aktif

### Ortak Şarkılar

- `fe!n|travis scott`
- `my eyes|travis scott`
- `type shit|future`

İlk iki kullanıcıyla neredeyse hiç ortaklığı yok.

---

## Test Kullanıcısı 04

### Sosyal Profil

| Alan | Değer |
|---|---|
| Username | zey.sound |
| Display Name | Zeynep |
| Yaş | 25 |
| Cinsiyet | Kadın |
| İlgilendiği Cinsiyet | Erkek |
| Şehir | Eskişehir |
| Meslek | Grafik Tasarımcı |
| Bio | "Yağmur + kulaklık = mutluluk." |
| İlgi Alanları | Tasarım, Resim, Vintage |

### Dinleme Kimliği

**Türler**

- Dream Pop
- Indie
- Shoegaze
- Ambient

**Favori Sanatçılar**

- Beach House
- Cigarettes After Sex
- Men I Trust
- Slowdive
- Daughter

### Davranış

- Shuffle %8
- Tamamlama %98
- Gece aktif

### Ortak Şarkılar

- `apocalypse|cigarettes after sex`
- `space song|beach house`

**Nadir Ortak**

- `show me how|men i trust`

Bu şarkıyı ileride sadece belirli birkaç profile vererek "Rare Common Artist" sistemini test edebilirsiniz.

---

## Test Kullanıcısı 05

### Sosyal Profil

| Alan | Değer |
|---|---|
| Username | melis.loop |
| Display Name | Melis |
| Yaş | 23 |
| Cinsiyet | Kadın |
| İlgilendiği Cinsiyet | Erkek + Kadın |
| Şehir | Ankara |
| Üniversite | Hacettepe |
| Bio | "Her ruh halinin bir soundtrack'i vardır." |
| İlgi Alanları | Sinema, Psikoloji, Seyahat |

### Dinleme Kimliği

**Türler**

- Indie Pop
- Alternative
- Bedroom Pop
- Folk

**Favori Sanatçılar**

- Phoebe Bridgers
- Gracie Abrams
- Bon Iver
- Joji
- Arctic Monkeys
- Men I Trust

### Davranış

- Shuffle %40
- Tamamlama %88
- Akşam dinleyicisi

### Ortak Şarkılar

- `505|arctic monkeys`
- `slow dancing in the dark|joji`
- `show me how|men i trust`

---

## Beklenen Eşleşme Matrisi

| Kullanıcı Çifti | Beklenen Sonuç | Sebep |
|---|---|---|
| Berkay ↔ Selin | ⭐⭐⭐⭐⭐ | Çok fazla ortak şarkı, aynı türler, benzer davranış |
| Berkay ↔ Melis | ⭐⭐⭐⭐ | Ortak indie zevki, birkaç ortak şarkı |
| Berkay ↔ Zeynep | ⭐⭐⭐ | Ortak türler, az ortak şarkı |
| Selin ↔ Melis | ⭐⭐⭐⭐ | Benzer sanatçılar ve türler |
| Zeynep ↔ Melis | ⭐⭐⭐⭐ | Men I Trust + Dream Pop üzerinden nadir ortak |
| Efe ↔ Diğerleri | ⭐ | Tür farklılığı ve düşük ortaklık (kontrol grubu) |

---

## Test Senaryoları

Bu 5 profil, eşleşme motorunuzun şu senaryolarını aynı anda test etmek için uygundur:

- Yüksek eşleşme (çok sayıda ortak şarkı)
- Orta eşleşme (ortak tür, az ortak şarkı)
- Düşük eşleşme (farklı müzik kimliği)
- Nadir ortak sanatçı ("Rare Common")
- Farklı dinleme davranışları (shuffle, skip, gece/gündüz, tamamlama oranı)
- Karşılıklı cinsiyet tercihi filtresi
- Farklı şehir, yaş ve sosyal profil kombinasyonları
