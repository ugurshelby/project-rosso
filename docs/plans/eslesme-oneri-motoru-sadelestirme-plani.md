# Eşleşme + Öneri Motoru — Sadeleştirme ve Paket Mimarisi

> **Efendim'in kararı (2026-08-10).** Amaç: karmaşıklığı azaltmak, iki
> yüzeyi tek gece paketinde üretmek, skoru tek ve anlaşılır hâle getirmek.
>
> **Her madde canlıda ölçüldü.** Ölçüm sonucu tarifi doğrulamayan yerler
> ⚠ ile işaretlendi ve alternatif önerildi — karar Efendim'in.

---

## 0. Efendim'in tarifi (kaynak metin, bağlayıcı)

1. Öneriler de **cron ile gece paketi** olarak üretilsin, eşleşme
   motoruna bağlansın; **yeni Railway servisi açılmasın**
2. "Daha önce istek gönderdiğim/bana gönderen" **filtresi kalksın**
3. Şarkı örtüşmesinde **"şu an" / "değişmeyenler" ayrımı kalksın** →
   düz **ortak şarkı + ortak sanatçı sayısı**, ağırlıksız
4. **Tür benzerliği kalsın**
5. **Spotify çıkarımları (`s_infer`) kaldırılsın**
6. Dinleme davranışı **üç parametreye** insin: shuffle oranı ·
   günün en çok dinlenen saati · keşif oranı
7. **Güven çarpanı kalksın** (ham sayı kendi güvenini üretir)
8. **Üç kulvar / çeşitlilik kotası kalksın** → tek skor
9. **Soğutma cezası kalksın** (kullanıcı reddetmedikçe havuzdan çıkmasın)
10. **Pas cezası kalksın**
11. Öneri sekmesi **cinsiyet/yaş/şehir filtrelerinden bağımsız** olsun
12. Öneri = **sosyal çevre** (3. dereceye kadar) + **dinleme alışkanlığı**
13. O gün eşleşmelerde olan profil öneride **çıkmasın**
14. Öneride reddedilen çıkmasın, ama **"emin misin?" onayı** sorulsun
15. Sistemin "öğrenmesi" **tanımlansın** — neye dayanarak?

---

## 1. ÖLÇÜM SONUÇLARI — tarif kodla karşılaştırıldı

### 1.1 ✅ Ham örtüşme sayısı DOĞRU seçim (kanıtlandı)

561 çift hesaplandı. Ham `ortak_şarkı + ortak_sanatçı`:

| Çift | Ortak şarkı | Ortak sanatçı | Ham |
|---|---:|---:|---:|
| ugur ↔ Ferzan | 590 | 321 | **911** |
| yanki ↔ Ferzan | 225 | 211 | **436** |
| ugur ↔ yanki | 109 | 131 | **240** |
| deniz_ozkan ↔ nisa_erol (test) | 13 | 11 | 24 |

Gerçek kullanıcılar test profillerinin **10–38 katı**. Sıralama ham
sayıyla **doğru** çıkıyor — mevcut karmaşık motora gerek yok.

### 1.2 ✅ "Sistem kendi güven çarpanını yaratır" — DOĞRULANDI

Efendim'in sezgisi ölçümle kanıtlandı. **Oransal** normalizasyon
denendi (`ham / küçük_kütüphane`) ve **tersine bozuyor**:

| Yöntem | Tepedeki çift |
|---|---|
| **Ham sayı** | ugur ↔ Ferzan (911) ✅ |
| Orana bölmek | emre_kaya ↔ alp_cetin — **4 şarkılık** iki test profili ❌ |

4 şarkısı olan iki kişinin 7 ortak öğesi "oran 1,75" veriyor ve tepeye
çıkıyor. **Ham sayı ile normalize etme.** Güven çarpanı gerçekten
gereksiz.

### 1.3 ⚠ ÖLÇÜLEN RİSK — ham skor "kütüphane boyutu"nu ölçüyor

Korelasyon ölçüldü:

| | Korelasyon |
|---|---:|
| Ham örtüşme ↔ **çiftin küçük kütüphanesi** | **0,989** |
| Ham örtüşme ↔ çiftin büyük kütüphanesi | 0,174 |

Yani ham skor büyük ölçüde *"karşı tarafın kütüphanesi ne kadar büyük"*
sorusunu ölçüyor. Somut sonuç:

`selin_arslan` kütüphanesinin **%100'ü** (5/5) Efendim'le ortak →
ham skoru **5**, sıralamada 4. sırada. Ferzan 911 ile önde.

### ✅ KARAR (Efendim, 2026-08-10): **ham sayıda kalınacak**

> *"Küçük kütüphaneli kullanıcı benimle eşleşmez çok büyük kütüphanem
> varsa, ama küçük kütüphaneli iki kullanıcı hâlâ eşleşebilir bence."*

**Bu tam olarak ham sayının ürettiği davranış — ölçümle doğrulandı.**
Efendim'in tarif ettiği sonuç ek kural gerektirmiyor:

| Çift türü | Çift | Ortağı olan | Ort. ham | En yüksek |
|---|---:|---:|---:|---:|
| Biri büyük kütüphaneli | 96 | 92 | 21,7 | 911 |
| **İkisi de küçük** | 465 | **118** | 6,7 | 24 |

Küçük kütüphaneli 118 çift **kendi aralarında** ortak noktaya sahip ve
kendi ölçeklerinde yarışıyorlar. Somut örnek — `emre_kaya` (11 şarkı)
için ham sıralama:

| Aday | Kütüphanesi | Ham |
|---|---:|---:|
| can_erdem | 8 | **13** |
| kaan_polat | 7 | **10** |
| arda_soylu | 8 | 9 |
| **ugur** | **2913** | 7 |

Kendi ölçeğindekiler **tepede**, dev kütüphaneli kullanıcı 5. sırada.
Yani "küçük küçükle eşleşir, büyük büyükle" **kendiliğinden** oluyor.

⚠ Bilinçli olarak kabul edilen sonuç: küçük kütüphaneli bir kullanıcı,
**büyük kütüphaneli birinin** listesinde üst sıraya çıkamaz. Efendim'in
kararı bu yönde — ek taban/kademe **eklenmeyecek**.

### 📌 İlgili karar — test profillerinin zenginleştirilmesi

Efendim (2026-08-10): *"Test profillerimiz zaten yetersiz veriye sahip…
organik kullanıcılardan gelen kataloğa ek olarak bizim katalogda olmayan
şarkılar da bulmamız eklememiz lazım."*

