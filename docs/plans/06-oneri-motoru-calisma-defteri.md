# Öneri Motoru — Çalışma Defteri

> **Durum:** deneme aşaması, **koda dökülmedi**. Efendim: *"önce bir iki örnek
> playlist üstünden burada deneyelim, sistem güçlenince koda döküp yayınlarız."*
> **Bağlayıcı kararlar:** [`../reference/oneri-motoru-karar-referansi.md`](../reference/oneri-motoru-karar-referansi.md) (K1-K15)
> **Şema:** migration 0205-0207 (canlıda) · **Sayfa:** `/rosetta` atölyesi
>
> ⚠ **Bu belgedeki sayılar 2026-08-04 ölçümüdür. Karar anında YENİDEN ÖLÇ.**
> (project rules §6.1: ölçüm bozulur, yöntem bozulmaz.)

---

## 1. Sorun

Bir şarkının bir playlist'e ait olup olmadığına karar vermek. İki çıktı:
**Öneriler** (bu listeye yakışacaklar) ve **Kaldırma** (havayı bozanlar).

⚠ **Audio Features YOK** (K12, ölçüldü): `energy`, `valence`, `tempo` için sıfır
kolon. Benzerlik yalnız **proxy** ile: sanatçı kümesi, tür slotları, yıl, süre,
davranış.

---

## 2. Yöntem

### 2.1 DNA seçimi (K5-K10: playlist başına 5 referans)

```
skor = 0.45 × (dinleme / listenin en çoğu)
     + 0.35 × bağlılık
     + 0.20 × güncellik
```

| Bileşen | Kural | Neden |
|---|---|---|
| **bağlılık** | `duration_ms` varsa `ort_ms/duration`; **yoksa** ≥120 sn → 0.85 | ⚠ Süre bilgisi eksik şarkı cezalandırılmamalı (aşağıda K1) |
| **güven kırpması** | <5 dinleme → bağlılık **yarıya** iner | ⚠ Tek dinleme kanıt değildir (K2) |
| **güncellik** | 90 gün → 1.0 · 1 yıl → 0.6 · daha eski → 0.25 | liste yaşıyor mu |
| **çeşitlilik** | sanatçı başına **en fazla 1** referans | ⚠ Yoksa DNA "Sade + INNA" olur (K3) |

İlk 3 = **Core** (K9: değişmez omurga), 4-5 = **Flexible**.

### 2.2 Uyum skoru (bir şarkı bu listeye ait mi?)

```
uyum = 0.35 × sanatçı örtüşmesi
     + 0.40 × tür imzası örtüşmesi
     + 0.25 × yıl aralığında mı
```

Yıl aralığı: **min-max ± 3**. ⚠ Çeyrek (p25-p75) KULLANILMAZ — 5 elemanlı
kümede fazla dar, listenin kendi şarkısını bile eler (ölçüldü: `Olman Gerekli`
2022, aralık 2022-2023 çıkıyordu).

### 2.3 Kabul ölçütü — İKİLİ, tek sayı yeterli değil

Eşik `uyum ≥ 40` alınır ve **iki oran birlikte** ölçülür:

| Ölçüt | Ne sorar | Hedef |
|---|---|---|
| **Duyarlılık** | kendi listesinin kaçı eşiği geçti? | ≥ %70 |
| **Ayrım** | yabancı listenin kaçı eşiği geçti? | ≤ %10 |

⚠ **Ortalama skor kullanılmaz.** §4.2'de ölçüldü: ortalamalar v3'ü kötü
gösterdi, eşik ölçümü tersini söyledi. Ortalama, eşiği geçmeyen kalabalığın
etkisiyle kayar.

---

## 3. Ölçüm — 2026-08-04 ⚠ *karar anında yeniden ölç*

Deneme listeleri: **Amalfi** (14 şarkı, dar kimlik) ve **4:am** (29 şarkı, gece).

### 3.1 Seçilen DNA'lar

| Amalfi | 4:am |
|---|---|
| Dance Up — TumaniYO (**Core**) | Olman Gerekli — Chef Bi (**Core**) |
| Sun — Derik Fein (**Core**) | Vazgeçtim Senden — Mavi Gri (**Core**) |
| Smooth Operator — Sade (**Core**) | Sen ve Yıldız — Mavi (**Core**) |
| Caliente — INNA (Flex) | yaktı ay — Vento (Flex) |
| Sex Drugs Etc. — Beach Weather (Flex) | Rainy Day — TumaniYO (Flex) |

### 3.2 Sonuç — Amalfi referans, eşik 40

