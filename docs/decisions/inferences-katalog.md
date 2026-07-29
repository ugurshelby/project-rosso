# Spotify Inferences — Kullanım Rehberi

> Kaynak: `Inferences.json` (Account Data ZIP) · 233 çıkarım · Efendim örneği
> Karar: `docs/plans/02-zip-verisi-urune-baglama.md` → B5
> Ham dosya: `docs/platform-dev-docs/spotify zip/Spotify Account Data/Inferences.json`

---

## Sonuç (tek bakışta)

| Karar | Adet | Ne yapıyoruz |
| ----- | ---- | ------------ |
| ✅ **Kullan** | ~55 | Eşleşme / öneri motoru + iç kalibrasyon |
| 🧹 **Temizle, sonra kullan** | ~40 | İlgi alanları — tautoloji ayıklama + standartlaştırma |
| 🔬 **İç araç** | 18 | Müzik türü kıyası (Rosso genre vs Spotify) |
| ⛔ **Çöp — atla** | ~120 | Reklam segmenti, hash, test, tekrar, etkinlik |

**Rosso felsefesi:** Bu veri kullanıcıya "Spotify seni şöyle etiketledi" diye
gösterilmez. **Eşleşme ve öneri motoruna yakıt** + algoritma kalibrasyonu için
arka planda işlenir.

---

## Kullanım katmanları

### Katman 1 — Eşleşme & öneri motoru (birincil)

Spotify'ın yıllarca biriktirdiği davranışsal ilgi sinyalleri. Amaç: *"sana
yakın insanları bul"* ve *"öneriyi kişiselleştir"*.

**Şartlar:**
- Ham etiket doğrudan UI'da gösterilmez
- Tautoloji ve tekrarlar birleştirilir (aşağıdaki temizlik kuralları)
- `interest_*` snake_case ile `Interest | …` pipe formatı **tek sözlükte** birleşir
- Güven skoru: yalnızca **spesifik yaprak** etiketler motora girer

### Katman 2 — Müzik türü kalibrasyonu (iç araç)

18 müzik türü etiketi → Rosso'nun kendi genre çıkarımıyla **yan yana kıyas**.

**Şartlar:**
- Kullanıcıya Ayna kartı olarak gösterilmez (reklam etiketi kokusu)
- Çarpıcı fark yoksa pratikte işe yaramaz — fark varsa genre modelini iyileştir
- Holocraft hesabında Rosso genre vs Spotify genre diff'i ölçülür

### Katman 3 — Demografik sinyal (sınırlı)

Yalnızca **öğrenci** durumu motora girebilir (eşleşme için yaşam evresi sinyali).

**Şartlar:**
- Kullanıcıya "öğrencisin" diye gösterilmez
- Gelir, HHI, ülke segmenti **asla** kullanılmaz

---

## ✅ Kullanılacaklar

### 1. Müzik türü (18) — Katman 2

**Amaç:** Rosso genre modeli ile Spotify'ın reklam tür etiketlerini kıyasla;
eksik/fazla türleri bul.

| Tür | Rosso'da karşılık aranır |
| --- | ------------------------ |
| Pop · Trap · Emo · Soundtrack · Eras Oldies · Rock · Indie · Soul · R&B · Hip-hop · Metal · Blues · Punk · Folk · Jazz · Classical · EDM | Her biri için Rosso top-genre listesinde var mı? |

> `Music | Music` genel etiket — anlamsız, kıyasta atla.

**Kullanım şartı:** Fark %10'dan azsa sessizce at; fark büyükse genre pipeline notu.

---

### 2. İlgi alanı — anlamlı yapraklar (22 / 40)

**Amaç:** Kişilik ve yaşam tarzı sinyali → eşleşme motoru + öneri kişiselleştirme.

Standartlaştırılmış Rosso etiketi | Spotify ham etiket | Çıkarım
--- | --- | ---
`musical_instruments` | Musical Instruments | Enstrümana ilgi
`in_car_listening` | In-Car Listening | Arabada dinler (car_sessions ile doğrula)
`yoga` | Yoga | Wellness / sakin profil
`road_trips` | Road Trips | Seyahat odaklı
`pets` | Pets | Hayvansever / evcil hayvan
`music_and_art` | Arts and Humanities - Music and Art | Sanat eğitimi ilgisi
`fitness` | Fitness and Exercise | Aktif yaşam
`autumn` | Autumn | Mevsim tercihi
`career_planning` | Career Planning | Kariyer odaklı dönem
`podcasts` | Podcasts | Podcast dinleyicisi
`gaming` | Video Gaming | Oyuncu profil
`movies` | Movies | Film izleyici
`meditation` | Meditation | Mindfulness
`beach_travel` | Beach Travel | Plaj / tatil
`arts_and_crafts` | Arts and Crafts | Yaratıcı hobi
`summer` | Summer | Mevsim tercihi
`musicals` | Musicals | Müzikal ilgisi
`studying` | Studying and Focusing | Odak / çalışma modu
`gardening` | Gardening | Bahçe / ev
`spring` | Spring | Mevsim tercihi
`pop_culture` | Pop Culture | Pop kültür takibi
`alcoholic_beverages` | Alcoholic Beverages | Sosyal içki kültürü (hafif sinyal)

