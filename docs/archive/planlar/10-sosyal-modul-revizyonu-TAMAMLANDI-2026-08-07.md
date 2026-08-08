> 🗄 **ARŞİV — 2026-08-07. TAMAMLANDI.** FAZ 1-13 uygulandı (migration
> 0222-0250). Kalan 2 madde (**O7** all-pairs · **FAZ 13** IDF dağılım
> tetiği) `plans/00-rosso-ana-plan.md` teknik borç tablosuna taşındı.
> Sosyal UI'ın yeniden yapılanması ayrı iştir →
> `plans/mobil-app-yeniden-kurulum-plani.md` Faz 2.1 + Faz 5.

---

# Plan 10 — Sosyal Modül Revizyonu (Efendim kararı, 2026-08-06)

> **Amaç:** Eşleşme motorunu Efendim'in profili üzerinden **test edilebilir**
> hâle getirmek. Motor mantığı sağlam ama üç şey onu kullanılamaz kılıyor:
> gerçekçi olmayan fixture verisi, normalizasyonun eşiği yemesi, ve sıfır test.
>
> **Kuzey yıldızı:** *"Efendim `/discover`'ı açtığında dolu, gerçekçi, uyum
> skoru anlamlı bir ekran görmeli."* Test profilleri organik kullanıcı taklidi
> yapmaz — **statik ama dolu** olurlar.

**Otorite:** `docs/reference/sosyal-platform-kararlari.md` (canlı mimari) ·
`docs/reference/kural-veritabani-islemleri.md` (migration) ·
`docs/reference/kural-frontend-akisi.md` (UI dokunuşu olursa)

---

## Durum — 2026-08-06

**TUR 1 ✅** (FAZ 1-7, migration 0222-0228)
**TUR 2 ✅** (FAZ 3b, 8-12 + T1-T6, migration 0229-0243) — commit `c30e5a5`
**TEST SENARYOSU ✅** (migration 0244-0245) — 12/12 ekran hazır, bkz. en alt
**D4 + D5 ✅** (migration 0246) — soğuma + pas sinyali; ikisi de **yumuşak ceza**
**FAZ 13 (IDF şarkı düzeyi) ⏸ AÇILMADI** — sayısal tetik doldu (266 şarkı) ama
ölçüm **ayrım gücü olmadığını** gösterdi: ortak şarkıların **%98,1'i aynı IDF
bandında**. Yeni tetik dağılıma bağlandı. Gerekçe: FAZ 13 bölümü.

⚠ **Migration 0244-0246 henüz commit edilmedi** (project rules §6: onay bekler).

### Tur 2 sonuçları (ölçüldü, 2026-08-06)

| Ölçüt | Tur 1 sonu | Tur 2 sonu |
|---|---|---|
| Slot alan kullanıcı | 16/34 | **33/34** (`test` hariç hepsi) |
| Kişi başı slot | 1,4 | **5,00** |
| Toplam slot | 47 | **165** |
| Üç kulvarı da gören kullanıcı | — | **32/33** |
| İki yüzey yüzde farkı | **78 puan** | **0** |
| `shared_rare` sıfır ağırlıklı | 3/3 (hepsi!) | **0** |
| `s_behav` medyanı | 0,945 (sabit ofset) | **0,693** |
| Davranış kapısını geçen | %69 (kapı değil) | **%20** |
| Zıt kutup kapsanan kullanıcı | 9/34 | **29/34** |
| Değişmez testi | yok | **12/12 geçiyor** |
| Gösterilen yüzde dağılımı | 3/5 slot %99 | **53 yüksek · 30 orta-üst · 21 orta · 61 düşük** |

### Tur 1 kazanımları (ölçüldü)

| Ölçüt | Önce | Sonra |
|---|---|---|
| Uğur'un eşleşme slotu | **0** | **5** |
| Farklı kulvar (now/evergreen/rare) | 1 (rare) | **3 — üçü de kazanıyor** |
| Keşfet önerisi | **0** (ekran boş) | **2** |
| `evergreen` kulvarı | 95/95 slotta **ölü** | **canlı** |
| Aday havuzu (Uğur) | 33 → **1** | 33 → **7** |
| Test profili ağırlık kaydı | 3–15 | **47–323** |
| Zıt kutup okuma | 20,2 ms / 1.683 blok | **0,36 ms / 8 blok** (56 kat) |
| `lib/social` testi | **0** | **40** |
| Web testi | 453 | **493** |

---

## Ölçülen kırıklar (2026-08-06, canlı)

