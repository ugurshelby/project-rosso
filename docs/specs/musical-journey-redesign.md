# Musical Journey — Yeniden Tasarım Spec'i

> **Durum:** Tasarım ve algoritma Efendim'le kararlaştırıldı (2026-07-11).
> Uygulama başlamadı.
>
> Bu dosya, ilk taslağın (vizyon metni) yerini alır. Fark: her iddia **canlı
> veriye karşı sınandı**. Veri karşılığı olmayan vaatler çıkarıldı, yerine
> gerçekten elimizde olan — ve daha güçlü — sinyaller kondu.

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

Efendim'in verisinde tek bir kırılma çıkıyor: **2023 → 2024** (hip-hop→pop, keşif
%56→%33). Bu iyi — çünkü "her yıl kırılma" demek, hiçbir yıl kırılma değil demektir.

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

### Katman 1 — Zaman çizgisi (dikey, kaydırılabilir)

- Yıllar **devasa Swiss tipografisiyle** solda: `2017` `2020` `2023` `2026`
- Kaydırdıkça arka plan gradyanı o yılın **baskın türüne** göre akışkan değişir
  (hip-hop kırmızısı → pop pembesi). Mevcut `getGenreGeometry` paleti kullanılır.
- Boş yıllar (2018) **gizlenmez** — "sessizlik" olarak gösterilir. Boşluk da hikâyedir.

### Katman 2 — Yıl açılınca bento patlaması

Bir yıla tıklanınca/yaklaşınca asimetrik bento açılır:

- **Kapak mozaiği** — o yılın en çok dinlenen 20 şarkısının **gerçek kapakları**
  (`CoverArt` runtime proxy; 11.659 şarkı çekilebilir). "Binlerce şarkı" hissi burada.
- **Tür dağılımı** — o yılın ilk 5 türü, ağırlıklı barlar
- **Hacim** — dinleme + dakika, devasa rakam
- **Keşif oranı** — "bu yıl dinlediğin sanatçıların %95'i senin için yeniydi"
- **Yılın şarkısı** — kapak + kaç kez

### Katman 3 — Kırılma noktası (hero)

Tek bir tane, çünkü gerçekten bir tane var: **2023 → 2024**.

- Devasa tipografiyle iki yıl yan yana
- İki yılın kapak mozaikleri karşılıklı
- Rakamlar: *zirve 30.537 → 20.285* · *keşif %56 → %33* · *hip-hop → pop*

### Yapılmayacaklar (kayıt için)

- 3B / parçacık motoru → mobilde pil, reduced-motion çelişkisi
- Ses çalma → **imkânsız** (preview_url yok)
- Aylık kırılma iddiaları → veri gürültülü, yalan olur

---

## 6. Uygulama sırası

1. **Algoritma (migration).** Yıllık sinyaller + kırılma tespiti → `build_journey_arc`
   genişletilir. **Canlı veriyle doğrulanır** (recap'te olduğu gibi).
2. **Zaman çizgisi + bento** (sade görsel).
3. **Görsel dil** (gradyan geçişleri, cam katmanlar, kapak mozaiği).

---

## 7. Açık sorular (Efendim'e)

- Dönemlerin renk tonları: mevcut `genre-geometry` paleti mi kullanılsın, yoksa
  Journey'e özel bir palet mi kurulsun?
- Kilit kuralı korunuyor mu? (Tüm yıllık recap'ler izlenmiş + anket dolu)
