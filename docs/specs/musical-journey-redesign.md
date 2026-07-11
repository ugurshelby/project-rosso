# Musical Journey — Yeniden Tasarım Spec'i

> **Durum:** ✅ **UYGULANDI** (2026-07-12). Migration 0069/0070/0071 canlı,
> arayüz yeniden yazıldı, doğrulandı (306 test, lint 0 hata, yatay taşma yok).
>
> Bu dosya, ilk taslağın (vizyon metni) yerini alır. Fark: her iddia **canlı
> veriye karşı sınandı**. Veri karşılığı olmayan vaatler çıkarıldı, yerine
> gerçekten elimizde olan — ve daha güçlü — sinyaller kondu.

---

## 0. Uygulama sırasında ortaya çıkan üç düzeltme

Spec yazıldıktan sonra kodu yazarken **veri üç şeyi düzeltti**. Kayıt için:

**1. Anket "o yıl" diye soruyordu ama yılı kaydetmiyordu.**
`journey_milestones` tablosu `user_id` PRIMARY KEY idi — kullanıcı başına TEK satır.
8,7 yıllık hayat tek cevap setine indirgeniyordu. Efendim'in *"kendime yakın tam
cevabı bulamadım"* demesinin sebebi buydu: **doğru cevap yoktu.** → Anket YIL BAZLI
oldu (0069), seçenekler 4'ten 6'ya çıktı ve **çoklu seçim** geldi (1-2 seçim).

**2. Boş yıla recap üretiliyordu.** Canlıda 2018 için **0 şarkılık** bir recap vardı
ve kilit onu izlemeyi şart koşuyordu. → Minimum eşik: **≥500 dinleme VE ≥3 aktif ay**
(`year_has_enough_data`, tek otorite). Eşiği geçemeyen yıllar ne recap alır ne anket
sorar. Efendim'in 2017/2018/2019'u elendi.

**3. "Eklektik" her yıl tekrarlanıyordu → ayırt ediciliğini kaybetmişti.**
Ölçüm: 2020–2026'nın **hepsi** entropi ≥2.0 → hepsi "Eklektik Hip-Hop"/"Eklektik Pop".
Bir sıfat her yıl çıkıyorsa hiçbir şey söylemez. → **Sıfat silindi, hiyerarşi kuruldu**
(Efendim kararı): tür **HERO** olur, dağınıklık **altında kırılım** olarak açılır.
"Eklektik" demiyoruz — **gösteriyoruz**: *50 farklı tür · en çoku %21*.

**Bonus bug (canlı yakalandı):** hero HAM türden, kırılım ETİKETLİ türden
hesaplanıyordu. 2024'te ham `hip-hop` (7.501) > `pop` (7.354) ama etiketleme sonrası
Pop öne geçiyordu → **başlıkta "HIP-HOP", hemen altında en uzun bar "Pop"** çıkacaktı.
Ekran kendisiyle çelişecekti. İkisi de artık etiketli türden hesaplanıyor.

---

## 1. Neden yeniden tasarlıyoruz

Mevcut `/journey` ekranı, 8,7 yıllık bir arşivi **4 satırlık bir listeye ve tek bir
paragrafa** indirgiyor. Kullanıcı verinin büyüklüğünü hissetmiyor, yıllar arasında
gezinemiyor, Rosso'nun onu ne kadar iyi tanıdığını göremiyor.

Bu bir "yolculuk" ise, gezilebilir olmalı.

---

## 2. Elimizde GERÇEKTEN ne var (canlı ölçüm, 2026-07-11)

Tasarımdan önce ölçüldü. Bu tablo spec'in temelidir — buradaki her sayı gerçektir.

| Ölçüm | Değer |
|---|---|
| Zaman aralığı | **2017-11-03 → 2026-07-11** (8,7 yıl) |
| Toplam dinleme | **123.459** |
| Farklı şarkı | **11.260** |
| Aktif ay | **82** |
| Kapak çekilebilir şarkı | **11.659 / 11.682** ✅ |
| Türü olan şarkı | **8.883** (51 farklı tür) ✅ |

### ❌ Elimizde OLMAYAN (ilk taslağın istediği)

