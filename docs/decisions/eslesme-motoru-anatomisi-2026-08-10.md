# Eşleşme Motoru — Anatomi ve Ölçülmüş Bulgular

> **Tarih:** 2026-08-10 · **Yöntem:** canlı DB, 34 profil, **561 çift**
> tek tek hesaplandı. Hiçbir sayı belgeden alınmadı; hepsi ölçüldü.
>
> **Amaç (Efendim):** *"Sistemi tamamen anlamak ve elden geçirmek."*

---

## 1. Sistem nasıl çalışıyor

`pair_match_score(a, b)` → 5 sinyali harmanlar, güvenle çarpar:

```
s_song   = (s_now + s_ever) / 2        şarkı örtüşmesi (güncel + tüm zaman)
s_artist = sanatçı kosinüsü             ⚠ ORTAK ŞARKILAR HARİÇ
s_genre  = tür vektörü kosinüsü
s_infer  = ZIP "inferences" tür kesişimi (Jaccard)
s_behav  = dinleme DAVRANIŞI benzerliği (zevk değil!)

s_core = 0.36·s_song + 0.27·s_artist + 0.27·s_genre + 0.10·s_infer
         (s_infer NULL ise → 0.40 / 0.30 / 0.30)

raw_score = (0.85·s_core + 0.15·s_behav) × confidence
confidence = n_evidence / (n_evidence + 96)     n_evidence = min(kütüphane_a, kütüphane_b)
```

Ekrana çıkarken: `_affinity_pct()` sigmoid ile yüzdeye çevirir.
Parametreler `algo_params` tablosunda (**fonksiyon gövdesindeki sayılar
yalnız varsayılan — canlı değer tablodan gelir**, 0251 ile taşındı):

| key | değer |
|---|---:|
| `affinity_x0` | 0,01333 |
| `affinity_k` | 55,61 |
| `affinity_min` / `max` | 1 / 99 |

---

## 2. İyi çalışan taraflar (ölçüldü)

### ✅ Sıralama doğru — eski "motor gerçek kullanıcıyı atlıyor" iddiası ÇÜRÜDÜ

ugur'a karşı 33 adayın tamamı:

| Aday | Ham skor | Ortak sanatçı | Tür |
|---|---:|---:|---|
| Ferzan | **0,327** | 321 | gerçek |
| yanki | **0,303** | 131 | gerçek |
| emre_kaya | 0,031 | 5 | test |
| onur_celik | 0,028 | 4 | test |

Gerçek kullanıcılar test profillerinin **10 katı** skorla tepede.
Hafızadaki eski kayıt (*"slotların hepsi test profili"*) düzeltildi.

### ✅ Sinyaller birbirinden bağımsız

561 çift üzerinde korelasyon:

| Çift | Korelasyon | Yorum |
|---|---:|---|
| `s_now` ↔ `s_ever` | **0,009** | tamamen bağımsız — "şu an" ve "her zaman" farklı şeyler ölçüyor |
| `s_song` ↔ `s_behav` | **0,309** | zayıf ilişki — davranış gerçekten ayrı bir eksen |

Bu iyi haber: motor aynı şeyi 5 kez ölçmüyor.

### ✅ Güven çarpanı çalışıyor

`cem_akgul` (9 şarkılık kütüphane) → çarpan **0,086**, yani skoru **%91
bastırıyor**. `Ferzan ↔ ugur` (2913) → **0,968**, neredeyse hiç ceza yok.
Tasarlandığı gibi.

---

## 3. 🔴 BULGU 1 — Ortak şarkısı SIFIR olan çiftler %73'e kadar çıkıyor

En sert örnek:

| Çift | Ortak sanatçı | Ortak şarkı | s_now | s_ever | s_behav | **Ekranda** |
|---|---:|---:|---:|---:|---:|---:|
| `eren_kilic ↔ cem_akgul` | 1 | **0** | 0,000 | 0,000 | **0,972** | **%73** |

Müzik örtüşmesi **tam sıfır**. Yüzde tamamen `s_behav`'dan geliyor —
yani "ikiniz de benzer şekilde dinliyorsunuz" (shuffle oranı, tamamlama
sadakati), **"ikinizin zevki benziyor" DEĞİL**.

Bütün dağılım:

| Ortak şarkı | Çift | En düşük % | Ortalama % | En yüksek % |
|---|---:|---:|---:|---:|
| **hiç yok** | 397 | 32 | **46** | **73** |
| 1–5 | 129 | 36 | 57 | 85 |
| 6–50 | 32 | 70 | 91 | 97 |
| 50+ | 3 | 99 | 99 | 99 |

**397 çiftin — havuzun %71'inin — hiç ortak şarkısı yok ama ortalama
%46 uyum görüyor.** Kuzey Yıldızı *"dinleyen insanı anlatır"* diyor;
burada anlatılan şey bir yakınlık değil, istatistiksel gürültü.

**Neden oluyor:** `s_behav` ortalaması **0,805**, standart sapması yalnız
0,167. Yani davranış ekseni neredeyse herkesi "benzer" buluyor —
ayrıştırma gücü zayıf, ama %15 ağırlıkla skora giriyor ve müzik sinyali
sıfırken **tek konuşan o kalıyor**.

### Karar seçenekleri (Efendim'in kararı)

- **(A) Zemin şartı:** ortak şarkı/sanatçı belirli eşiğin altındaysa
  uyum yüzdesi **hiç gösterilmesin** ("henüz yeterli ortak nokta yok").
  En dürüst yol; kartın metni değişir.