**Kullanım şartı:** Her etiket için `user_export_signals` tablosuna normalize
edilmiş `signal_key` + `signal_source='inferences'` yazılır. Eşleşmede cosine
benzerliği veya ortak etiket sayısı kullanılır.

---

### 3. Spotify davranışı — anlamlı olanlar (9 / 22)

**Amaç:** Dinleme *bağlamı* sinyali — ilgi alanlarıyla birlikte değerlendirilir.

Rosso etiketi | Spotify segment | Çıkarım | Not
--- | --- | --- | ---
`focus_listener` | Focus Moment Listeners | Odaklanarak dinler | Studying ile güçlenir
`workout_listener` | Workout Moment Listeners | Spor / antrenman dinlemesi | Fitness ile güçlenir
`romance_listener` | Romance Playlist Listeners | Romantik playlist tüketir | Duygu profili
`holiday_listener` | Holiday Playlist Streamers | Mevsimsel / bayram dinlemesi | Holiday pattern
`in_car` | In Car Streamers + Car Mode + Auto Standard Car | Arabada dinler | `car_sessions` ile çapraz doğrula
`student` | Students | Öğrenci profili | Demografik ile birleştir
`self_help_podcast` | Podcast Category Self Help | Kişisel gelişim podcast | Podcasts ile güçlenir
`blend_user` | Blend Users | Sosyal dinleme (Blend) | Dating/eşleşme için pozitif
`english_content` | English Language Content Listeners | İngilizce içerik tercihi | Dil profili (hafif)

**Kullanım şartı:** Araba sinyali için `car_sessions` varsa inference'a üstün gelir
(ölçülmüş veri > tahmin).

---

### 4. Demografik — yalnızca öğrenci (2 kayıt, 1 sinyal)

| Ham | Rosso etiketi | Kullanım |
| --- | ------------- | -------- |
| `Employment Status - Student` | `student` | Eşleşme: benzer yaşam evresi |
| `demographic_student` | `student` | Aynı — birleştir |

> `Demographic | In-Car Listening` burada yanlış sınıflandırılmış; ilgi alanı
> (`in_car_listening`) olarak işle, demografik değil.

---

### 5. İlgi snake_case (30) — birleştir, tekrar etme

**Amaç:** Pipe formatındaki ilgi alanlarının alternatif yazımı. Motora **yalnızca
Katman 1 sözlüğüne map edilenler** girer.

| snake_case | Map → Rosso etiketi |
| ---------- | ------------------- |
| `interest_sports` | `sports` (yeni — spor ilgisi) |
| `interest_travel` / `interest_Travel` | `travel` |
| `interest_travel_beach-travel` | `beach_travel` |
| `interest_Travel \| Road Trips` | `road_trips` |
| `interest_healthy-living_fitness-and-exercise` | `fitness` |
| `interest_Healthy Living \| Yoga` | `yoga` |
| `interest_Healthy Living \| Meditation` | `meditation` |
| `interest_hobbies-and-interests_arts-and-crafts` | `arts_and_crafts` |
| `interest_home-and-garden_gardening` | `gardening` |
| `interest_education_homework-and-study` | `studying` |
| `interest_television` | `television` (yeni) |
| `interest_style-and-fashion` | `style` (yeni) |
| `interest_food-and-drink` | `food_drink` (yeni) |
| `interest_Food & Drink \| Alcoholic Beverages` | `alcoholic_beverages` |

**Atlanacak snake_case (tautoloji / genel):**
`interest_hobbies-and-interests`, `interest_Hobbies & Interests`,
`interest_academic-interests`, `interest_Academic Interests`, `interest_careers`,
`interest_Careers`, `interest_healthy-living`, `interest_Healthy Living`,
`interest_business-and-finance`, `interest_Education`, `interest_Fine Art`,
`interest_Pop Culture`, `interest_home-and-garden`