| İlk taslak ne istiyordu | Neden yapılamaz |
|---|---|
| *"Tempo değişkenliğin %40 arttı"* | **`duration_ms` 0/11.679.** Tempo/enerji/valence verisi **yok** — Spotify audio-features'ı 2024'te kapattı. Uydurma sayı üretmeyiz. |
| *"Radar chart — Mood Profile"* | "Mood" ölçen bir sinyalimiz yok. Ölçtüğümüz şeye "ruh hali" demek yalan olur. |
| *"Zaman makinesi sesi"* (yıl üzerine gelince şarkı çalsın) | **Teknik olarak imkânsız** — Spotify `preview_url`'i kaldırdı. |
| *"Mayıs 2019: Bir günde Pop'u bıraktın"* | **Aylık veri gürültülü.** Ölçtük: Ağu 2023 pop, Eyl rock, Ara hip-hop, Şub 2024 rock… İnsanlar bir günde tür değiştirmez. Bu cümle veriye ihanet olurdu. |
| 3B parçacık motoru / "Müzikal Çekirdek" | Mobilde pil yakar, `prefers-reduced-motion` ile çelişir. Efendim kararı: **zengin ama performanslı**. |

---

## 3. Gerçek hikâye — üç perde

Ölçüm, ilk taslağın göremediği bir yapı ortaya çıkardı. Efendim'in arşivi
**üç perdelik bir hikâye**:

| Yıl | Dinleme | Baskın tür | Keşif oranı | Yılın şarkısı |
|---|---|---|---|---|
| 2017 | 14 | pop | %100 | Ezhel — Geceler |
| *2018* | **veri yok** | — | — | — |
| 2019 | 73 | hip-hop | %100 | Stabil — Serseri Bey |
| 2020 | 10.432 | hip-hop | **%95** | Aspova — Öpünce geçer mi |
| 2021 | 17.495 | hip-hop | %68 | Elyas & Taha — Ay |
| 2022 | 21.559 | hip-hop | %56 | Chef Bi — Olman Gerekli |
| **2023** | **30.537** ⬆ | hip-hop | %56 | Mavi Gri — Vazgeçtim Senden |
| **2024** | 20.285 | **pop** ⬅ | **%33** | Mavi — Sen ve Yıldız |
| 2025 | 12.112 | pop | %27 | Kavinsky — Nightcall |
| 2026 | 10.952 | pop | **%23** | TumaniYO — Dance Up |

**Perde 1 — Sessizlik (2017–2019).** 14 ve 73 dinleme. 2018 hiç yok. Bu bir "dönem"
değil, bir *öncesi*. Ama ilk şarkı duruyor: **Ezhel — Geceler, 3 Kasım 2017**.

**Perde 2 — Açlık (2020–2023).** Patlama. 2020'de dinlenen sanatçıların **%95'i
yeniydi**. Her yıl daha çok: 10bin → 17bin → 21bin → **30.537** (zirve). Hip-hop
hâkimiyeti.

**Perde 3 — Yerleşme (2024–bugün).** Keşif çöküyor: %56 → **%33** → %27 → **%23**.
Hacim düşüyor. Tür hip-hop'tan **pop**'a kayıyor. Artık aramıyor, bildiğini dinliyor.

> **Bu, "tempo %40 arttı"dan kat kat güçlü — çünkü doğru.**

---

## 4. Algoritma — 4 gerçek sinyal

Her sinyal yıllık hesaplanır. Hiçbiri uydurma değil.

| Sinyal | Tanım | Efendim'de |
|---|---|---|
| **Keşif iştahı** | O yıl **ilk kez** dinlenen sanatçıların, o yılki tüm sanatçılara oranı | %95 → %23 (çöküş) |
| **Bağlılık** | Şarkı başına ortalama tekrar (`dinleme / farklı şarkı`) | 1,3 → 8,4 → 6,6 |
| **Hacim** | Yıllık dinleme sayısı ve dakika | 14 → 30.537 → 10.952 |
| **Kimlik** | Baskın tür (yıllık, `ms_played` ağırlıklı) | pop → hip-hop → pop |

### Kırılma noktası tespiti

Bir yıl **kırılma** sayılır ancak şu ikisi birden olursa:
1. Baskın tür **değişti** (önceki yıla göre), **ve**
2. Keşif oranı **≥15 puan** düştü *veya* hacim **≥%25** değişti.

Canlı sonuç (`get_journey_years`, 2026-07-12) — **tam bir kırılma**: **2023 → 2024**.