- **(B) `s_behav` ağırlığını düşür** (%15 → %5) ya da yalnız müzik
  sinyali > 0 iken devreye sok. Çarpansal kapı: `s_behav` tek başına
  skor üretemesin.
- **(C) Sigmoid tabanını indir** (`affinity_min` 1 → daha geniş alt uç).
  ⚠ 0251 alt ucun 36'da kalmasını **kasıtlı** seçmişti: *"ham skorlar dar
  bir bantta topluyor, sıfıra kadar germek gerçekte olmayan bir ayrımı
  varmış gibi gösterirdi."* Bu gerekçe hâlâ geçerli — (C) tek başına
  yanlış yönde bir çare olabilir.

Önerim: **(A) + (B)**. Sebep: sorun ölçekleme değil, **sinyalin
yokluğunda konuşmak**. Yüzdeyi germek yalanı daha ince yapar, kaldırmaz.

---

## 4. 🔴 BULGU 2 — Gerçek kullanıcıların üçü de %99, ayrım kayboluyor

| Çift | Ham | Ortak sanatçı | Ortak şarkı | **Ekranda** |
|---|---:|---:|---:|---:|
| ugur ↔ Ferzan | 0,327 | 321 | **590** | **%99** |
| ugur ↔ yanki | 0,303 | 131 | **109** | **%99** |
| yanki ↔ Ferzan | 0,278 | 211 | 225 | **%99** |

590 ortak şarkı ile 109 ortak şarkı **aynı yüzdeyi** alıyor — beş kat
fark ekranda kayboluyor. Sigmoid üst uçta doyuyor.

Bugün 3 gerçek kullanıcı var, sorun küçük görünüyor. Ama ürün büyüdükçe
"en yakın kişim kim" sorusunun cevabı **düzleşir** — Journey'nin
*"pattern recognition"* vaadiyle çelişir.

⚠ Not: `affinity_max = 99` tavanı zaten var; sorun tavan değil,
**tavana çok erken varılması**.

---

## 5. 🟡 BULGU 3 — 4. sinyal (`s_infer`) fiilen ÖLÜ

`inference_genre_overlap` iki kullanıcının da ZIP `inferences` verisini
gerektiriyor. Ölçüldü:

```
user_export_signals / signal_source='inferences' → 1 KULLANICI (yalnız Efendim)
```

İki kişide birden bulunmadığı için **her çiftte NULL** dönüyor. Sonuç:
motor daima yedek ağırlıklara düşüyor (`0.40/0.30/0.30`), `%10`'luk
sinyal hiç devreye girmiyor.

Kod **doğru yazılmış** (NULL kontrolü var, zarifçe düşüyor) — bu bir
hata değil, **veri yokluğu**. Ama "5 sinyalli motor" derken gerçekte
**4 sinyal** çalışıyor; bunu bilerek konuşmalıyız.

→ FAZ EXPORT-ENTEGRASYON ile ilişkili: ZIP verisi yayıldıkça kendiliğinden
canlanır. Şu an için **iş yok, farkındalık var**.

---

## 6. 🟡 BULGU 4 — Test profilleri kalibrasyonu zehirliyor

| | Test profili | Gerçek kullanıcı |
|---|---:|---:|
| Kütüphane | **9–12 şarkı** | 2.913–3.179 |
| Dinleme olayı | ~205–238 | 77.312–125.425 |

561 çiftin **%94'ü** en az bir test profili içeriyor. Yani:

- Ham skor medyanı (**0,0118**) esasen test profillerinin medyanı
- 0251'in sigmoid kalibrasyonu (`x0 = ham medyan`) bu havuzdan çıktı
- Gerçek kullanıcı sayısı arttıkça **kalibrasyon kayacak**

Bu, hafızadaki [[test-fixtures-gercek-profil-gelistirme]] kaydının
somut kanıtı: *"sıralama doğru ≠ eşikler doğru."*

⚠ **Kalibrasyon parametreleri `algo_params`'ta olduğu için yeniden
ayarlama migration gerektirmiyor** — iyi tasarım. Ama yeniden ayarlamanın
**ne zaman** yapılacağına dair bir tetikleyici yok. Öneri: gerçek
kullanıcı sayısı 10'u geçince kalibrasyon **yalnız gerçek kullanıcılarla**
yeniden hesaplansın.

---

## 7. Özet — ne sağlam, ne kırık

| | Durum |
|---|---|
| Sinyal bağımsızlığı | ✅ ölçüldü, sağlam (korelasyon 0,009 / 0,309) |
| Sıralama doğruluğu | ✅ gerçek kullanıcılar 10 kat önde |
| Güven çarpanı | ✅ küçük kütüphaneyi %91 bastırıyor |
| Kalibrasyon mimarisi | ✅ `algo_params`, migration'sız ayarlanabilir |
| **Sinyalsiz yüzde** | 🔴 397 çift ortak şarkısız, ortalama %46 gösteriyor |
| **Üst uç ayrımı** | 🔴 590 ve 109 ortak şarkı aynı %99 |
| `s_infer` | 🟡 veri yok, fiilen ölü (kod doğru) |
| Kalibrasyon havuzu | 🟡 %94'ü test profili — gerçek kullanıcıda kayacak |

**Kod kalitesi yüksek.** Bulunan sorunlar yazım hatası değil, **ürün
kararı** gerektiren yerler: "veri yokken ne söylemeliyiz?"