🚫 **Bu planın kapsamında DEĞİL** — ayrı iş olarak açık kalıyor
([[test-fixtures-gercek-profil-gelistirme]] hafıza kaydı). Ama bu planla
doğrudan ilişkili: FAZ 3 kalibrasyonu bugün 561 çiftin **%94'ü test
profili** olan bir havuzdan çıkacak. Test profilleri gerçekçileştiğinde
**kalibrasyon yeniden ölçülmeli** (FAZ 3.2'de not edildi).

### 1.4 ⚠ Ölçek çok geniş — logaritmik dönüşüm gerekli

Ham skor **1 → 911** aralığında, medyan **0**. Doğrudan yüzdeye
çevrilemez (ilk 3 çift %99, kalan hepsi %1 olur — bugünkü hatanın aynısı).

Ölçüldü: `ln(1+ham)` → **0,69 – 6,82** aralığı, medyan 1,61. Bu
dağılım yüzdeye sağlıklı çevrilebilir.

**Öneri:** skor `ln(1+ortak_şarkı + ortak_sanatçı)` üstünden
normalize edilsin. Sıralama ham sayıyla birebir aynı kalır
(logaritma monoton), yalnız **gösterim** düzelir.

### 1.5 ✅ Üç davranış verisi ZATEN VAR — yeni tablo GEREKMİYOR

`user_taste_profile` tablosunda 33/33 kullanıcı için dolu:

| Efendim'in istediği | Mevcut kolon | Dolu | Sapma (ayrıştırma gücü) |
|---|---|---:|---:|
| shuffle oranı | `shuffle_reliance` | 33/33 | **0,219** ✅ güçlü |
| günün en çok dinlenen saati | `peak_hour` | 33/33 | 18 farklı değer ✅ |
| keşif oranı | `exploration_rate` | 33/33 | 0,032 ⚠ zayıf |

🔴 **Efendim'in keşif formülü ZATEN UYGULANMIŞ.** Tarif edilen
`benzersiz_şarkı / toplam_dinleme` ile mevcut `exploration_rate`
karşılaştırıldı: **korelasyon 1,000** — aynı şey. Yeni hesaplama, yeni
kolon, yeni tablo **gerekmiyor**.

⚠ Ama `exploration_rate` bandı çok dar (0,060–0,165, sapma 0,032).
Üç parametre eşit ağırlık alırsa keşif fiilen **hiçbir şey ayrıştırmaz**.
→ Plan bunu **normalize ederek** kullanıyor (FAZ 3.2).

### 1.6 🔴 Sosyal çevre BUGÜN BOŞ — öneri sekmesinin tek ayağı yok

Efendim'in grafiği ölçüldü:

```
Takip ettikleri        : 5 kişi
2. derece (onların)    : 0
3. derece              : 0
```

Takip edilen 5 kişi **kimseyi takip etmiyor**. Sistemde toplam 13 takip
ilişkisi var. Yani öneri sekmesi bugün **tamamen dinleme alışkanlığına**
düşecek.

Bu bir kod sorunu değil, **grafik henüz kurulmadı**. Plan buna göre
"sosyal çevre boşsa zarifçe düş" davranışını **açıkça** tanımlıyor.

### 1.7 🔴 Slot süre dolumu HİÇ ÇALIŞMAMIŞ (plansız bulgu)

```
state='active'  : 2.466
state='expired' :     0
```

2.477 slotun 2.466'sı hâlâ "aktif". Eskitme mekanizması ya yok ya
çalışmıyor. Efendim'in *"soğutma kalksın, reddedilmedikçe havuzdan
çıkmasın"* kararıyla birlikte bu **daha da önemli** hale geliyor:
kartlar sonsuza dek birikirse "günlük 5 kişi" vaadi anlamını yitirir.

→ FAZ 5'te ele alınıyor.

### 1.8 ✅ Cron mimarisi birleştirmeye UYGUN — yeni servis gerekmiyor

`worker/app/cron/match_batch.py` tek giriş noktası, `match_batch_runner`
kullanıcı kullanıcı dönüyor. Öneri üretimi **aynı döngüye** eklenebilir.
Railway'de yeni servis **açılmayacak** (Efendim'in şartı ✅).

Mevcut zamanlama: `30 4 * * *` — `taste_refresh`'ten (04:00) 30 dk sonra,
çünkü davranış verisi taze olmalı. Yeni motor da `user_taste_profile`
okuduğu için **bu sıra korunmalı**.

### 1.9 Etkilenen okuma yüzeyleri (ölçüldü)

`match_type` · `now_overlap` · `evergreen_overlap` · `rare_score` ·
`shared_rare` şu dosyalarda okunuyor:

```
src/lib/social/discover.ts          ← ana okuma
src/lib/social/discover.test.ts
src/lib/social/messages.ts
src/app/(dashboard)/social/message-tabs.tsx
apps/mobile/src/lib/social.ts
apps/mobile/src/lib/queries.ts
packages/shared-types/src/database.ts
```

⚠ `match_daily_slots` şemasında `now_raw`, `rare_pool_max` vb. **NOT NULL**.
Tek skora geçerken bunlar ölü kolona döner — FAZ 6'da temizlenir,
**önce değil** (geri dönüş yolu kapanmasın).

---

## 2. HEDEF MİMARİ