| Yıl | Dinleme | Keşif | Bağlılık | Kimlik (hero) | Farklı tür | Kırılma |
|---|---|---|---|---|---|---|
| 2020 | 10.432 | %94,9 | 5,4 | Hip-Hop (%48) | 40 | |
| 2021 | 17.495 | %67,6 | 7,8 | Hip-Hop (%29) | 43 | |
| 2022 | 21.559 | %56,4 | 8,4 | Hip-Hop (%22) | 44 | |
| 2023 | **30.537** | %55,9 | 7,5 | Hip-Hop (%21) | **50** | |
| **2024** | 20.285 | **%33,0** | 6,4 | **Pop (%24)** | 46 | **← evet** |
| 2025 | 12.112 | %27,2 | 5,5 | Pop (%29) | 43 | |
| 2026 | 10.966 | %23,6 | 6,6 | Pop (%27) | 43 | |

Tek kırılma çıkması **iyi** — "her yıl kırılma" demek, hiçbir yıl kırılma değil demektir.

> ⚠ **Ara not (kayıt için):** ilk hesapta kırılma **2025** çıkmıştı. Sebep: baskın tür
> HAM türden seçiliyordu. Etiketli türe (Pop = pop + pop rap + …) geçince gerçek
> devrilmenin **2024**'te olduğu görüldü. Ham sayım yanıltıyordu.

### Anket eşleştirmesi — ve SINIR

Anket cevabı (`career/love/social/vibe`) bu sinyallerin **yanına** konur, ama
**nedensellik iddia edilmez**.

- ✅ **Yapılır:** *"2024 için 'arayış içinde' dedin. O yıl keşfin %56'dan %33'e düştü."*
  → İki gerçeği yan yana koymak dürüsttür.
- ❌ **Yapılmaz:** *"Arayışta olduğun için keşfin düştü."*
  → Uydurma nedensellik. Elimizde bunu gösteren hiçbir kanıt yok.

Bu, daha önce Gizli Matris'te anlaştığımız sınırın aynısı: **yanılsama evet, yalan hayır.**

---

## 5. Tasarım — üç katman

**Stil:** Swiss (devasa tipografi, asimetri) + Bento (her veriye kendi odası) +
Glassmorphism (cam katmanlar). **Neumorphism yasak.** Renkler Rosso'nun kalır.

### Palet — Journey'e ÖZEL (Efendim kararı; `src/lib/journey/palette.ts`)

> ⚠ Spec'in ilk hâli "mevcut `getGenreGeometry` paleti kullanılır" diyordu.
> **Bu terk edildi** — ve sebebi öğreticidir.

O palet rengi **TÜRE** bağlar (hip-hop kırmızı, pop pembe). Ama Efendim 7 yıl boyunca
**hep aynı iki türü** dinlemiş. Renk türe bağlansa zaman çizgisi iki renk arasında
gidip gelirdi — **yolculuk hissi olmazdı.**

Journey'de renk **yolculuğun EVRESİNE** bağlanır. Hikâyeyi renk anlatır:

| Evre | Renk | Anlamı |
|---|---|---|
| **Sessizlik** | mürekkep mavisi, neredeyse siyah | boşluğun rengi (2017–2019) |
| **Açlık** (başı) | mor — ilk kıvılcım | 2020, keşif %95 |
| **Açlık** (zirve) | ateş kırmızısı | 2023, 30.537 dinleme |
| **Yerleşme** | turuncu-toprak, akşam ışığı | ateş sönmüyor, dinginleşiyor |
| **Bugün** | derin yeşil-mavi | yolun sonu değil, şimdiki hâli |

Duraklar arasında renk **interpole edilir** → kaydırdıkça gerçek bir geçiş yaşanır.

**Kontrast ölçüldü, göz kararı yapılmadı.** İlk taslakta parlak tonlar seçtim
(`#F43F5E`, `#2DD4BF`); hesaplayınca beyaz metinle **1.9:1** çıktı — okunmuyordu.
Koyulaştırıldı, en kötü değer artık **5.5:1** (WCAG AA ≥4.5:1). Test kilitliyor.

### Katman 1 — Zaman çizgisi (dikey, kaydırılabilir)

- Yıllar **devasa Swiss tipografisiyle**: `2020` … `2026`
- Kaydırdıkça arka plan gradyanı aktif yılın **evre rengine** akar (900ms)
- Boş yıllar **gizlenmez** — "Sessizlik" perdesi olarak, kasten **sönük** gösterilir.
  Ama sahte recap üretilmez: sadece *"müzik vardı ama iz bırakmadı"* denir.
- Geniş ekranda sağda **yıl rayı** (mobilde YOK — ekranı daraltıp taşma riski doğurur)