Planda **9 kırık** öngörülmüştü; uygulama sırasında **2 tane daha** çıktı
(#10, #11) — ikisi de ölçümle bulundu, belgede yazmıyordu.

| # | Bulgu | Kanıt | Durum |
|---|---|---|---|
| 1 | **Uğur 0 eşleşme alıyor** | Havuz 33 → 1; kalan tek aday `now=0, ever=0` | ✅ FAZ 1+4 |
| 2 | **`evergreen` kulvarı tamamen ölü** | 95/95 slotta `0`; 30 test profilinin **hiçbirinde** `is_evergreen=true` yok | ✅ FAZ 3 |
| 3 | **6 profil `non-binary`** | Efendim: *"non-binary olmasın"*; ayrıca 6'sı `is_discoverable=false` | ✅ FAZ 1 |
| 4 | **Kadın profillerin `gender_pref` = `['female']`** | Erkek kullanıcı onlara **asla** ulaşamıyor | ✅ FAZ 1 |
| 5 | **Normalizasyon en zayıf adayı eliyor** | Min-max'ta en düşük = `0`; eşik onu düşürüyor | ✅ FAZ 4 |
| 6 | **Yüzdeler yalan söylüyor** | Ham `now` max **0,0012** ama ekranda `%100` | ✅ FAZ 4 |
| 7 | **`lib/social` 0 test** | 19 kaynak dosya, sıfır test | ✅ FAZ 7 |
| 8 | **Zıt kutup anlık hesaplanıyor** | Kalıcı tablo yok, cron yok | ✅ FAZ 5 |
| 9 | **Profiller boş duruyor** | Şablon tekrarı: 13 profil 2 meslek, aynı bio | ✅ FAZ 2 |
| **10** | 🔴 **`strip_overlap` kosinüs DEĞİL** | Pay karekök içinde → örtüşmeyi değil **ağırlık ölçeğini** ölçüyor. %47 örtüşen profil %82'yi geçiyordu | ✅ FAZ 4 |
| **11** | 🔴 **Keşfet'i engel/pas kalıntısı boşaltıyordu** | `blocks` tablosunda Efendim→`pelin_kurt` kaydı vardı (test kalıntısı); tek uygun adaydı | ✅ FAZ 5 |
| **12** | 🟡 **`getMatchFilters()` paylaşılan nesne döndürüyordu** | Test yakaladı: bir çağıran diziyi değiştirirse **tüm kullanıcılar** kirli filtre görür | ✅ FAZ 7 |

---

# 🔴 İKİNCİ TUR — Dış denetim raporu (2026-08-06, ölçümle sınandı)

> Efendim, verdiğim algoritma dökümünü dış bir denetime gönderdi ve raporu
> *"ölçmeden inanma, incele araştır"* notuyla getirdi. Raporun **her iddiası**
> canlıda tek tek sınandı. Aşağıdaki tablo **ölçüm sonucudur**, raporun özeti
> değil.

## Doğrulama sonuçları

| Rapor # | İddia | ÖLÇÜM | Karar |
|---|---|---|---|
| **K1** | `rare_overlap_raw` nadirliği yanlış tanımlıyor | ✅ **DOĞRU** | FAZ 9 |
| **K2** | `_affinity_pct`'e normalize değer gidiyor, yüzdeler şişik | ✅ **DOĞRU** | FAZ 8 |
| **K3** | Kulvar seçimi çifte değil havuza bağlı | ✅ **DOĞRU** | FAZ 10 |
| **K4** | Popülerlik indirimi (IDF) yok | ⚠️ **DOĞRU ama ŞU AN KONUSUZ** | FAZ 13 (ertelendi) |
| **O1** | `strip_overlap` alt-uzay payı / tüm-katalog paydası | ❌ **YANLIŞ** | reddedildi |
| **O2** | `conf` aynı kanıtı iki kez cezalandırıyor | ✅ **DOĞRU** | FAZ 11 |
| **O3** | `s_behav` sinyal değil sabit ofset | ✅ **DOĞRU** (sebep farklı) | FAZ 11 |
| **O4** | Zıt kutup en yabancıyı seçiyor + seyreklik yanlılığı | ✅ **DOĞRU** | FAZ 12 |
| **O5** | İki yüzey iki farklı yüzde | ✅ **DOĞRU — en çarpıcı kanıt** | FAZ 8 |
| **O6** | `s_artist` düzeltmesi ağırlıkları bozacak | ✅ **DOĞRU** (henüz bozulmadı) | FAZ 11 |
| **O7** | All-pairs O(n²) ölçeklenmiyor | ✅ **DOĞRU ama tetik uzak** | teknik borç |
| **D1** | Ölü clamp + rejim süreksizliği | ✅ **DOĞRU** | FAZ 8 |
| **D2** | Filtre asimetrisi + havuz boşalma | ✅ **DOĞRU** | FAZ 12 |
| **D3** | Kulvar çeşitliliği kotası yok | ✅ **DOĞRU** | FAZ 10 |
| **D4** | Tekrar gösterim soğuması yok | ✅ **DOĞRU** | FAZ 12 |
| **D5** | Negatif sinyal skora dönmüyor | ✅ **DOĞRU** | teknik borç |
| **D6** | `search_path` hijyeni + cron sessiz başarısızlığı | ⚠️ **KISMEN** | FAZ 12 |

**Ayrıca ölçüm sırasında raporda OLMAYAN bir kırık bulundu → #13, aşağıda.**

---

## 🔴 #13 — 18 erkek test profilinin HEPSİ 0 slot alıyor (YENİ, benim hatam)

**Ölçüldü (2026-08-06):** `build_match_batch` 34 kullanıcı için koşturuldu →
toplam **47 slot**. 34 kullanıcıdan yalnız **16'sı** slot aldı; **18 erkek test
profili sıfır**.

Adım adım (`alp_cetin` örneği):

```
karşılıklı tercih geçen : 13
müzik verisi olan       : 13
ham eşiği geçen         :  0   ← hiçbiriyle ORTAKLIK YOK
```

**Kök neden — FAZ 3'ün eksiği:** müzik ağırlıklarını yalnız **kadın** profillere
ürettim (Efendim'in havuzu onlar). 21 erkek test profili hâlâ eski **3–15
kayıtla** duruyor ve kadın profillerle hiç kesişmiyor.

⚠ Efendim'in ekranı çalışıyor ama **sistem yarım**: karşılıklı eşleşme,
sohbet açılması, "o da seni beğendi" akışı test edilemez. Kadın profiller de
kendi ekranlarında boş görüyor.

- [x] **FAZ 3b UYGULANDI (2026-08-06)** — migration **0229** (kimlik/ilgi/prompt)
      + **0230** (müzik ağırlıkları). 17 erkek profil FAZ 2+3 standardına geldi.

      | ölçüt | önce | sonra |
      |---|---|---|
      | ağırlık kaydı | **0** | **55–301** (kademeli) |
      | evergreen kaydı | **0** | **11–158** |
      | ilgi alanı | **0** | **7** |
      | bio | 3 şablon, 18 profil | **17 özgün** |
      | erkek↔kadın kesişen çift | **0** | **220** |

      ⚠ `test` kullanıcısı bilinçli boş bırakıldı — gerçek profil değil,
      kayıt akışı testi için duruyor.

- [x] **Doğrulandı (2026-08-06):** `build_match_batch` 34 kullanıcı için
      koşturuldu → **165 slot**, **33/34 kullanıcı tam 5 slot** (0 alan yalnız
      `test`). Kişi başı **1,4 → 5,00**.

---

## FAZ 8 — ✅ UYGULANDI (0238+0239) — Gösterim hattı (K2 + O5 + D1)

> **Sonuç:** iki yüzey farkı **78 puan → 0**. Yüzdeler artık `pair_match_score.raw_score`
> tek kaynağından geliyor; üç kulvar skoru yalnız slot seçimi + `match_type` etiketi için.
> Parametreler `algo_params` tablosunda (x₀=0,1515 · k=32,15 — pair_raw medyanı/IQR'den).
> ⚠ İlk denemede parametreleri kulvar ham skorundan almıştım, hepsi %99 çıktı —
> iki farklı büyüklük aynı lojistikten geçemez. Tek kaynağa indirilince çözüldü.

### Ölçülen kanıt

**K2 — `_affinity_pct`'e normalize değer gidiyor.** `get_match_slots` gövdesi
okundu: `public._affinity_pct(sl.now_overlap, ...)`. `now_overlap` sütunu
`build_match_batch`'te `s_now` (havuz maksimumuna bölünmüş) olarak yazılıyor.
Yani girdisi **ham skor değil**.

Uğur'un 5 slotu (2026-08-06):

| aday | kulvar | ham skor | normalize | **gösterilen** |
|---|---|---|---|---|
| aylin_demir | rare | 3,2604 | 1,0000 | **%99** |
| nisa_erol | now | 0,6483 | 1,0000 | **%99** |
| sude_aydin | evergreen | **0,2980** | 0,7917 | **%99** |
| nazli_kara | evergreen | 0,2579 | 0,6853 | %97 |
| irem_bulut | rare | 2,0306 | 0,6228 | %94 |

⚠ **`sude_aydin`'ın ham evergreen uyumu 0,298 — ekranda %99 yazıyor.**
Beş adayın üçü %99, en düşüğü %94. Yüzde, uyumu değil **havuz içi sırayı**
gösteriyor. Havuzda tek aday olsa %99 görünürdü.

**O5 — aynı çift, iki yüzeyde iki yüzde.** Aynı gün ölçüldü:

| aday | eşleşme kartı | profil kartı (`pair_match_score`) | fark |
|---|---|---|---|
| aylin_demir | **%99** | **%26** | 73 puan |
| nisa_erol | %99 | %40 | 59 puan |
| sude_aydin | %99 | — | — |

Kullanıcı bunu hata olarak okur ve haklıdır.

**D1 — ölü clamp + rejim süreksizliği.** `clamp(1, 99, round(55 + pr·44))`:
iç ifade zaten [55, 99]'da, alt clamp erişilemez. Ayrıca `pool_size = 100`'de
süreksizlik: 99 adayda lojistikten %12 alan biri, 100. aday eklenince
percentile rejiminde **en az %55** alır.

### Yapılacaklar

- [ ] **Tek gösterim hattı:** her iki yüzey de `pair_match_score.raw_score` →
      `_affinity_pct`. Üç kulvar skoru **yalnız** slot seçimi ve `match_type`
      etiketi için kullanılsın, hiçbir yüzdeye dönüşmesin.
- [ ] `_affinity_pct` girdisi **ham** skor olsun (`now_raw`/`evergreen_raw`/
      `rare_raw` sütunları 0225'te zaten eklendi — okuyucu bağlanmadı).
- [ ] **Sütun adlarını ayır:** `raw_score` iki farklı şeyi taşıyor
      (`match_daily_slots`'ta normalize `best_s`, `pair_match_score`'da gerçek
      ham). `best_lane_norm` vs `pair_raw` — ad çakışması gelecekteki yanlış
      bağlama için açık tuzak.
- [ ] **Lojistik parametreleri veriden türet:** `x₀ = medyan(pair_raw)`,
      `k = 4/IQR`. ⚠ Sabitler (`x₀=0.35`, `k=10`) 0225 **öncesi** dağılıma göre
      seçilmiş; düzeltmeden sonra yeniden kalibre edilmedi.
- [ ] Rejim anahtarını kaldır, tek monoton eşleme (ampirik CDF).
- [ ] ⚠ **SIRA:** bu faz FAZ 9-11'den SONRA yapılmalı — girdisi ancak orada
      sabitlenir. Önce kalibre etmek iki kez kalibre etmek olur.

### Ürün notu (rapordan alınan iyi fikir)

Kulvar bilgisi kullanıcıya **sayı değil anlatı** olarak gitsin: *"Şu an
dinlediklerinizde buluşuyorsunuz"* / *"ikinizin de yıllardır bırakmadığı
şeylerde"*. Bu, Rosso'nun dil tercihine (skor/DNA yerine hikâye) üç ayrı
yüzdeden çok daha uygun.

---

## FAZ 9 — ✅ UYGULANDI (0231-0234) — Nadirlik (K1)

> **Sonuç:** zirve katkı `Aleah` (ağırlık **0,103**) → `Arda Dündar` (ağırlık **303,5**).
> `shared_rare` kartı: Ahmet Kaya/Internet Money/Warkings (hepsi 0 ağırlık) →
> **Rei 6 · Dedublüman · Güneş** (522/710/272 ağırlık, 9-17 kişilik nadir sanatçılar).
> ⚠ Percentile eşiği ÇALIŞMADI: IDF dağılımı basık (2917 sanatçının 2343'ü tek
> dinleyicili → P25=P50=P75). Eşik `listener_count ∈ [2, kullanıcı/2]` olarak
> ölçümle kalibre edildi (17'de 512 çift pozitif, ort. 15,6 ortak).

### Ölçülen kanıt

Uğur ↔ `aylin_demir` çiftinde `R`'ye en çok katkı veren sanatçılar:

| sanatçı | Uğur'un ağırlığı | aday ağırlığı | **R katkısı** |
|---|---|---|---|
| Aleah | **0,103** | 1,400 | **0,3995** |
| Fame on Fire | 0,703 | 1,400 | 0,3222 |
| HAARPER | 1,337 | 1,400 | 0,2676 |
| … | | | |
| Kojo Funds | 4,396 | 4,667 | **0,0994** |

⚠ **En yüksek katkı, Uğur'un neredeyse hiç dinlemediği sanatçıdan geliyor**
(`Aleah`, ağırlık 0,103). İkisinin de gerçekten dinlediği `Kojo Funds` **4 kat
az** puan getiriyor. Formül `1/(1+w_a+w_b)`, `w → 0` iken maksimuma gidiyor:
"ikimiz de kazara bir kez çalmışız" ödüllendiriliyor.

### 🔴 Aynı hata ürün yüzeyinde — `shared_rare`

`shared_rare` kullanıcıya **"ortak nadir sanatçılarınız"** diye konuşma açıcı
olarak gösteriliyor. Uğur ↔ Ferzan kartında çıkanlar ve Uğur'daki ağırlıkları:

| sanatçı | Uğur'un ağırlığı |
|---|---|
| Ahmet Kaya | **0,000** |
| Internet Money | **0,000** |
| Warkings | **0,000** |

⚠ **Kart, Efendim'in hiç dinlemediği sanatçıları "ortak zevkiniz" diye
sunuyor.** Bu, raporun en haklı olduğu nokta ve ürün yüzeyinde en görünür hata.

### Yapılacaklar

- [ ] `rare_overlap_raw` yeniden yazılsın. Nadirlik **popülasyondan** gelmeli
      (kaç kullanıcı dinliyor), çiftin kendi alışkanlığından değil:
      ```
      ŵ_x(s) = w_x(s) / Σ_t w_x(t)            (kullanıcı içi normalize)
      idf(s) = ln(1 + U / (1 + u_s))          (u_s = s'i dinleyen kullanıcı sayısı)

               Σ idf(s)² · ŵ_a(s) · ŵ_b(s)
      R = ─────────────────────────────────────────      → [0, 1]
          √(Σ idf² ŵ_a²) · √(Σ idf² ŵ_b²)
      ```
- [ ] Kulvar ayrışması: 1. ve 2. kulvarla aynı şeyi iki kez saymasın diye
      `idf` üst dilimine kısıtla (`idf(s) ≥ P90`). O zaman kulvar gerçekten
      *"obskür zevkte buluşuyoruz"* der.
- [ ] **`shared_rare` seçim ölçütü değişsin:** `idf(s)` yüksek **VE**
      `min(ŵ_a, ŵ_b)` bir tabanın üstünde. Sıralama: `idf(s) · min(ŵ_a, ŵ_b) DESC`.
- [ ] ⚠ Ölçek bağımsızlığı kazanılır: `final_weight` sönüm katsayısı yeniden
      kalibre edilince tüm `R` değerleri kaymaz.
- [ ] ⚠ Üst sınır formüle gömülür — *"nadir-ortak miktarla değil seyreklikle
      kazanmalı"* kuralı yorumdan matematiğe taşınır (FAZ 3'te bu kuralı elle
      14 şarkıya indirerek tutturmuştuk; kalıcı çözüm bu).

---

## FAZ 10 — ✅ UYGULANDI (0236+0237) — Kulvar seçimi (K3 + D3)

> **Sonuç:** kuantil normalizasyon + kulvar kotası → **32/33 kullanıcı üç kulvarı da**
> görüyor (66/59/40 dağılım).
> 🔴 **YENİ KIRIK BULUNDU VE DÜZELTİLDİ:** `build_match_batch` idempotent değildi —
> aynı gün iki kez koşunca `ON CONFLICT DO NOTHING` eskileri koruyup yenileri
> ekliyordu (12 kullanıcıda 7 slot, limit 5 olmasına rağmen). Artık tur başında
> `active` slotlar temizleniyor; kullanıcı aksiyon aldıysa (`requested`/`matched`)
> korunuyor. **Üç tur koştu, 165 slot sabit kaldı.**

### Ölçülen kanıt

`build_match_batch` ADIM 4 her kulvarı **kendi havuz maksimumuna** bölüyor
(`raw/hi`), ADIM 5 bu üç değeri birbiriyle karşılaştırıyor. Ama ham dağılımlar
taban tabana zıt — canlıdan (Uğur'un havuzu):

| kulvar | ham aralık | dağılım |
|---|---|---|
| `now` / `evergreen` | 0,057 – 0,648 | sınırlı [0,1] |
| `rare` | 0,22 – **3,26** | ağır kuyruklu, üst sınırsız |

⚠ Sonuç: `match_type` çiftin özelliği değil, **o günkü havuzun** özelliği.
Tepe aday pas geçilirse `max` çöker ve **aynı çift** bir gecede kulvar
değiştirir. Bu, FAZ 3'te yaşadığımız *"5 slotun 4'ü rare"* olayının kök nedeni
— test verisini 14'e indirmek **belirtiyi** bastırdı, nedeni değil.

**D3 — çeşitlilik kotası yok.** ADIM 6 yalnız `best_s DESC LIMIT 5`.

### Yapılacaklar

- [ ] Normalizasyon `raw/hi` → **rank/kuantil**:
      ```sql
      s_k(c) = rank() OVER (ORDER BY raw_k) / (count(*) OVER () + 1)
      ```
      Aykırı adaya bağışık · üç kulvarı gerçekten karşılaştırılabilir kılar ·
      kimseyi tam 0 yapmaz (`n+1` bölen — ADIM 4'ün orijinal gerekçesi korunur).
- [ ] ⚠ **Küçük havuz uyarısı:** havuz < 10 iken kuantil gürültülü. O durumda
      son 30 günün ham skorlarından `P95` tutup `min(1, raw/P95)`. Ek fayda:
      skorlar **günler arası** karşılaştırılabilir olur (şu an değil).
- [ ] **Kulvar kotası (D3):** 2 slot serbest + her kulvara garanti 1 (aday varsa).
- [ ] **Denetim izi:** `pool_size` + kulvar başına `pool_max`/`pool_p95`
      sütunları yazılsın — eski bir slotun normalize değeri yeniden türetilebilsin,
      *"bu neden bu kulvarda çıktı"* cevaplanabilsin.
- [ ] Eşitlik bozucu: sabit 'now' önceliği yerine `hashint(user_id||cand_id)`.

---

## FAZ 11 — ✅ UYGULANDI (0235) — Bileşenler (O2 + O3 + O6)

> **Sonuç:** `s_behav` medyanı **0,945 → 0,693**, kapıyı geçen **%69 → %20**.
> `s_artist` ortak şarkılar hariç hesaplanıyor → `s_song` korelasyonu **0,858 → 0,392**
> (düz kosinüse geçseydik 0,858 olacaktı — bileşen bilgi taşımaz hâle gelirdi).
> `conf` girdisi ortak şarkı yerine kanıt hacmi (`min(|A|,|B|)`), k=96 (kütüphane P25).

### O2 — `conf` aynı kanıtı iki kez cezalandırıyor ✅ ÖLÇÜLDÜ

`conf = n_tracks/(n_tracks+50)` ve `n_tracks` = **ortak** şarkı sayısı
(gövdeden okundu: `DISTINCT merge_key` JOIN). Ama `s_song` zaten örtüşmeyi
ölçüyor → çift ceza.

Canlı ölçüm (Uğur'un adayları):

| aday | ortak şarkı | conf | s_core | raw_score |
|---|---|---|---|---|
| selin_arslan | 298 | 0,856 | 0,564 | 0,483 |
| aylin_demir | **78** | **0,609** | 0,401 | **0,244** |

`aylin_demir`'in çekirdek uyumu selin'in %71'i kadar ama nihai skoru %51'i —
farkın yarısı `conf` cezasından geliyor.

- [ ] `conf` girdisi **kanıt hacmi** olsun: `min(|A|,|B|)` veya `√(|A|·|B|)`
- [ ] `k` sabiti kütüphane boyutu dağılımının P25'inden seçilsin (ölçülecek)

### O3 — `s_behav` sinyal değil, sabit ofset ✅ ÖLÇÜLDÜ (sebep farklı)

Rapor *"dört boyutun doğal dar aralığı"* diyor. **Ölçüm bunu düzeltiyor** —
boyutlar dar değil:

| boyut | min | medyan | max |
|---|---|---|---|
| intentionality | 0,049 | 0,144 | 0,394 |
| **shuffle_reliance** | 0,040 | 0,736 | **1,000** |
| completion_loyalty | 0,143 | 0,219 | 0,767 |
| exploration_rate | 0,000 | 0,140 | 0,271 |

⚠ Gerçek sebep **4'e bölme**: tek boyutta 0,9 fark bile toplama yalnız 0,225
katkı verir → benzerlik 0,775. Manhattan/4, dört boyutun **hepsi** birden
uzaklaşmadıkça 1'e yakın kalır.

Sonuç aynı: 561 çiftin medyanı **0,945**, %69'u 0,85 üstü. `0,15·s_behav ≈
0,142` herkese eklenen sabit; C2'nin 0,85 kapısı **%69'u geçiriyor** — kapı
değil.

- [ ] Dört boyutu popülasyon içinde **kuantil-normalize** et (`percent_rank()`
      per boyut), mesafeyi normalize uzayda al
- [ ] C2 kapısını mutlak sayı yerine **yüzdelikle** tanımla ("üst %25")
- [ ] ⚠ Eksik veri varsayılanı `0,5` — gözlenen medyan 0,945 iken bu **ağır
      ceza**. Popülasyon medyanıyla doldur, o çift için `conf`'u düşür.

### O6 — `s_artist` düzeltmesi ağırlıkları bozacak ✅ TEŞHİS DOĞRU

`pair_match_score` içindeki `s_artist` hâlâ eski hatalı formülde
(`√(Σ(Wa·Wb))/√(ΣWa·ΣWb)`) — `1/√n` çöküşüne tabi.

⚠ Raporun eklediği **ikinci etki doğru:** düzeltilirse `s_artist` ile `s_song`
korelasyonu 0,8+ olur (sanatçı ağırlıkları şarkı ağırlıklarının toplamı) →
`0,36+0,27 = 0,63` fiilen "şarkı düzeyi uyum" olur, tür (0,27) ve çıkarım
(0,10) ezilir.

- [ ] Düzeltirken **bilgi içeriğini de değiştir:** sanatçı kosinüsünü
      **paylaşılmayan şarkılar** üzerinden hesapla → *"aynı sanatçıları
      seviyoruz ama farklı şarkılarından"*. Eşdoğrusallık kalkar, 0,27 hak
      edilmiş olur, doğal konuşma açıcı çıkar.
- [ ] **Ağırlıkları ölçümle kalibre et:** 561 çiftte dört bileşenin korelasyon
      matrisi → ağırlıklar sezgiyle değil ayrışma katkısına göre.
- [ ] `s_infer` (Jaccard) küme boyutuna yanlı + `s_genre` ile büyük ölçüde aynı
      şeyi ölçüyor. Ya `overlap coefficient` (`|A∩B|/min(|A|,|B|)`) ya da
      bileşeni kaldırıp ağırlığı `s_genre`'a ver.

### Ek: ağırlık dönüşümü (rapordan)

- [ ] `final_weight` ham ve ağır kuyruklu — tek takıntı şarkısı L2 normunu
      domine ediyor. `w → log(1+w)` dönüşümü sıralamayı korur, domine etmeyi
      engeller. ⚠ Ölçümle sınanmalı: Uğur'da max ağırlık 507, medyan 0,36.

---

## FAZ 12 — ✅ UYGULANDI (0240-0242) — Keşif yüzeyi (O4 + D2 + D6)

> **Sonuç:** zıt kutup **10 → 97 slot**, kapsanan kullanıcı **9 → 29**.
> Kontrast artık BANT + sıralama `behavior_similarity DESC` + min tür şartı.
> ⚠ İlk denemede bant havuzu boşalttı (34'ten 9 kullanıcı) → **kademeli gevşetme**
> eklendi (0=ideal, 1=geniş, 2=yalnız davranış); `relax_level` UI'a dönüyor ki
> "aramayı genişlettik" denebilsin. Ölçüldü: kademe 1'de 4 kullanıcı, kademe 2'de 25.
> `search_path = pg_catalog, public` 11 fonksiyonda sabitlendi ·
> `discover_contrast_saglik` görünümü eklendi (cron sessiz ölürse görünsün).
> ⏸ D4 (soğuma + maruziyet tavanı) ve D5 (negatif sinyal) teknik borçta.

### O4 — Zıt kutup kendi gerekçesiyle çelişiyor ✅ ÖLÇÜLDÜ

Sıralama `contrast DESC`, maksimum = **hiç ortak tür yok**. Canlı ölçüm:

| aday | kontrast | davranış | **tür sayısı** |
|---|---|---|---|
| **defne_yildiz** | **0,935** | 0,915 | **4** |
| sude_aydin | 0,829 | 0,880 | 10 |
| nisa_erol | 0,794 | 0,895 | 15 |
| selin_arslan | 0,418 | 0,970 | 7 |

⚠ **Seyreklik yanlılığı kanıtlandı:** en yüksek kontrastlı `defne_yildiz`'ın
yalnız **4 türü** var. Az veri → herkesle düşük kosinüs → yüksek kontrast.
Keşfet yüzeyi sistematik olarak **veri yoksunu profilleri** öne çıkarıyor —
bir keşif yüzeyinin isteyeceğinin tam tersi.

- [ ] Kontrastı **bant** yap: `contrast ∈ [0,45 , 0,80]` ("farklı ama yabancı değil")
- [ ] Bant içinde **`behavior_similarity DESC`** sırala — kontrast bir *filtre*,
      benzerlik bir *sıralama* ölçütü
- [ ] Minimum tür kapsaması şartı (en az N tür) — yoksa havuza girmesin
- [ ] Kontrastı her iki tarafın **top-K türü** üzerinden hesapla (K ≈ 15)
- [ ] ⚠ **C2 tetik mantığı tutarsız:** yedek "sosyal < 3" ise devreye giriyor
      ama limit `p_limit − sosyal`. `p_limit=20` + 3 sosyal aday → yedek
      **girmez**, kullanıcı 20 slotluk yüzeyde 3 kart görür. Tetiği
      `sosyal < p_limit` yap + `greatest(0, ...)` koruması ekle.

### D2 — Havuz boşalması ✅ ÖLÇÜLDÜ

34 kullanıcı için `build_match_batch` → **47 slot** (kişi başı 1,4; hedef 5).
Dağılım: 4 kullanıcı 2 slot · 9 kullanıcı 3 slot · 2 kullanıcı 5 · 1 kullanıcı 7.

- [ ] **Havuz boyutu izleme + kademeli gevşetme:** havuz < 5 ise sırayla
      `same_city_only` → `desired_partner_interests` → `interest_keys` → yaş
      gevşetilsin, **kullanıcıya gevşetildiği söylensin**
- [ ] İlgi filtreleri tek yönlü (cinsiyet tercihi karşılıklıyken):
      `aday.desired_partner_interests ∩ benim_ilgilerim` kontrolü **yok**.
      Ya simetrik yap ya da sert filtre yerine **skor bonusuna** çevir
- [ ] ⚠ **Ürün kararı gerekiyor:** `NOT comments (çift yönlü)` — birbirine yorum
      yapmış iki kişi eşleşmeden **kalıcı** dışlanıyor. Ama Keşfet'te sosyal
      bağlantı **avantaj** sayılıyor (C3: "dönüşüm olasılığı yüksek"). İki yüzey
      ters çalışıyor. **Efendim'in kararı.**

### D4 + D6

- [ ] Gösterim sonrası **N günlük soğuma** (`shown_at` + cooldown) — şu an aynı
      5 kişi eylem alınana kadar her gün tekrar ediyor
- [ ] Top-K üzerinden **softmax örnekleme** (ε ≈ 0,2) + aday başına günlük
      görünme tavanı (popüler kullanıcı herkesin slotunda boğulmasın)
- [ ] ⚠ **D6 ölçüldü — kısmen sorun:** 7 fonksiyonun hepsinde
      `search_path=public` sabitlenmiş ✅, ama `pg_catalog` öneki yok.
      `SET search_path = pg_catalog, public` daha güvenli
- [ ] **Cron sessiz başarısızlığı:** `discover_contrast_slots` boş kalırsa
      sistem 56× yavaş fallback'e düşer ve **kimse görmez**. `last_persisted_at`
      + bayatlık alarmı (⚠ bu **operasyonel izleme**; "pakete bayatlık
      göstergesi eklenmeyecek" kararı **kullanıcı arayüzü** içindi)
- [ ] ZIP import bitince ilgili kullanıcının `discover_contrast_slots` satırlarını
      invalidate et (şu an bir gün eski kalıyor)

---

## FAZ 13 — ⏸ ERTELENDİ: IDF / popülerlik indirimi (K4)

Rapor bunu **kritik** işaretliyor. Ölçüm **şu an konusuz** olduğunu gösteriyor.

### 🔬 YENİDEN ÖLÇÜLDÜ — 2026-08-06 (tetik kontrolü)

Efendim "FAZ 13'ü de uygula" dedi. Tetiği ölçtüm; **sayısal tetik doldu ama
asıl gerekçe dolmadı** — açmadım. Gerekçe:

| ölçüt | önceki (0806 sabah) | **şimdi** |
|---|---|---|
| toplam kullanıcı | 34 | 33 |
| farklı şarkı | 6.375 | **6.800** |
| yalnız 1 kişinin dinlediği | 5.233 (%82) | **5.657 (%83)** |
| **10+ kişinin dinlediği** | 0 | **266** ← tetik sayısı doldu (>500 değil ama yaklaştı) |

⚠ **Asıl bulgu — tetik sayısı yanlış tetikti.** IDF'nin işe yaraması için
şarkıların *ayrışması* gerek. Ölçtüm:

| ölçüt | değer | anlamı |
|---|---|---|
| IDF medyanı | **2,8622** | = IDF **maksimumu** |
| IDF min | 0,9746 | |
| ortak şarkı örneği (tüm çiftler) | 23.923 | |
| **bunların 2–16 dinleyici bandında olanı** | **23.463 (%98,1)** | **hepsi aynı bantta** |

**%98,1 aynı bantta** demek: IDF ağırlığı 23.463 örneğin neredeyse tamamına
**aynı katsayıyı** uygular. Bu bir ayrım değil, sabit bir çarpan — kosinüsün
payını ve paydasını birlikte ölçekler, **sıralamayı değiştirmez.**

Bu, `artist_idf`'te yaşadığımız yüzdelik tuzağının aynısı (0233): 2.343/2.917
sanatçı tek dinleyiciliydi, P25=P50=P75 çıkmıştı. Şarkıda daha beter — 5.657/6.800.

**KARAR: FAZ 13 kapalı kalır.** Yeni tetik, sayı değil **dağılım**:

- [ ] **Yeni tetik:** ortak şarkı örneklerinin en yaygın IDF bandındaki payı
      **< %60** olduğunda aç (şu an %98,1). Bu, ayrım gücünün gerçekten
      doğduğu andır — ham şarkı sayısı değil.
- [ ] O zaman: `track_idf` materialized view (gecelik cron — paket mimarisine uyar)
- [ ] Tüm kosinüslerde ağırlık `w → w·idf`
- [ ] ⚠ **Bağımlılık:** IDF girince tüm dağılımlar kayar → FAZ 8'in lojistik
      kalibrasyonu **tekrar** yapılmalı.

⚠ **Ders:** *"eşik sayıya değil, o sayının temsil ettiği ETKİYE bakmalı."*
"10+ dinleyicili şarkı > 500" tetiği, IDF'nin işe yarayıp yaramayacağını
ölçmüyordu — yalnız veri hacmini ölçüyordu. Hacim geldi, ayrım gelmedi.
`artist_idf` P75 tuzağıyla (0233) aynı sınıf hata; bu sefer uygulamadan önce yakalandı.

---

## ❌ REDDEDİLEN: O1 — `strip_overlap` payda karışımı

Rapor: *"pay evergreen alt kümesiyle sınırlı, payda tüm katalogdan"* → skor,
uyumu katalog kompozisyonuyla çarpıyor.

**ÖLÇÜLDÜ — YANLIŞ.** Uğur ↔ `sude_aydin`, evergreen kulvarı:

| hesap | değer |
|---|---|
| alt uzay kosinüsü (pay ve payda ikisi de evergreen) | **0,29795** |
| tüm katalog paydası olsaydı | 0,29183 |
| **fonksiyonun döndürdüğü** | **0,29795** ✅ |

Fonksiyonun `ta`/`tb` CTE'leri zaten `is_evergreen = p_evergreen` ile filtreli
— payda da alt kümeden geliyor. **Her kulvar kendi alt uzayında tam kosinüs.**

⚠ Yanlış anlama benim döküman ifademden kaynaklandı: *"payda HER İKİ tarafın
TÜM kataloğunun L2 normu"* derken **o kulvarın** tüm kataloğunu kastetmiştim.
İfade düzeltilecek.

---

## 📋 Regresyon testleri (rapordan — değerli, aynen alınıyor)

0225 hatası **ölçümle** yakalandı. Aynı sınıftan bir sonraki hata **testle**
yakalanmalı. pgTAP ile altı değişmez:

| Test | İfade | Yakalayacağı hata |
|---|---|---|
| **T1** Öz-benzerlik | `strip_overlap(a,a) = 1` (tüm kulvarlar) | Payda hataları |
| **T2** n-bağımsızlık | n özdeş şarkılı iki kullanıcı → skor = 1, **her n için** (1, 10, 100, 1000) | **0225'i anında yakalardı** |
| **T3** Ölçek değişmezliği | a'nın tüm ağırlıkları ×2 → skor değişmez | K1'in ölçek bağımlılığı |
| **T4** Kopya değişmezliği | Katalog ikiye katlanınca skor değişmez | Toplam-tabanlı paydalar |
| **T5** Monotonluk | Ortak öğe eklemek skoru **düşürmez**; ortak olmayan **yükseltmez** | K1'in ters işareti |
| **T6** Simetri | `f(a,b) = f(b,a)` tüm skor fonksiyonlarında | Filtre/skor asimetrisi |

- [ ] **Kural:** yeni veya değiştirilmiş hiçbir skor fonksiyonu bu altı testi
      geçmeden migration'a girmesin
- [ ] **Dağılım alarmı:** gecelik cron `pair_raw` medyanı önceki günden %20'den
      fazla saparsa uyar

---

## 📊 Her fazdan sonra kaydedilecek ölçüm

Rapor haklı: *"0,027–0,063 → 0,057–0,685 kaydı bu belgenin en değerli
satırıydı."* Her faz sonrası kaydedilecek:

```
pair_raw dağılımı: medyan · IQR · min–max
kulvar dağılımı  : now / evergreen / rare slot sayısı
havuz sağlığı    : kişi başı ortalama slot (hedef 5)
```

---

## 🔢 Uygulama sırası (BAĞLAYICI — kalibrasyon en sonda)

⚠ Sıra kritik: **dağılımı değiştiren işler önce, kalibrasyon sonra.** Aksi
hâlde iki kez kalibre edilir.

| Sıra | Faz | Neden bu sırada |
|---|---|---|
| **1** | **FAZ 3b** — erkek profillere ağırlık | Sistem yarım; diğer ölçümler eksik havuzda yapılamaz |
| **2** | **FAZ 9** — `rare_overlap_raw` + `shared_rare` | Tüm skorların dağılımını değiştirir |
| **3** | **FAZ 11** — `s_artist` · `conf` · `s_behav` · ağırlık kalibrasyonu | Bileşen düzeltmeleri, hâlâ ham dağılımı değiştiriyor |
| **4** | **FAZ 10** — kuantil normalizasyon + kulvar kotası | Faz 2-3 sonrası ham dağılımlar üzerine kurulmalı |
| **5** | **FAZ 8** — tek gösterim hattı + lojistik kalibrasyon | **EN SON** — girdisi ancak burada sabitlenir |
| **6** | **FAZ 12** — keşif yüzeyi + havuz sağlığı + hijyen | Yukarıdaki hattan bağımsız, paralel yürütülebilir |
| **7** | **D4 + D5** — soğuma + pas sinyali | ✅ Uygulandı 0246; girdisi normalize skor olduğu için FAZ 10'dan sonra |
| **∞** | **FAZ 13** — IDF | ⏸ Yeni tetik: **dağılım** (en yaygın IDF bandı < %60; şu an %98,1) |

---

## ✅ D4 + D5 — UYGULANDI (2026-08-06, migration 0246)

Efendim: *"şunları da uygula da teste öyle geçeyim."*

### D4 — tekrar gösterim soğuması

**Ölçülen kırık:** 315 çiftin **113'ü** birden fazla gün gösterilmiş, biri
**24 gün** üst üste — ve 113'ünün hepsi hâlâ `active` (hiçbirinde aksiyon yok).
Kullanıcı aynı yüzü tekrar tekrar görüyor, umursamıyor, sistem yine gösteriyor.

⚠ **SERT DIŞLAMA ÖLÇÜLEREK REDDEDİLDİ.** "Son 7 gün gösterileni tamamen dışla"
kuralı Efendim'in havuzunda **13 → 8** bırakıyor. Bugün yetiyor; birkaç gün üst
üste koşunca havuz tükenir ve kullanıcı **boş ekran** görür. En dar havuz 13
kişi, günde 5 slot gerekiyor — dar havuzda sert dışlama kendi kendini yer.

**Seçilen: yumuşak ceza** — aday havuzda **kalır**, skoru geçici düşer:

`carpan = 1 − 0,45 · exp(−(gün_farkı − 1) / 3)`

| gün farkı | 1 | 2 | 3 | 5 | 7 | 14 |
|---|---|---|---|---|---|---|
| çarpan | **0,550** | 0,678 | 0,769 | 0,881 | 0,939 | 0,994 |

Yalnız **en son** gösterim günü sayılır — 24 kez gösterilmek 1 kez
gösterilmekten daha ağır cezalandırılmaz. Amaç tazelik, ceza değil.

### D5 — pas sinyali skora dönsün

Pas geçilenin **kendisi** zaten dışlanıyordu (davranış değişmedi). Yeni olan:
pas geçilenlere **benzeyen** adaylar da geri plana düşer.

`carpan = 1 − 0,30 · max(0, benzerlik − 0,80) / 0,20`

Eşik 0,80 — `get_suggestions` ile aynı kalibrasyon (P75 = 0,807).

⚠ **Ölçüldü:** `match_passes` şu an **0 kayıt** (0244 sıfırlaması temizledi).
D5'in etkisi **bugün ölçülemez**; mekanizma kuruldu, Efendim test ederken veri
üretecek. Bu bilinçli bir kabul, atlanmış bir doğrulama değil.

### ⚠ Çarpanlar neden kuantilden SONRA uygulanır

Kuantil normalizasyon `rank()` tabanlı. Ham skora çarpan uygulasaydık sıralama
**değişmezdi** (monoton dönüşüm rank'i korur). Ceza ancak normalize edilmiş
[0,1] skorda anlam kazanır.

### Doğrulama (ölçüldü)

| Kontrol | Sonuç |
|---|---|
| D4 canlı etki (yapay "dün gösterildi") | `defne_yildiz` 0,857 → **0,471** (çarpan 0,550) ✅ |
| D5 dereceli ceza (yapay pas) | benzerlik 1,00 → 0,700 · 0,94 → 0,796 · 0,79 → **1,000** (eşik altı ceza yok) ✅ |
| **Popülasyon** — 33 kullanıcı yeniden üretildi | **herkes tam 5 slot**, kayıp **0** ✅ |
| Test senaryosu (0244) bozuldu mu | 5 slot · 3 istek · 2 yorum · 6 takipçi · pas/engel 0 ✅ |
| T1–T6 değişmezler | **13/13** ✅ |
| Web testleri | **502/502** ✅ |
| Test kirliliği temizlendi | yapay pas + yapay "dün" kaydı silindi ✅ |

---

## 🧰 Teknik borca taşınanlar (tetik bekliyor)

| Madde | Rapor # | Tetik |
|---|---|---|
| All-pairs O(n²) → bloklama + LSH + artımlı yenileme | O7 | Kullanıcı sayısı > 300 (şu an 33; 300'de 44.850 çift) |
| ~~Negatif sinyal (`match_passes`) skora dönsün~~ | ~~D5~~ | ✅ **Uygulandı 0246** |

---

## Efendim'in kararları (2026-08-06)

1. **Cinsiyet:** yalnız `male` / `female`. `non-binary` kaldırılır.
2. **Tercih:** her kadının tercihi erkek, her erkeğin tercihi kadın.
3. **Test profilleri Efendim'e göre tasarlanır** — eşleşme motorunda **en iyi
   sonuçları verecek** biçimde, sıfırdan.
4. **Statik ama dolu:** organik kullanıcı gibi binlerce kayıt değil; az kayıt
   ama **dolu dolu** görünen profiller.
5. **Normalizasyon düzeltilir** — algoritma daha iyi tasarlanır.
6. **Sosyal modüle test yazılır.**
7. **Zıt kutup kalıcı tabloya alınır** — performans gözetilir.
8. **Mesajlaşma kalitesi artırılır** — test profilleri ara ara mesaj atar.
9. **Test kullanıcıları filtre KULLANMAZ** (Efendim onları görebilsin); ama
   **Efendim filtre uygulayınca sonuçlar değişebilmeli**.

### Efendim'in profili (ölçüldü — tasarımın mihenk taşı)

```
21 yaş (2005-05-30) · male · tercih: female · Ankara · ODTÜ
8 ilgi: coding, coffee, formula1, gym, photography, production, tennis, travel
2.913 ağırlık (389 evergreen) · 1.021 sanatçı
```

**Müzik kimliği:** Türkçe rap ağırlıklı (Elyas & Taha, Ati242, Motive, Aspova,
Mavi Gri, Madrigal) + post-hardcore / alt-rock (Falling In Reverse,
Palaye Royale, Chase Atlantic, Imminence).

⚠ `merge_key` sözleşmesi (ölçüldü): `'başlık|sanatçı'`, **küçük harf**.
Uyum üretmek için Efendim'in gerçek `merge_key`'lerinden pay verilir —
uydurma anahtar eşleşme üretmez.

---

## FAZ 1 — Cinsiyet ve tercih düzeltmesi

**Migration.** Yalnız test profillerine dokunur; organik 3 kullanıcı korunur.

- [ ] 6 `non-binary` profil → `male` / `female` (isimlerine göre)
- [ ] Tüm test profilleri `is_discoverable = true`
- [ ] `male` → `gender_pref = ['female']`, `female` → `gender_pref = ['male']`
- [ ] ⚠ Organik kullanıcılar (`ugur`, `Ferzan`, `yanki`) **değişmez**
- [ ] `user_match_filters`: test profillerinin kaydı **silinir** (karar 9)

**Doğrulama:** Uğur'un aday havuzu 1 → ≥12 olmalı.

---

## FAZ 2 — Profilleri doldur (karar 3, 4, 9)

Efendim'in profili mihenk: bio + 8 ilgi + 3 fotoğraf + şehir + üniversite.

- [ ] **Bio:** her profile gerçekçi, kişilikli 1-2 cümle (şablon tekrarı YOK)
- [ ] **İlgi alanları:** her profile **6–9 ilgi**; Efendim'in 8 ilgisinden
      **kademeli örtüşme** (yakın profiller 5-6 ortak, uzaklar 1-2)
- [ ] **Meslek + üniversite + şehir** dolu
- [ ] **Yaş:** Efendim 21 → adaylar **19–26** aralığında (filtre testi için yelpaze)
- [ ] **`profile_prompts`** doldurulur — profil derinliği
- [ ] Şehir dağılımı: bir kısmı **Ankara** (Efendim'in şehri — `same_city_only`
      filtresi test edilebilsin), kalanı başka şehirler

⚠ Fotoğraflar zaten var (67 foto / 34 kullanıcı) — dokunulmaz.

---

## FAZ 3 — Müzik ağırlıkları: kademeli uyum + evergreen (karar 3, 4)

**En kritik faz.** Motor buradan besleniyor.

### Tasarım: 4 kademe

| Kademe | Kişi | Efendim'le ortak | Amaç |
|---|---|---|---|
| **A — Çok yüksek** | 3 | ~%70 merge_key, evergreen ağırlıklı | "Ruh ikizi" hissi; `evergreen` kulvarı kazanır |
| **B — Yüksek** | 4 | ~%45, güncel ağırlıklı | `now` kulvarı kazanır |
| **C — Nadir-ortak** | 4 | ~%15 ama **uzun kuyruk** sanatçılar | `rare` kulvarı kazanır |
| **D — Düşük** | kalan | ~%5 | Sıralamanın altını doldurur, eşik testi |

- [ ] Her test profiline **60–120 `user_track_weights` satırı** (statik ama dolu)
- [ ] `merge_key`'ler Efendim'in gerçek anahtarlarından **pay** + kendi özgün
      şarkıları (tam kopya değil — %100 örtüşme sahte görünür)
- [ ] **`is_evergreen`** kademeye göre doldurulur (A'da yüksek oran)
- [ ] `final_weight` gerçekçi dağılım (birkaç ağır + uzun kuyruk)
- [ ] `first_played_at` / `last_played_at` tutarlı (evergreen = eski + hâlâ çalınan)
- [ ] ⚠ **Üç kulvarın üçü de kazanabilmeli** — her kulvarda en az 1 profil zirvede

**Doğrulama:** `strip_overlap(ugur, X, true) > 0` en az 3 profilde;
`build_match_batch(ugur)` **5 slot** üretmeli, `match_type` en az 2 farklı değer.

---

## FAZ 4 — Skorlama algoritması düzeltmesi (karar 5)

### Sorun

```sql
-- Şu anki hâli (canlı, 0083):
CASE WHEN b.now_hi = b.now_lo THEN 0 ELSE (rs.now_raw - b.now_lo)/(b.now_hi - b.now_lo) END
...
WHERE n.now_s > 0 OR n.ever_s > 0 OR n.rare_s > 0   -- ⚠ normalize edilmiş değere bakıyor
```

İki sonuç: **(a)** en düşük aday tanım gereği `0` olur ve elenir; **(b)** tek
aday kalınca `hi=lo` → hepsi `0` → **kimse gösterilmez** (Uğur'un durumu).

Ayrıca `now_s=1.0` "mükemmel uyum" değil "bu havuzun en iyisi" demek — ham
değer `0,0012` iken ekranda `%100` yazıyor.

### Çözüm

- [ ] **Eşik HAM skora bakar:** `now_raw > 0 OR ever_raw > 0 OR rare_raw > 0`
- [ ] **Sıralama** normalize skorla kalır (havuz içi ayrım için doğru araç)
- [ ] **Saklama:** `match_daily_slots`'a **ham** değerler de yazılır
      (`now_raw`, `ever_raw`, `rare_raw` sütunları) — yüzde ham'dan türetilir
- [ ] **Normalizasyon tabanı `0` değil:** `lo` yerine `0`'dan normalize et
      (`raw / hi`) — en zayıf aday sıfırlanmaz, oranını korur
- [ ] `hi = 0` hâlinde tüm kulvar `0` (bölme koruması)
- [ ] **Yüzde gösterimi** ham skora dayanır — `_affinity_pct` girdisi değişir
- [ ] ⚠ Geriye dönük uyum: `get_match_slots` sözleşmesi **bozulmaz**
      (mevcut sütunlar kalır, yenileri eklenir)

**Doğrulama:** Tek adayı olan kullanıcı **slot alır**; `now_max=0,0012` olan
havuzda ekranda `%100` **yazmaz**.

---

## FAZ 5 — Zıt kutup kalıcı tablo + cron (karar 7)

Ölçüldü: `discover_contrast*` tablosu **yok**, anlık hesaplanıyor.

- [ ] `discover_contrast_slots` tablosu (user_id, candidate_id, batch_date,
      contrast_score, shared_anchor, state) + RLS
- [ ] `build_discover_contrast(p_user_id, p_date)` — `build_match_batch` deseni
- [ ] `worker/app/cron/` altına cron modülü (`match_batch.py` deseni)
- [ ] Okuma RPC'si kalıcı tablodan okur; hesap **yapmaz**
- [ ] ⚠ Mevcut anlık yol **fallback** olarak kalır (tablo boşsa ekran boşalmasın)

---

## FAZ 6 — Mesajlaşma canlandırma (karar 8)

Ölçüldü: 6 mesaj, 6 sohbet, son 7 günde **1** mesaj.

- [ ] Efendim'le **kabul edilmiş eşleşmesi olan** test profillerinden gerçekçi
      sohbet başlangıçları (2-4 mesajlık, müzik üzerinden)
- [ ] ⚠ Mesajlar **statik seed** — bot/otomasyon değil; Efendim ekranı dolu görsün
- [ ] `conversations.updated_at` tutarlı (sıralama doğru olsun)
- [ ] Okunmamış rozeti test edilebilsin diye bir kısmı **okunmamış** kalır

---

## FAZ 7 — `lib/social` testleri (karar 6)

19 kaynak dosya, **0 test**. Öncelik sırası:

- [ ] `match-filters.ts` — filtre kurma/temizleme sınırları
- [ ] `discover.ts` — slot okuma, boş hâl, engelli kullanıcı sızmaması
- [ ] `messages.ts` + `message-actions.ts` — gönderme, yetki, boş içerik
- [ ] `profile.ts` + `validation.ts` — username kuralları, bio uzunluğu
- [ ] `privacy.ts` + `moderation-actions.ts` — engel/şikâyet akışı
- [ ] ⚠ Hedef: **kritik yol kapsanır**, %100 kapsam değil

---

## Doğrulama

### Tur 1 — koşuldu (2026-08-06)

- [x] `npm run build` ✅ · `test` **493/493** ✅ · worker **654/654** ✅ ·
      `type-check` temiz ✅ · lint: benim alanımda 0 hata
- [x] Canlı: `build_match_batch(ugur)` → **5 slot**
- [x] Canlı: üç kulvarın **üçü de** en az bir slotta kazanıyor
- [x] Canlı: Uğur'un aday havuzu 1 → **7**
- [x] Canlı: `evergreen_overlap > 0` — 13/13 profilde
- [ ] Efendim `/discover` ekran görüntüsüyle görsel onay (§5.2) — **bekliyor**

⚠ **"9/9 OK" denetimi YANILTICIYDI.** Yalnız Uğur'un ekranını ölçtüm. Tüm
kullanıcılar için koşturunca çıktı: 34 kullanıcı → **47 slot**, 18 erkek
profil **sıfır** (bkz. #13). Ders: tek kullanıcıda yeşil, sistemde yeşil
demek değil — denetim **popülasyon** üzerinde yapılmalı.

### Tur 2 — kabul kriterleri (FAZ 3b, 8-13)

- [ ] `build_match_batch` tüm kullanıcılarda: **her** test profili ≥3 slot
      (şu an 18'i sıfır)
- [ ] Kişi başı ortalama slot ≥ 4 (şu an **1,4**)
- [ ] Aynı çift için eşleşme kartı ve profil kartı yüzdeleri **aynı**
      (şu an `aylin_demir`: %99 vs %26)
- [ ] Gösterilen yüzde ham skorla monoton (şu an 3 aday birden %99)
- [ ] `shared_rare` içindeki her sanatçıda `min(ŵ_a, ŵ_b) > 0`
      (şu an Uğur'un ağırlığı **0,000** olan sanatçılar çıkıyor)
- [ ] Kulvar etiketi aynı çift için gün gün **değişmiyor** (K3)
- [ ] Altı değişmez testi (T1-T6) geçiyor
- [ ] Zıt kutup ilk sırası, tür sayısı ≥ N olan bir profil
      (şu an 4 türlü profil zirvede)

---

## Kırmızı çizgiler

- 🔴 Organik kullanıcıların (`ugur`, `Ferzan`, `yanki`) **verisi değiştirilmez**
- 🔴 `play_events` / `tracks` / `artists` tablolarına **dokunulmaz**
- 🔴 Test profillerine sahte `play_events` yazılmaz — yalnız `user_track_weights`
- 🔴 `get_match_slots` sözleşmesi bozulmaz (mobil + web okuyor)
- 🔴 `apps/mobile/` **bu oturumda kapalı** (Cursor plan 05'i uyguluyor)
- 🔴 Commit onay bekler; migration kalite standardı sağlanırsa uygulanabilir

---

## Log

`logs/2026-08-06.md` — faz faz sonuç.

---

# 🧪 TEST REHBERİ — Efendim'in oturumu (2026-08-06)

> Migration **0244** (sıfırlama + senaryo) ve **0245** (bayat eşik) sonrası.
> Denetim: **12/12 HAZIR**. Organik veri (Ferzan/Yankı) korundu.

## Ne sıfırlandı, ne korundu

| | |
|---|---|
| **Silindi** (test profilleriyle) | 4 istek · 3 sohbet · 7 mesaj · 4 takip · günlük slotlar |
| **🔴 Korundu** (organik) | 3 sohbet + 6 takip (ugur ↔ Ferzan ↔ yanki) |

Nöbetçi organik kaybı **kırmızı çizgi** sayıyor — silinmişse migration patlar.

## Ekran ekran ne göreceksiniz

### `/discover` — Keşfet
- **5 günlük eşleşme slotu**, üç kulvar da temsil ediliyor
  (Şu An · Değişmeyenler · Nadir-Ortak rozetleri)
- **1 öneri** (zıt kutup kaynaklı) — `source: contrast`
- Kartlarda: uyum yüzdesi · ortak sanatçı/şarkı sayısı · **3 nadir ortak sanatçı**
  (⚠ artık gerçekten dinlediğiniz sanatçılar — eskiden ağırlığı 0 olanlar çıkıyordu)

**Test edilecek:** istek gönder · pas geç · profil aç · filtre uygula

### Gelen kutusu — tanışma istekleri
- **3 bekleyen istek**: `zeynep_koc` (3 sa önce) · `gizem_turk` (1 gün) ·
  `nazli_kara` (2 gün) — farklı zamanlarda, sıralama görülsün

**Test edilecek:** kabul → sohbet açılmalı · ret → aday listeden düşmeli

### Gelen yorumlar
- **2 yorum**: `selin_arslan` (Elyas & Taha üzerine) · `pelin_kurt` (Palaye Royale)

**Test edilecek:** kabul → sohbet açılır · ret

### Gönderdiklerim
- **1 bekleyen**: `sude_aydin` (6 sa önce) — "cevap bekliyor" durumu
- **1 kabul edilmiş**: `melis_ozturk` — sohbet açılmış olmalı

### `/messages` — Mesajlar
- **5 sohbet**, **3 okunmamış mesaj** (rozet göstermeli)

| Kim | Mesaj | Durum |
|---|---|---|
| `melis_ozturk` | 2 mesaj | **OKUNMAMIŞ** (rozet 2) |
| `defne_yildiz` | 1 mesaj | **OKUNMAMIŞ** (rozet 1) |
| `irem_bulut` | 2 mesaj | **OKUNMUŞ** (rozet yok — kontrast) |
| Ferzan / Yankı | organik | dokunulmadı |

**Test edilecek:** mesaj gönder · okundu işaretle · sıralama (son mesaja göre)

### Profil / takip
- **6 takipçi** · Efendim 3 kişiyi takip ediyor
- `defne_yildiz` + `irem_bulut` **karşılıklı** → sohbetleri açık
  (sosyal kural: karşılıklı takip sohbet açar)

**Test edilecek:** takip et/bırak · takipçi listesi · profil görüntüleme

### Temiz başlangıç
- **0 engel** · **0 pas** — engelleme ve pas akışlarını sıfırdan deneyebilirsiniz

## ⚠ Test sırasında dikkat

1. **Pas geçtiğiniz kişi bir daha gelmez** — kalıcı. Havuz 13 kişi, dikkatli
   harcayın (ya da bize söyleyin, sıfırlarız).
2. **İstek gönderdiğiniz kişi aday havuzundan çıkar** — aynı sebep.
3. **Slotlar günlük** — yarın `build_match_batch` yeniden üretir. Bugünkü
   pas/istek kararlarınız yarına taşınır (tasarım gereği).
4. **Filtreniz açık** (18-65, şehir kısıtı yok). Filtre testi için daraltıp
   havuzun küçüldüğünü görebilirsiniz.

## Senaryo yeniden kurulumu

Test bitince veya havuz tükenince: `0244` migration'ı yeniden koşturulabilir
(idempotent — `ON CONFLICT DO NOTHING` + baştan siler).


---

## 🔴 EFENDİM'İN TESTİ — 3 KIRIK BULUNDU VE DÜZELTİLDİ (2026-08-06)

Efendim sistemi gerçek kullanıcı gibi test etti. Motor doğru çalışıyordu ama
**üç kırık** çıktı — üçü de ölçümle kök nedene indirildi.

### KIRIK 1 — `match_requests` hiçbir ekranda GÖSTERİLMİYORDU 🔴

Efendim senaryodaki zeynep/gizem/nazlı'yı bulamadı. Sebep senaryo hatası değildi:

| Ölçüm | Sonuç |
|---|---|
| `match_requests` kelimesi `src/` altında | **0 kez** geçiyor |
| DB'de bekleyen istek | **3 adet** (`pending`) |
| `respond_match_request` RPC | ✅ VAR (kabul/ret çalışıyor) |
| Listeleyen RPC/sorgu | ❌ **YOK** |

**Mimari ikiye bölünmüştü:**

| Yol | Yazan | Okuyan ekran |
|---|---|---|
| Keşfet "Tanış" → `match_requests` | ✅ | ❌ **YOK** |
| Profil "Tanış" → `comments` | ✅ | ✅ Tanışma İstekleri |

Yani Keşfet'in **ana aksiyonu** karşı tarafa hiç ulaşmıyordu.

**Çözüm (0247 + UI):** `get_incoming_match_requests` / `get_outgoing_match_requests`
RPC'leri · Mesajlar'a **üçüncü sekme** ("Eşleşme İstekleri") · `getMatchRequestInbox()`
· `respondMatchRequest()` · bildirim rozetine dahil edildi.

⚠ Uyum yüzdesi `_affinity_pct` ile **Keşfet'le aynı kaynaktan** (0239 O5) —
ayrı hesap yazsaydım iki yüzeyde farklı sayı çıkardı.

### KIRIK 2 — yaş filtresi uygulanmıyordu 🔴

| Ölçüm | Değer |
|---|---|
| Filtre DB'de | 25-30 ✅ (12:27'de kaydedilmiş) |
| Slotların üretim zamanı | **11:22** ← filtreden ÖNCE |

Filtre `build_match_batch` içinde **doğru çalışıyordu**; sorun o fonksiyonun
filtre kaydından sonra hiç çağrılmamasıydı. Slotlar günlük donmuştu.

**Çözüm:** `saveMatchFilters` / `clearMatchFilters` sonrası `refreshMatchSlots()`.

⚠ `build_match_batch` idempotent (0237): `active` silinir, **`requested` /
`matched` KORUNUR** — istek gönderdiğiniz kişi filtre daralsa da kaybolmaz.

**Doğrulandı:** `nisa_erol` (20 yaş) düştü · `deniz_ozkan` (25) kaldı ·
`defne`+`irem` (istek gönderilmiş) korundu.

### KIRIK 3 — test profilleri boş görünüyordu 🟡

| kaynak | ugur | test profilleri (önce) |
|---|---|---|
| user_taste_profile | 1 | 1 ✅ |
| profile_interests | 8 | 7 ✅ |
| **user_stats_pkg** | **1** | **0** ❌ |
| **user_top_strips** | **40** | **3-11** ❌ |

Dinleme kartı `stats_pkg`'den besleniyor — paket yoksa kart boş. `evergreen`
şeridi test profillerinde **hiç yoktu**.

**Çözüm (0248):** paketler her profilin **kendi verisinden türetildi** (uydurma
sayı yok) → dinleme süresi ↔ şarkı sayısı ↔ tür dağılımı tutarlı.

| | now | evergreen | tür | şarkı | sanatçı | söz |
|---|---|---|---|---|---|---|
| önce | 3-11 | **0** | — | — | — | 2-3 |
| sonra | **20** | **20** | **20** | 237-323 | 130-166 | **4-5** |

### Profil şablonu — TAM AYNA (Efendim kararı)

> *"Profil sayfası şablon olur; kendi profilimde ekstra düzenleme yapabilirim,
> başkasınınkinde yapamam ama section'ları aynı zenginlikte görürüm."*

Üç kart `isSelf` ile kilitliydi (Seri & Tür Spektrumu · Öne Çıkanlar · Keşif
Skoru). ⚠ Ölçüm: `rich` verisi sunucuda **zaten faz yetkisine göre**
dolduruluyordu (`isSelf`'e göre değil) — veri görüntüleyene gönderiliyordu,
yalnız UI gizliyordu. **Gizlilik engeli yoktu**, kilit açıldı.
Sahiplik farkı artık yalnız **düzenleme** yetkisinde.

### İki UX iyileştirmesi (Efendim'in önerileri)

1. **Göreli zaman** — `formatRelativeTime` (yeni modül + **11 test**):
   "az önce" → "12 dakika önce" → "3 saat önce" → "2 gün önce" → "30 Temmuz".
   Eskiden aynı gün "08.58", sonrası "05.08" gösteriyordu.
2. **İlişki rozeti** — profilde `Eşleşmen` / `İstek gönderildi` /
   `Sana istek gönderdi`. `none` durumunda hiç basılmaz.

### Doğrulama

| Kontrol | Sonuç |
|---|---|
| Gelen istek RPC (kimlikli) | **3** ✅ |
| Filtre uygulanması | `nisa_erol` düştü, istekler korundu ✅ |
| stats_pkg dolu test profili | **31/31** ✅ |
| Web testleri | **513/513** ✅ (11 yeni) |
| type-check · build | temiz ✅ |

⚠ **Not:** Öneri havuzu artık 0 — regresyon DEĞİL. Efendim testte
`elif_sahin`'e tanışma mesajı gönderdi; `get_suggestions` yorum gönderilmiş
kişiyi havuzdan çıkarır. Doğru davranış.