### 2.1 Tek skor — eşleşme

```
ortak      = ortak_şarkı_sayısı + ortak_sanatçı_sayısı     (ağırlıksız, düz)
müzik      = normalize( ln(1 + ortak) )                     [0..1]
tür        = mevcut genre_cosine                            [0..1]
davranış   = shuffle_yakınlık · saat_yakınlık · keşif_yakınlık ortalaması

skor = 0.60·müzik + 0.25·tür + 0.15·davranış     ✅ Efendim onayladı
```

⚠ Üç ağırlık `algo_params`'ta tutulur (`match_w_music` · `match_w_genre` ·
`match_w_behavior`), koda gömülmez.

⚠ **KIRMIZI ÇİZGİ:** `ortak = 0` ise skor **0**, aday listeye **girmez**.
Davranış tek başına asla eşleşme üretmez. (Bugünkü en büyük kırık buydu:
0 ortak şarkılı 397 çift %46 uyum görüyordu.)

### 2.2 Davranış yakınlığı — üç parametre

| Parametre | Kaynak | Yakınlık hesabı |
|---|---|---|
| Shuffle | `shuffle_reliance` | `1 - |a-b|` |
| Keşif | `exploration_rate` | `1 - |a-b| / bant_genişliği` ⚠ normalize |
| Saat | `peak_hour` | dairesel mesafe: `1 - min(|a-b|, 24-|a-b|)/12` |

⚠ Saat **dairesel** olmalı: 23:00 ile 01:00 arası 2 saattir, 22 değil.
Düz çıkarma yapılırsa gece kuşları birbirinden en uzak görünür.

⚠ Keşif normalize edilmeli (bant 0,060–0,165). Ham fark kullanılırsa
en uzak iki kullanıcı bile 0,90 yakınlık alır — sinyal ölür.

### 2.3 Öneri skoru — ayrı formül

```
öneri_skoru = sosyal_yakınlık  (varsa)  +  davranış_yakınlık
```

- **Sosyal yakınlık:** 2. derece = **1,0** · 3. derece = **0,6**
  ✅ Efendim onayladı. `algo_params`'ta (`sugg_w_degree2` · `sugg_w_degree3`).
- **Davranış:** §2.2'deki üçlü
- Sosyal çevre boşsa **yalnız davranış** (bugünkü durum)
- Sosyal çevre büyükse davranış **sıralayıcı** olur, eleyici değil