### Katman 2 — Bento

- **Tür HERO** — sade tür adı (`Hip-Hop`), altında *"50 farklı tür · en çoku %21"*
  ve ilk 6 türün barları. **"Eklektik" sıfatı YOK** (bkz. §0).
- **Keşif iştahı** — *"Bu yıl dinlediğin 1.583 sanatçının 885 tanesi senin için yeniydi"*
  + geçen yıla göre ok (↓ %56)
- **Hacim** — devasa rakam + şarkı başına tekrar
- **Yılın şarkısı** — başlık, sanatçı, kaç kez
- **Kapak mozaiği** — o yılın en çok dinlenen 12 şarkısının **gerçek kapakları**
  (`CoverArt`; 11.659/11.682 şarkı çekilebilir). "Binlerce şarkı" hissi burada.
- **Anlatı** — o yılın anketinden üretilir (veri iddiası YOK)

### Katman 3 — Kırılma hero'su

Tek bir tane, çünkü gerçekten bir tane var: **2023 → 2024**.

Devasa tipografiyle iki yıl yan yana + rakamlar:
*keşif %56 → %33* · *dinleme 30.537 → 20.285* · *Hip-Hop → Pop*

### Yapılmayacaklar (kayıt için)

- 3B / parçacık motoru → mobilde pil, reduced-motion çelişkisi
- Ses çalma → **imkânsız** (preview_url yok)
- Aylık kırılma iddiaları → veri gürültülü, yalan olur

---

## 6. Ne yapıldı (2026-07-12)

### Veritabanı

| Migration | Ne yapar |
|---|---|
| **0069** | Anket **YIL BAZLI** (`journey_year_milestones`) + **çoklu seçim** (text[], 1-2) · `year_has_enough_data` (≥500 dinleme & ≥3 ay, **tek otorite**) · kilit yeniden yazıldı · veri yetersiz yılların recap'leri **silindi** (2018 = 0 şarkı!) |
| **0070** | `get_journey_years` — 4 gerçek sinyal + kırılma bayrağı · `get_journey_year_covers` — kapak mozaiği |
| **0071** | **"Eklektik" kaldırıldı** · tür HERO + `genre_variety`/`dominant_share`/`genre_breakdown` · hero ve kırılım **aynı kaynaktan** (etiketli tür) |

### Kod

- `src/lib/journey/palette.ts` — Journey'e özel evre paleti (+ kontrast testi)
- `src/lib/journey/narratives.ts` — motor **yeniden yazıldı**: çapraz çarpım (16 metin,
  ölçeklenmiyordu) → **eksen-bağımsız** (24 metin), çoklu seçimi bağlaçla harmanlar.
  Tek seçimle bile **1296** benzersiz anlatı (eskiden 256).
- `src/components/journey/journey-view.tsx` + CSS — zaman çizgisi, bento, mozaik,
  kırılma hero'su, yıl rayı
- `src/components/journey/milestones-survey.tsx` — çoklu seçim + "Devam" butonu

### Doğrulama

- **306/306 test** geçti (yeni: 8 palet + 9 anlatı + 13 okuma) · **lint 0 hata** · build ✓
- **Yatay kaydırma yok** — 320/360/390/414/768/1024/1440px gerçek tarayıcıda ölçüldü
- Kontrast **≥5.5:1** (WCAG AA)
- RPC'ler kimlikli oturumda doğrulandı; **IDOR testi**: başka kullanıcı 0 satır aldı

---

## 7. Kapanan sorular (Efendim kararları, 2026-07-12)

| Soru | Karar |
|---|---|
| Renk paleti? | **Journey'e özel** — evre bazlı gradyan (tür bazlı palet işe yaramazdı, §5) |
| Kilit korunsun mu? | **Evet** — "gizem ve emek katmanı katıyor". Ama **veri yeterli** yıllar için. |
| Boş yıla anket? | **Hayır** — *"olmayan veri üstüne ben ne soru cevaplayacağım ki?"* |
| "Eklektik"? | **Kaldırıldı** — tür HERO, dağınıklık altında kırılım |

## 8. Açık kalan

- **Vibe kartı görselleri** hâlâ placeholder — Efendim temin edecek.
- Recap persona'daki **"Eklektik Yılı"** füzyon başlığı (0054/0067) bu kararın
  kapsamı DIŞINDA, dokunulmadı. İleride aynı gerekçeyle gözden geçirilebilir.