| Sürüm | Duyarlılık (kendi) | Ayrım (yabancı) | Karar |
|---|---|---|---|
| v1 — tüm türler eşit | %79 | **%55** | ⛔ yabancının yarısı geçiyor |
| v3 — yaygın tür (%60+) susturuldu | %57 | **%3** | ✅ **en iyi** |

**Kazanan v3**, ama duyarlılık hedefin altında (%57 < %70). Kendi listesinin
%43'ünü kaçırıyor — §5'teki davranış katmanı bunu kapatabilir.

### 3.3 Ortalama skorlar — ⚠ *karar için kullanılmaz, §4.2*

| Sürüm | Kendi | Yabancı | Oran |
|---|---|---|---|
| 4:am referans, v1 | 63 | 30 | %48 |
| Amalfi referans, v1 | 67 | 49 | %73 |
| Amalfi + IDF ağırlığı | 49 | 34 | %69 |
| Amalfi + **3 referans** | 41 | **42** | **%102** ⛔ çöktü (§4.1) |
| Amalfi + yaygın susturma | 46 | 26 | %57 |

---

## 4. Bulunan kusurlar (kalıcı dersler)

### K1 — `duration_ms` eksik olan şarkı haksız ceza alıyordu
Amalfi'nin 4 şarkısı "%0 tamamlama" görünüyordu; oysa Caliente ortalama
**2,5 dk**, I Will Survive **4,9 dk** dinlenmiş. Süre bilgisi yok, dinlenmemiş
değil. → Mutlak dinlenen süreye düşen vekil eklendi.

### K2 — Tek dinleme kanıt sayılıyordu
`I Will Survive` **1 dinlemeyle 50 puan** alıp DNA'ya giriyordu. → <5 dinlemede
bağlılık yarıya iner; 35'e düştü, elendi.

### K3 — DNA tek sanatçıya çöküyordu
İlk 7 adayın 3'ü Sade, 2'si INNA. → Sanatçı başına tek referans.

### K4 — `tracks` tablosunda kopya kayıtlar var
**2.810 kopya grubu / 6.088 satır.** Ama 2.769'unun `spotify_id`'si FARKLI =
remaster/single sürümleri, veri hatası değil. Gerçek tekrar 41 grup.
→ **DNA başlığa göre değil `track_id`'ye göre kurulur.**

### K5 — "pop" hiçbir şey ayırt etmiyor
39 listenin **37'sinde** var (%95). `alternatif` %92, `rock` %85.
Bir listenin imzası "pop" ise o imza boştur.

### 4.1 ⛔ Referans sayısını azaltmak ayrımı ÇÖKERTTİ

Amalfi 5 → 3 referans denendi (mantık: 14 şarkıda 5 referans %36, fazla).
Sonuç **41 vs 42** — yabancı liste kendinden yüksek aldı.

**Kök neden:** ilk 3 referansın türleri `hip-hop · pop · pop+r&b`. Amalfi'yi
ayırt eden **nadir** tür `electropop` 4. sıradaydı — kesince imzadan atıldı.

**Ders:** sorun referans sayısı değil, **referansların çeşitliliğiydi.**
Küçültmek nadir sinyali öldürür.

### 4.2 ⚠ Ortalama skor yanıltıcı — eşik-bazlı ölçüm şart

"Yaygın türü sustur" sürümünün imzası **"electropop %100"** çıkınca kırılgan
sandım: Amalfi'nin 14 şarkısından yalnız 2'si electropop taşıyor. "Kendi
listesinin %86'sını da reddediyor" diye yazdım.

**Yanlıştı.** Eşik-bazlı (uyum ≥ 40) ölçünce gerçek çıktı:

| Sürüm | Kendi tanındı | Yabancı kabul |
|---|---|---|
| v1 (tüm türler eşit) | %79 | **%55** ⛔ kullanılamaz |
| v3 (yaygın tür susturuldu) | %57 | **%3** ✅ |

v3 kendi listesinin **%57'sini** tanıyor ve yabancıdan yalnız **%3** geçiriyor.
İmzada tek tür olması onu kırılgan yapmamış — çünkü sanatçı ve yıl bileşenleri
boşluğu dolduruyor.

**İki ders:**
1. **Ortalama skor karar için yetmez.** Ortalamalar v3'ü kötü gösterdi
   (46 vs 26 = %57 oran), eşik ölçümü tersini söyledi (%3 yabancı kabul).
   Karar hangi şarkıların **eşiği geçtiğine** bakar, ortalamaya değil.
2. **Kabul ölçütü İKİLİdir:** ayrım gücü + duyarlılık. Biri tek başına
   yanıltır — sıkı eşik ayrımı şişirir, gevşek eşik duyarlılığı.

---

## 4.3 ✅ ÇAPRAZ ÖLÇÜM — 14 liste, 9.618 ölçüm (2026-08-04)