---

## 🧹 Temizlik kuralları (parser / normalize katmanı)

1. **Tautoloji filtresi:** Üst kategori = alt kategori ise at
   (`Education › Education`, `Sports › Sports`, `Travel › Travel`…)
2. **Tekrar birleştirme:** Pipe ve snake_case aynı sözlüğe map edilir
3. **Reklam etiketi filtresi:** `[Advertiser-*]` içeren her şey at
4. **Hash filtresi:** `_*` ile biten 6-char hex (sanatçı affinity) at
5. **3P filtresi:** `3P_` ile başlayan her şey at — reklamveren segmenti
6. **Test filtresi:** `test-`, `carrie test` içeren her şey at
7. **Ülke/cihaz segmenti:** `Philippines`, `India`, `20Kto` içeren at
8. **Ürün engagement:** `Wrapped Engagers`, `Wrapped Eligible`, `S4A S4C` at

---

## ⛔ Çöp — kullanılmayacaklar (120 adet)

<details>
<summary><strong>Tıkla: tam liste ve nedenleri</strong></summary>

### 3. taraf reklam segmenti (53) — tamamı çöp

HHI gelir segmenti, reklamveren hedef kitlesi (Capital One, BMW, P&G, Formula1…),
ülke bazlı demografik tahmin. **Hiçbir koşulda** motora veya UI'ya girmez.

### Sanatçı yakınlığı (49) — tamamı çöp

`1P_Custom_ArtistAffinity_e5131e` gibi hash'li iç segmentler. Sanatçı adı yok,
anlam çıkarılamaz, kullanıcıya gösterilemez.

### Etkinlik yakınlığı (11) — tamamı çöp

Grammy, Coachella, Primavera Sound… Spotify'ın o anki kampanya hedeflemesi;
kullanıcının müzik kimliğiyle ilgisi yok. `coachella test not real 2025` zaten
test verisi.

### İlgi alanı — tautoloji (18 / 40)

Anlamsız tekrarlar — üst = alt, sinyal üretmez:

Education · Academic Interests · Hobbies & Interests (×2) · Sports · Television ·
Style & Fashion · Healthy Living · Fine Art · Food & Drink · Business and Finance ·
Technology & Computing · Careers · Home & Garden · Travel · Weather and Seasons

### Spotify davranışı — anlamsız (13 / 22)

| Segment | Neden çöp |
| ------- | --------- |
| Windows Users [Advertiser-Restricted] | Reklam segmenti |
| Android Loyalists / Android Mobile Streamers | Cihaz tercihi, kimlik değil |
| Wireless Headphone Users | Donanım, kimlik değil |
| Philippines / India Device Listeners | Coğrafi cihaz segmenti |
| Auto Citroen [Advertiser-Specific] | Reklamveren |
| 2024 Wrapped Engagers / Wrapped Eligible | Ürün kullanımı, kişilik değil |
| Made For You Power Playlist Streamers | Spotify ürün metriği |
| S4A S4C Users | Spotify for Artists iç segment |

### Diğer

| Kayıt | Neden |
| ----- | ----- |
| Comedy (Music and Audio) | Tekil, anlamsız |
| `content_music` / `content_podcasts` | Çok genel — zaten biliyoruz |
| Test kayıtları (4) | Geliştirme artığı |

</details>

---

## Uygulama özeti

```
Inferences.json
    │
    ├─ normalize (temizlik kuralları 1–8)
    │
    ├─ Katman 1 → user_export_signals (eşleşme / öneri)
    │     ~31 Rosso etiketi (ilgi + davranış + student)
    │
    ├─ Katman 2 → iç kalibrasyon raporu (genre diff)
    │     17 müzik türü (Music|Music hariç)
    │
    └─ ⛔ at → 120 çöp kayıt loglanır, DB'ye yazılmaz
```

**Faz kilidi:** Account Data ZIP işlendiğinde (`export_type = account_data`).
Technical Log veya Streaming History'den gelmez.

**Gizlilik:** Hiçbir inference kullanıcıya "Spotify senin hakkında şunu biliyor"
şeklinde gösterilmez. Yalnızca eşleşme skoruna ve iç model iyileştirmesine girer.

---

## B5 kararı (Efendim, 2026-07-29)

- [x] **KULLAN** — Katman 1 + 2 + 3 (yukarıdaki şartlarla)
- [ ] HAYIR

> Ayna kartı yok. Eşleşme/öneri yakıtı + genre kalibrasyonu + öğrenci sinyali.
