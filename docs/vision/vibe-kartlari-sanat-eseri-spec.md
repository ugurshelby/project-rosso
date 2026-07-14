# Vibe Kartları — Sanat Eseri Referansı (Efendim çalışması için)

> **Amaç:** Efendim 10 vibe kartı için gerçek sanat eseri görseli temin edecek.
> Bu döküman her kartın **ne temsil ettiğini**, **hangi veri sinyaline göre seçildiğini**
> ve **teknik format gereksinimlerini** tek yerde toplar.
>
> **Kod otoritesi:** `src/lib/vibe-cards/data.ts` (isimler/id), `src/lib/vibe-cards/match.ts`
> (seçim kuralı), `src/components/vibe-cards/vibe-card-art.tsx` (şu an placeholder SVG —
> gerçek görsel gelince bu dosya değişecek).
>
> **Kalıcılık kararı (Efendim, 2026-07-14):** Recap'teki vibe kartı **o dönemin**
> kendi verisinden seçilir (taste profilinden değil) — Temmuz 2025 recap'i her
> zaman Temmuz 2025'in kartını gösterir, güncel profil değişse bile. Taste
> sayfasındaki kart ise güncel/kalıcı kimliktir, sürekli güncellenebilir. (Bu,
> `matchVibeCard`'ın recap tarafında dönem-bazlı sinyal kullanacak şekilde
> güncellenmesini gerektiriyor — henüz yapılmadı, ayrı bir teknik iş.)

---

## 1. Toplam sayı ve genel format

**10 sabit kart.** Yeni kart eklenmiyor, mevcut 10'un görseli değişiyor.

| Özellik | Değer |
|---|---|
| Format | Kare (1:1) |
| Önerilen çözünürlük | **1000×1000px** minimum, 1500×1500px tercih (retina/yüksek DPI ekranlar + gelecekteki 9:16 export kırpımı için pay) |
| Dosya formatı | **WebP** (kayıplı, kalite ≥85) — PNG de kabul edilir ama WebP dosya boyutu için tercih edilir |
| Renk profili | sRGB |
| İnsan figürü | **YOK** (Efendim kararı, 2026-07-11 — soyut/manzara/sahne, portre değil) |
| Üslup | Sinematik, film-grain dokusu, atmosferik — aşağıdaki her kartın "şu an placeholder SVG'de ne çizildiği" bölümü görsel yönü özetliyor |
| Dosya adlandırma | `{id}.webp` — id'ler aşağıdaki tabloda `kod id` sütununda (örn. `night-melancholist.webp`) |
| Teslim yolu | `public/vibe-cards/{id}.webp` (kod tarafında henüz sabitlenmedi, bu öneri) |

---

## 2. Seçim mekanizması (nasıl karar veriliyor)

Her kartın bir "ideal sinyal imzası" var (`match.ts` → `SIGNATURES`). Kullanıcının
(veya dönemin) gerçek davranışsal sinyalleri bu 10 imzayla karşılaştırılır,
**Öklid mesafesi en küçük olan** kart seçilir. Sinyaller 0–1 arası normalize:

| Sinyal | Ne ölçer | Kaynak |
|---|---|---|
| `nightOwl` | Gece (00–05) dinleme oranı yüksek mi | `is_night_owl` (davranışsal) |
| `shuffleReliance` | Shuffle'a ne kadar teslim | `shuffle_reliance` |
| `intentionality` | Bilinçli seçim (clickrow) vs pasif akış | `intentionality` |
| `explorationRate` | Yeni/benzersiz şarkı oranı | `exploration_rate` |
| `mainstreamNess` | Popüler mi niş mi | `mainstream_ness` |
| `completionLoyalty` | Şarkıyı sonuna kadar dinliyor mu | `completion_loyalty` |
| `countryDiversity` | Kaç farklı coğrafyadan dinleme | `country_diversity` |

Bir kartın imzasında olmayan eksen (`undefined`) o kart için hesaba katılmaz —
her kart yalnızca kendisini tanımlayan birkaç eksene duyarlıdır.

---

## 3. 10 Kart — Karakteristik + Şu Anki Görsel Yön