İki listelik deneme **yanıltıcıydı**. 14 canlı listenin tamamında ölçünce:

| Sürüm | Duyarlılık | Yabancı kabul |
|---|---|---|
| v3 — sanatçı imzası **DNA'dan** (5 referans) | **%32** | %8 |
| v4 — sanatçı imzası **LİSTENİN TAMAMINDAN** | **%82** | %14 |

**Kök neden (ölçüldü):** kaçan 466 şarkının **%97'sinde sanatçı eşleşmesi
sıfır**, %93'ünde tür puanı sıfır. Ama türü hiç olmayan %2, yılı olmayan %8 —
**veri var, imza görmüyordu.**

5 referans yalnız 5 sanatçı tanıyor. `Atmosphere` 23 şarkıda 21 farklı sanatçı
taşıyor; imza %76'sını görmüyordu.

### v4 kuralı (kazanan)

| Bileşen | Kaynak | Neden |
|---|---|---|
| Sanatçı %35 | **Listenin tamamı** | "Bu sanatçı bu listede zaten var mı?" — kimlik sorusu değil, aidiyet sorusu |
| Tür %40 | **DNA'nın 5 referansı** (yaygın türler susturulmuş) | Kimlik burada; liste tamamı alınırsa bulanır |
| Yıl %25 | **DNA** min-max ± 3 | — |

⚠ **Sanatçı ve tür farklı kaynaklardan gelir — bu kasıtlı.** İkisi de DNA'dan
alınınca duyarlılık %32; ikisi de listeden alınınca kimlik bulanır.

### Denenip BIRAKILAN: dereceli sanatçı ağırlığı (v5)