🚫 Öneride **cinsiyet · yaş · şehir · ilgi filtresi YOK** (Efendim: *"burada
eşleşme yapmıyoruz, öneri yapıyoruz"*).
✅ Öneride **kalan** elemeler: engellenmiş · silinmiş · keşfedilemez ·
**o günün eşleşme slotunda olan** · öneride reddedilmiş.

---

## 3. UYGULAMA SIRASI

> Sıra **bağımlılığa göre** kuruldu. Her faz kendi doğrulamasını geçmeden
> sonrakine geçilmez (project rules §3). Migration **önce dosyaya**, sonra
> canlıya (§4).

### FAZ 1 — Ölçüm dondurma (kod yok, 1 adım)

Değişiklikten **önce** bugünkü davranışın fotoğrafı çekilir ki sonra
"iyileşti mi?" sorusu cevaplanabilsin.

- [ ] 1.1 Bugünkü 561 çiftin skor tablosu bir `.md`'ye yazılır
      (ham örtüşme · mevcut yüzde · yeni formülün vereceği yüzde)
- [ ] **Kabul:** öncesi/sonrası karşılaştırılabilir bir taban var

⚠ Bu faz atlanırsa "daha iyi oldu" iddiası ölçülemez, kanıtlanamaz.

### FAZ 2 — Yeni skor fonksiyonu (yalnız YAZILIR, bağlanmaz)

- [ ] 2.1 `pair_overlap_raw(a,b)` → `(ortak_şarkı, ortak_sanatçı)` döner.
      Düz `INTERSECT`, ağırlık yok.
- [ ] 2.2 `behavior_affinity(a,b)` → §2.2'deki üç parametre.
      ⚠ Saat **dairesel**, keşif **normalize**.
- [ ] 2.3 `pair_score_v2(a,b)` → §2.1 formülü. `ortak=0` ise **0** döner.
- [ ] 2.4 Üçü de `SECURITY DEFINER` + `search_path` sabitli
      (mevcut desen korunur)
- [ ] **Kabul (HAM SKOR ÜSTÜNDEN — yüzde bu fazda YOK):**
      561 çift yeniden hesaplanır; gerçek kullanıcı 3 çifti **hâlâ
      tepede**, ham skorları **birbirinden ayrı** (911 · 436 · 240
      sıralaması korunuyor) ve `ortak=0` olan 351 çiftin skoru **tam 0**

🚫 Bu fazda eski fonksiyona **dokunulmaz**, okuma yüzeyleri değişmez,
yüzde hesabına **girilmez**. Geri dönüş yolu açık kalır.

### FAZ 3 — Yüzde kalibrasyonu

🔴 **DİKKAT — `_affinity_pct` PAYLAŞILAN fonksiyondur.** Bugün üç yüzeyi
birden besliyor: `get_match_slots` · `get_incoming_match_requests` ·
`get_suggestions`. Parametreleri (`algo_params`) doğrudan değiştirmek
**eski motoru da anında bozar** — FAZ 4 daha bitmeden canlıdaki yüzdeler
saçmalar.

- [ ] 3.1 **Yeni bir fonksiyon yazılır:** `_affinity_pct_v2`.
      Eski fonksiyona ve `algo_params`'taki mevcut anahtarlara
      **DOKUNULMAZ**; yeni anahtarlar (`affinity_v2_*`) eklenir.
      ⚠ Kalibrasyon **`algo_params`'ta** tutulur, fonksiyon gövdesinde
      değil (0251'in dersi: gövdedeki sayı yalnız varsayılandır).
- [ ] 3.2 Kalibrasyon **yalnız gerçek kullanıcı** çiftleriyle sınanır.
      ⚠ 561 çiftin %94'ü test profili içeriyor; test havuzuna kalibre
      etmek bugünkü hatanın tekrarı olur.
      ⚠ Bugün yalnız **3 gerçek çift** var — kalibrasyon bu kadar az
      veriyle *kesin* olamaz. Kabul edilen yaklaşım: ölçek `ln(1+ortak)`
      üstünden **kural tabanlı** kurulur, 3 çift yalnız **doğrulama**
      için kullanılır. Gerçek kullanıcı 10'u geçince yeniden ölçülür.
- [ ] **Kabul:** ugur↔Ferzan (911) ile ugur↔yanki (240) **farklı yüzde**
      gösteriyor; `ortak=0` olan çift **hiç yüzde göstermiyor**;
      eski `_affinity_pct` ile beslenen üç yüzey **bozulmadı**

### FAZ 4 — Eşleşme partisi sadeleştirme

- [ ] 4.1 `build_match_batch` yeniden yazılır:
      - [ ] üç kulvar → **tek skor** sıralaması
      - [ ] kulvar kotası **kaldırılır**
      - [ ] soğutma çarpanı **kaldırılır**
      - [ ] pas cezası **kaldırılır**
      - [ ] "istek gönderilmiş/alınmış" filtresi **kaldırılır**
- [ ] 4.2 **Kalan elemeler** (bilinçli olarak duruyor):
      engellenmiş · silinmiş · keşfedilemez · **kullanıcının kendi
      reddettiği** (`match_passes`) · müzik verisi olmayan ·
      cinsiyet/yaş/şehir/ilgi filtreleri (eşleşmede **kalır**)
- [ ] 4.3 `match_daily_slots`'a yazım: `raw_score` tek skor.
      ⚠ `match_type` · `now_raw` · `evergreen_raw` · `rare_raw` ·
      `pool_size` · `*_pool_max` kolonları **NOT NULL** — bu fazda
      silinmez, **doldurulur** (`match_type='score'`, sayısal olanlar 0).
      Şema temizliği **FAZ 9**'da; erken silinirse geri dönüş kapanır.
- [ ] **Kabul:** ugur için parti üretilir; 5 slot **tek skora göre
      sıralı**; daha önce istek gönderilen kişiler **yeniden görünüyor**;
      `ortak=0` olan hiç kimse listeye **girmiyor**

### FAZ 5 — Slot yaşam döngüsü

🔴 Ölçülen kırık: 2.466 slot `active`, 0 `expired`.

- [ ] 5.1 Parti üretiminde önceki günün `active` slotları `expired`'a
      çevrilir (bugün yalnız o günün partisi geçerli)
- [ ] 5.2 `requested` / `matched` durumundakiler **korunur** — onlar
      kullanıcının verdiği tepki, silinemez
- [ ] 5.3 **`expired` kayıtlar 30 gün saklanır, sonra silinir**
      ✅ Efendim'in kararı. Temizlik mevcut `account_purge` cron'una
      eklenir — **yeni Railway servisi AÇILMAZ**.
      ⚠ `requested` / `matched` kayıtlar bu temizliğe **girmez**:
      onlar kullanıcı tepkisi, 30 günde silinemez.
- [ ] **Kabul:** parti sonrası yalnız bugünün slotları `active`;
      30 günden eski `expired` kayıt kalmıyor; `requested`/`matched`
      kayıtlar **duruyor**

⚠ Bu faz FAZ 4'ten **sonra** gelmeli: önce hangi slotların üretildiği
netleşsin, sonra eskitme kuralı konsun.

### FAZ 6 — Öneri paketi (Efendim'in ana isteği)

- [ ] 6.1 Yeni tablo `suggestion_daily_pkg`
      (`user_id` · `batch_date` · `candidate_id` · `score` · `source`
      = `social_2` | `social_3` | `behavior` · `state`)
- [ ] 6.2 `build_suggestion_batch(p_user_id, p_date)` RPC:
      - [ ] sosyal çevre **3. dereceye** kadar (bugün 2. derece)
      - [ ] 🚫 cinsiyet/yaş/şehir/ilgi filtresi **YOK**
      - [ ] ✅ **o günün eşleşme slotundakiler hariç**
      - [ ] ✅ öneride reddedilenler hariç
      - [ ] sosyal çevre boşsa **yalnız davranış** ile doldur
- [ ] 6.3 `match_batch_runner`'a **aynı döngüde** eklenir.
      🔴 **SIRA KRİTİK:** öneri üretimi, o kullanıcının eşleşme partisi
      yazıldıktan **SONRA** koşmalı — çünkü 6.2 "o günün eşleşme
      slotundakiler hariç" diyor. Ters sırada koşarsa aynı profil **hem
      eşleşmede hem öneride** çıkar.
      🚫 **Yeni Railway servisi AÇILMAZ** (Efendim'in şartı)
- [ ] 6.4 `get_suggestions` artık paketten okur (canlı hesaplamaz)
      ⚠ Paket **o gün henüz üretilmemişse** (yeni kullanıcı, cron
      kaçmış) ekran boş kalmamalı — canlı hesaba düşen bir yedek yol
      ya da dürüst bir "yarın hazır olacak" durumu tanımlanmalı.
- [ ] **Kabul:** gece parti sonrası öneri sekmesi **hazır** açılıyor;
      Railway servis sayısı **değişmedi**; aynı profil eşleşme ve
      öneride **aynı anda görünmüyor**

⚠ Sosyal çevre bugün **boş** (ölçüldü, §1.6). Kabul kriteri buna göre:
"sosyal çevre 0 iken öneri sekmesi **boş kalmıyor**, davranışla doluyor."

### FAZ 7 — Öneri reddi + onay

- [ ] 7.1 `suggestion_passes` tablosu (öneri reddi eşleşmeden **ayrı**;
      Efendim: *"geçmişte eşleşmeyi reddettiğim biri burada çıkabilir"*)
- [ ] 7.2 UI: reddetme **"Emin misiniz?"** onayı sorar
      ⚠ Kaza sonucu tek dokunuşla kalıcı kayıp olmasın
- [ ] 7.3 Mobil + web **ikisinde de**
- [ ] **Kabul:** rastgele dokunuşla profil kaybolmuyor; eşleşmede
      reddedilen biri öneride **çıkabiliyor**

### FAZ 8 — Okuma yüzeyleri

- [ ] 8.1 `discover.ts` · `social.ts` · `queries.ts` tek skora uyarlanır
- [ ] 8.2 `message-tabs.tsx` kulvar rozetleri kaldırılır
- [ ] 8.3 `packages/shared-types` yeniden üretilir (`db:types`)
- [ ] 8.4 Mobil eşdeğerleri
- [ ] **Kabul:** `type-check` · `lint` · `test` · `mobile:type-check` geçer

### FAZ 9 — Ölü kod ve şema temizliği (EN SON)

- [ ] 9.1 Artık çağrılmayan fonksiyonlar: `strip_overlap` ·
      `rare_overlap_raw` · `inference_genre_overlap` · `pair_match_score`
      ⚠ **Silmeden önce ara** — başka yerden çağrılıyor olabilir
      (20 ölü bileşen dersi: "hepsi ölü" varsayımı kısmen yanlış çıkmıştı)
- [ ] 9.2 `match_daily_slots` ölü kolonları
- [ ] 9.3 `docs/reference/` güncellenir
- [ ] **Kabul:** migration aralık taraması boşluksuz; disk = canlı

---

## 4. "Sistem nasıl öğreniyor?" — Efendim'in sorusu

Bugünkü cevap dürüst olmalı: **sistem şu an öğrenmiyor.**

Bugün *öğrenme* diye anlatılan iki şey vardı ve ikisi de bu planda
**kaldırılıyor**:
- **Soğutma** — dün gösterileni bugün cezalandırıyordu. Efendim haklı:
  bu öğrenme değil, **körü körüne rotasyon**.
- **Pas cezası** — reddettiğine *davranışça* benzeyeni cezalandırıyordu.
  Efendim haklı: biri dış görünüşü yüzünden reddedilince sistem müzik
  zevkini cezalandırıyordu — **yanlış çıkarım**.

Ölçüldü: **2.477 slot üretilmiş, 1 pas gelmiş.** Yani mekanizmaların
besleneceği veri de yoktu.

### Yeni sistemde öğrenme = biriken TEPKİ

Sistem üç sinyalden çıkarım yapabilir — ama **hiçbiri bu planda
uygulanmıyor**, çünkü veri yok:

| Sinyal | Ne öğretir | Ne zaman anlamlı |
|---|---|---|
| Reddetme | Bu profil tipini istemiyor | 20+ pas |
| İstek gönderme | Bu tip ilgisini çekiyor | 20+ istek |
| Kabul + sohbet | Eşleşme **tuttu** | 10+ karşılıklı |

🔴 **Kırmızı çizgi:** öğrenme eklenmeden önce **hangi sinyalin neyi
kanıtladığı** yazılmalı. "Reddetti → müzik zevki uymadı" çıkarımı
yanlıştır; reddin sebebi bilinmiyor.

**Karar:** bu plan öğrenme **eklemiyor**, yanlış öğrenmeyi **kaldırıyor**.
Öğrenme ayrı bir faz — gerçek kullanıcı tepkisi biriktikten sonra.

---

## 5. KARARLAR — hepsi verildi (2026-08-10)

**Açık karar kalmadı.** Efendim'in dört kararı:

| # | Konu | KARAR |
|---|---|---|
| 1 | Küçük kütüphane | **Ham sayıda kalınacak.** Taban/kademe YOK. Ölçüm gösterdi ki "küçük küçükle, büyük büyükle" zaten kendiliğinden oluyor (§1.3). |
| 2 | Skor ağırlıkları | **`0.60 müzik · 0.25 tür · 0.15 davranış`** |
| 3 | Sosyal derece | **2. derece `1.0` · 3. derece `0.6`** |
| 4 | `expired` saklama | **30 gün**, sonra silinir |

⚠ Bu dört sayı **koda gömülmeyecek**: `algo_params` tablosunda tutulacak
ki yeniden ayarlama migration gerektirmesin (mevcut iyi desen korunur).

**Kapsam dışı ama ilişkili** (Efendim'in notu, ayrı iş):
test profillerinin gerçekçileştirilmesi — organik kullanıcı kataloğuna
ek olarak sistemde olmayan şarkıların bulunup eklenmesi. Bu yapıldığında
FAZ 3 kalibrasyonu **yeniden ölçülmeli**.

---

## 6. Bu planın kendi denetimi

Plan yazıldıktan sonra tutarlılık için tekrar okundu. Düzeltilenler:

- **Sıra hatası:** slot yaşam döngüsü (FAZ 5) başta FAZ 3'teydi; parti
  üretimi değişmeden eskitme kuralı koymak yanlış olurdu → FAZ 4'ten
  sonraya alındı.
- **Şema temizliği** en sona çekildi: `now_raw` vb. NOT NULL kolonlar
  erken silinirse geri dönüş yolu kapanır.
- **FAZ 1 (ölçüm dondurma) eklendi:** başta yoktu. Onsuz "iyileşti mi?"
  sorusu cevaplanamazdı.
- **Kalibrasyon** ayrı faza çıkarıldı (FAZ 3): skor fonksiyonuyla aynı
  fazda olsaydı, "skor doğru ama gösterim yanlış" ayrımı yapılamazdı.
- **FAZ 2'nin izole olması** vurgulandı: yeni fonksiyonlar yazılır ama
  bağlanmaz — ölçüm yapılabilir, geri dönüş açık kalır.

### İkinci denetim turu — 4 tutarsızlık daha yakalandı

1. 🔴 **`_affinity_pct` PAYLAŞILAN.** FAZ 3 onu doğrudan yeniden kalibre
   ediyordu. Ama bu fonksiyon bugün **üç yüzeyi** birden besliyor
   (`get_match_slots` · `get_incoming_match_requests` · `get_suggestions`).
   FAZ 4 bitmeden parametreleri değiştirmek **canlıdaki eski motoru
   anında bozardı**. → `_affinity_pct_v2` + ayrı `algo_params` anahtarları.

2. **FAZ 2'nin kabul kriteri yüzdeden bahsediyordu** ("üçü de %99 değil")
   ama yüzde FAZ 3'te kalibre ediliyor — o fazda yüzde henüz **yok**.
   → Kabul kriteri **ham skor** üstünden yeniden yazıldı.

3. **FAZ 4.3 "şema FAZ 6'da temizlenir" diyordu**, oysa temizlik FAZ 9'da.
   → Düzeltildi; ayrıca NOT NULL kolonların bu fazda **doldurulacağı**
   (silinmeyeceği) açıkça yazıldı.

4. 🔴 **FAZ 6'da sıra bağımlılığı eksikti.** Öneri üretimi "o günün
   eşleşme slotundakiler hariç" diyor — yani eşleşme partisinden **sonra**
   koşmalı. Ters sırada aynı profil hem eşleşmede hem öneride çıkardı.
   → Runner içi sıra kırmızı çizgi olarak yazıldı.

Ayrıca **FAZ 3.2'ye dürüstlük notu** eklendi: bugün yalnız 3 gerçek çift
var; bu kadar az veriyle kalibrasyon *kesin* olamaz. Ölçek kural tabanlı
kurulur, 3 çift yalnız doğrulama içindir.

Ve **FAZ 6.4'e yedek yol** eklendi: paket o gün üretilmemişse (yeni
kullanıcı / cron kaçmış) ekranın boş kalmaması gerekir.