### 1. Gece Melankolisti — `night-melancholist`
**Sinyal:** Yüksek gece kuşu + düşük shuffle (niyetli) + niş (düşük mainstream) + yüksek intentionality.
**Karakter:** Gece geç saatte, bilinçle seçilmiş, kalabalığın dinlemediği şarkılar. Yalnız ama huzurlu bir melankoli — dramatik değil, sakin.
**Şu anki placeholder:** Koyu lacivert-siyah gece göğü, sağ üstte hilal ay (glow'lu), az sayıda yıldız, alttan siluet bir ufuk çizgisi.

### 2. Synthwave Romantiği — `synthwave-romantic`
**Sinyal:** Orta-yüksek gece + orta popülerlik + yüksek completion loyalty (aynı şarkıları tekrar tekrar).
**Karakter:** 80'ler retro-fütürist nostalji — bilmediği değil, sevdiği şeyin tekrarında huzur bulan biri.
**Şu anki placeholder:** Mor-pembe gradyan gökyüzü, ortada gün-batımı-vari güneş diski, altta grid ufuk çizgileri (klasik synthwave estetiği).

### 3. Alacakaranlık Avcısı — `twilight-seeker`
**Sinyal:** Orta gece + yüksek keşif (explorationRate 0.8) + orta intentionality + düşük coğrafi çeşitlilik.
**Karakter:** Akşamüstü/alacakaranlık saatlerinde aktif keşifçi — yeni sesler arıyor ama kendi bölgesinde/dilinde kalıyor.
**Şu anki placeholder:** Turuncu-lacivert geçişli alacakaranlık gökyüzü, alçak güneş, katmanlı tepe silüetleri (derinlik hissi).

### 4. Neon Yolcusu — `neon-drifter`
**Sinyal:** Çok yüksek shuffle (0.85) + yüksek mainstream + düşük intentionality.
**Karakter:** Akışa bırakan, kontrolü elinden bırakmış, popüler akıntıda sürüklenen dinleyici — pasif ama enerjik.
**Şu anki placeholder:** Siyah zemin, cam-göbeği neon ışıklı bir "yol perspektifi" (vanishing point), Tron-vari çizgiler.

### 5. Analog Koleksiyoncusu — `analog-collector`
**Sinyal:** Çok yüksek intentionality (0.95) + çok düşük shuffle + niş + yüksek completion.
**Karakter:** Kürasyoncu — her şarkıyı bilinçle seçen, dijital çağda analog titizlik taşıyan dinleyici.
**Şu anki placeholder:** Sıcak kahverengi-amber tonlar, gramofon plağı gibi eş-merkezli halkalar, ışık huzmesi köşeden giriyor.

### 6. Sessiz Minimalist — `quiet-minimalist`
**Sinyal:** Çok düşük keşif (0.15) + düşük coğrafi çeşitlilik + orta intentionality + orta-düşük mainstream.
**Karakter:** Dar ama derin bir dinleme alanı — az sayıda şeyi çok severek dinleyen, gürültüsüz biri.
**Şu anki placeholder:** Gri-beyaz minimalist gökyüzü/zemin ayrımı, tek bir soluk daire (güneş/ay belirsiz), çok az eleman.

### 7. Ateş Ruhlu — `firehearted`
**Sinyal:** Yüksek shuffle + yüksek mainstream + yüksek completion + yüksek keşif — yani her eksende "yoğun".
**Karakter:** Enerjik, tutkulu, çok dinleyen ve çok çeşit deneyen — müziği bir yaşam biçimi gibi tüketen biri.
**Şu anki placeholder:** Koyu lacivert-siyah zemin üstünde stilize alev formu (turuncu-sarı gradyan), sıcak parıltı.

### 8. Anı Koleksiyoncusu — `memory-collector`
**Sinyal:** Çok düşük keşif (0.1) + çok yüksek completion + yüksek intentionality + orta mainstream.
**Karakter:** Nostalji odaklı — yeni şey aramıyor, bildiği/sevdiği anıları tekrar tekrar yaşıyor.
**Şu anki placeholder:** Sepya/altın tonlu gökyüzü, yumuşak güneş, çerçeve kenarlığı (eski fotoğraf/vintage çerçeve hissi).

### 9. Fırtına Taşıyan — `stormbearer`
**Sinyal:** Yüksek keşif + çok yüksek coğrafi çeşitlilik (0.85) + orta-yüksek shuffle.
**Karakter:** Sınır tanımayan, çok kültürlü/çok coğrafyalı dinleme deseni — huzursuz ama zengin bir keşif.
**Şu anki placeholder:** Gri-mavi fırtınalı gökyüzü, bir "kırılma"/ışık sızıntısı efekti üstte, koyu bulut siluetleri.

### 10. Işık Arayıcısı — `light-chaser`
**Sinyal:** Gündüz (nightOwl=0) + yüksek keşif + yüksek mainstream + orta-yüksek intentionality.
**Karakter:** Gündüz enerjisi, açık/pozitif, popüler ama aktif keşifle harmanlanmış — "güneşte yürüyen" dinleyici.
**Şu anki placeholder:** Açık mavi-turuncu gündüz gökyüzü gradyanı, merkezi güneş, altta dağ/tepe silüetleri.

---

## 4. Efendim'in dolduracağı checklist

- [ ] 10 görsel temin (AI üretim ise lisans/kullanım hakkı production için uygun olmalı)
- [ ] Format onayı: 1000×1000 mi 1500×1500 mü, WebP mi PNG mi
- [ ] Dosya adlandırma/yol konvansiyonu onayı (`public/vibe-cards/{id}.webp` öneri)
- [ ] İnsan figürü yok kuralı korunuyor mu (kontrol)
- [ ] Her görselin hangi kart id'sine ait olduğu net (yukarıdaki 10 başlık = 10 dosya)

Görseller teslim edilince kod tarafında yalnızca `vibe-card-art.tsx`'in placeholder
SVG'sini `<img>`/`next/image` ile değiştirmek yeterli — mimari değişikliği gerektirmez.