"1 şarkısı olan sanatçı ile 8 şarkısı olan aynı puanı almasın" fikri denendi
(DNA'daki 1.0, diğerleri 0.3-0.8 yoğunluğa göre). Sonuç eşik 30'da %84/%15 —
**v4'ten kazanç yok**, karmaşıklık var. Bırakıldı.

### ⚠ "Yabancı kabul" metriği yanıltıcı

`Araba` imzasının kabul ettiği yabancı listeler ölçüldü:

| Yabancı liste | Kabul | Ortak şarkı |
|---|---|---|
| Grace's Secret | %59 | **15** |
| Benimle Kayboldun | %57 | **12** |
| Türkçe Pop | %6 | 6 |
| Atmosphere | %9 | 0 |

En çok kabul edilenler **zaten kardeş listeler** (15 ve 12 ortak şarkı). Uzak
listeler doğru reddediliyor. Yani %14'lük "hata"nın büyük kısmı hata değil.

**Ders: çapraz ölçümde "yabancı" varsayımı, listeler örtüşüyorsa çöker.**
Gerçek hata oranı için ortak şarkısı olmayan liste çiftlerine bakılmalı.

### Liste bazında v4 (eşik 40)

11/14 liste %70 hedefini geçiyor. Geçemeyenler: Nowadays %56.
En iyiler: Türkçe Pop %94 · TrapSoul %91 · workout %89 · Tragedy %89.

---

## 5. Sıradaki adım (v4 öncesi yazıldı — kısmen çözüldü)

v3 ayrımı çözdü (%3 yabancı) ama **kendi listesinin %43'ünü kaçırıyor.**
Denenecek, sırayla:

1. **Davranış katmanı** (karar referansı §1.5 Katman 2) — **en umutlu.**
   Saat imzası ve aynı oturumda birlikte dinlenenler. Amalfi=gündüz/yaz,
   4:am=gece; tür örtüşse bile saat ayırır. Tür verisi eksik şarkıları da
   kurtarır (Amalfi'nin 1 şarkısının türü hiç yok).
2. **Süre profili** — imzada henüz yok. K12 proxy listesinde var.
3. **Eşiği sınıfa göre değiştirmek** — `rosetta_gate` zaten yapıyor
   (genre 55 · mood 45 · collection 35). Uyum skoru da sınıfa duyarlı olmalı mı?

---

## 5b. HAFTALIK DISCOVER — algoritma kuruldu (2026-08-04)

Efendim'in karışımı: **%40 fresh · %30 adjacent · %20 revisit · %10 release**
→ 30 şarkılık listede 12 / 9 / 6 / 3.

### ⚠ `fresh` kütüphaneden ÜRETİLEMEZ — ölçüldü

"Hiç dinlenmemiş" 20.355 şarkı görünüyor, ama ölçüldü: **20.190'ı hiçbir
yerde yok** — ne playlist'te, ne beğenilerde, ne dinlemede. Bunlar tür
zenginleştirme için çekilmiş katalog kayıtları, sizin müziğiniz değil.

Bunları `fresh` sanmak rastgele şarkı önermek olurdu. **Gerçek `fresh` dış API
gerektirir** (§4.2 kuralları: 250ms geçit, cooldown, `is_blocked`).
Bu turda `fresh` payı `adjacent`'a eklendi — 21 şarkı.

### Havuzlar (ölçüldü, sevdiğiniz 100 sanatçı üzerinden)

| Kova | Havuz | Tanım |
|---|---|---|
| adjacent | **1.314** | sevdiğin sanatçının dinlemediğin şarkısı (<2025) |
| revisit | **4.412** | 1-2 kez dinleyip bıraktığın, 6+ ay geçmiş |
| release | **206** | sevdiğin sanatçının 2025+ çıkışı, dinlenmemiş |
| fresh | **0** | ⛔ dış API şart |

### Kural (v3 — kazanan)

```
1. Havuz: sevdiğin 100 sanatçının şarkıları, kovaya ayrılmış
2. Sanatçı başına TEK şarkı (hangi şarkı? hafta tohumu seçer)
3. Kova başına sevgiye göre ilk 40 aday
4. O 40 içinde HAFTA TOHUMU ile karıştır → kotayı doldur
```

**Hafta tohumu:** `md5(track_id || haftanın_pazartesisi)`. Aynı hafta hep aynı
sonuç (determinist), hafta değişince liste değişir.

### Denenip düzeltilen iki kusur

| v1 kusuru | Ölçüm | v3 çözümü |
|---|---|---|
| Kovalar aynı sanatçıyı tekrarlıyordu | 30 şarkının 6'sı tekrar (Elyas & Taha, Ati242, Motive…) | Sanatçı başına tek şarkı, **tüm kovalarda** |
| Hep aynı 10 sanatçı geliyordu | sıralama saf "en çok dinlenen" | Sevgi ilk 40'ı seçer, hafta tohumu içinden karıştırır |
| (v2'de) tohum sevgiyi tamamen ezdi | liste rastgeleleşti (Bengü, Kenan Doğulu) | İki aşama: önce sevgi süzer, sonra tohum karıştırır |

### Doğrulama

| Ölçüt | Sonuç |
|---|---|
| Liste boyu | 30 şarkı ✅ |
| Farklı sanatçı | **30/30** ✅ tekrar yok |
| **Tazelik** | bu hafta ↔ gelecek hafta **1 ortak şarkı** ✅ |
| İki hafta sonra | **1 ortak** ✅ |

---

## 6. Durum ve kalan işler

### ✅ Çözülenler

| İş | Sonuç |
|---|---|
| DNA seçimi (K5-K10) | 5 referans, Core 3 + Flex 2 · çalışıyor |
| Uyum skoru | **v4: duyarlılık %82 · yabancı %14** (11/14 liste hedefi geçti) |
| Çapraz ölçüm | 14 liste × 9.618 ölçüm yapıldı |
| Haftalık Discover | 30 şarkı · 30 farklı sanatçı · haftaya **1 ortak** |

### ⛔ Kalan — koda dökülmeden önce

1. **`fresh` kovası dış API gerektiriyor.** Kütüphanede "hiç duymadığın"
   yok (§5b). Kurulacaksa project rules §4.2 zorunlu: 250ms geçit · 429'da
   cooldown'ı DB'ye yaz · tur başında `is_blocked`. Spotify 6,4 saat ceza dersi.
2. **Kararların algoritmaya geri beslenmesi.** `never_suggest` ve `keep`
   tabloları var (0205) ama uyum skoru henüz onları okumuyor. Karar referansı
   §1.5 Katman 5 ("geri bildirim döngüsü olmazsa olmaz").
3. **Davranış katmanı** (Katman 2): saat imzası + aynı oturumda birlikte
   dinlenenler. v4 hedefi tutturduğu için ACİL değil, ama Nowadays (%56) gibi
   zayıf listeleri o kurtarır.
4. **Kod yazımı.** Şu an hepsi SQL denemesi; `rosetta_gate`/`rosetta_suggest`
   v4 kuralına göre güncellenecek, haftalık Discover cron'a bağlanacak.

### Açık soru

- Haftalık Discover **kaç şarkı** olsun? Denemede 30. Spotify'ın Discover
  Weekly'si 30, sizinki daha kişisel olduğu için 20 de yeterli olabilir.

---

## 6. Yapılmayacaklar (bağlayıcı)

- ⛔ Runtime'da LLM API çağrısı (K1-K4 karar referansı)
- ⛔ `AudioFeatures` tipi/kolonu eklemek — veri YOK
- ⛔ Ayrım oranını tek başına başarı saymak (§4.2)
- ⛔ Ölçülmemiş bir iyileşmeyi "düzeldi" diye kaydetmek
