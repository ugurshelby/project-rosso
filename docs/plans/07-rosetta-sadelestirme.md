# Rosetta Sadeleştirme — "minimum manuel iş, maksimum değer"

> 🔴 **BU BELGE ARTIK KARAR OTORİTESİ DEĞİL.** Karar → **`07-rosetta-urun-plani.md`**
> Burası envanter + teşhis olarak durur.
>
> ⚠ **§5.5'teki v1 satırı YANLIŞTI:** "sıfır manuel iş" doğru, ama *"sıfır maliyet"*
> ima ediyordu. Kimlikli ölçüm (2026-08-04): `get_playlist_recommendations`
> **6.391 ms** — kimliksiz ölçüm 195 ms/rows=0 gösteriyor çünkü `auth.uid()` guard'ı
> boşalıyor. 112 playlist ≈ **12 dakika** gece yükü. 0173'ün kısıtı hâlâ geçerli.
> Düzeltilmiş karar: ürün planı §2/v1.

> **Tarih:** 2026-08-04 · **Durum:** karar bekliyor (Efendim çalışacak)
> **Tetikleyen:** *"Bu kadar şeyi belirleyip uğraşacaksam ben zaten kendim yaparım."*
>
> ⚠ Bu belge §6.1 gereği **yöntem** belgesidir. İçindeki sayılar **2026-08-04'te
> ölçüldü**; karar anında yeniden ölç.

---

## 1. Sorun — Claude ne yanlış yaptı

Efendim bir küratörlük yönergesi verdi; Claude onu **kullanıcının doldurması gereken
bir forma** çevirdi: Story · Scene · DNA(3-5) · Milestone(5-10) · Hafıza(0-∞).
112 playlist × 5 alan = **560 alan.** Sonra "Aşama 2'de tıkalıyız, siz doldurun" dedi.

**Hata deseni:** *"Anıyı tahmin etmemeliyim"* doğru bir kuraldı, ama yanlış sonuca
bağlandı. Doğrusu **"siz doldurun"** değil, **"ben çıkarırım, siz düzeltirsiniz"**.
Tahmini onaylatmak, boş form doldurtmaktan çok daha az iştir.

**Ölçülmüş kanıt (aşağıda §3.1):** sistem DNA'yı zaten kendi başına buluyor ve
Efendim'in elle söylediğiyle **örtüşüyor**. Form gereksizdi.

---

## 2. Envanter — elimizde ZATEN ne var

⚠ Yeni bir şey kurmadan önce: Rosso'da **üç ayrı öneri motoru** çalışıyor.

### 2.1 Playlist öneri motoru (FAZ 7 / B21) — ÇALIŞIYOR ✅

`src/lib/playlists/recommendations.ts` · RPC `get_playlist_recommendations` ·
paket `playlist_reco_pkg` (0173)

| Özellik | Değer |
|---|---|
| Skor | (IDF ağırlıklı tür yakınlığı) × ln(1 + çalma sayısı), sanatçı başına 1 |
| `reason: 'loved'` | Zaten dinlediğin, bu listeye ait |
| `reason: 'artist_discovery'` | Sevdiğin sanatçının keşfetmediğin şarkısı |
| `reason: 'catalog'` | Faz 2 (ZIP yok) — global katalog, `playCount` her zaman 0 |
| Performans | Paket okuma **0,081 ms** (RPC 5979 ms idi — Aşama 3 kazancı) |

**Kaynak:** kullanıcının kendi kütüphanesi + dinleme geçmişi.

### 2.2 Rosetta bekçi + kütüphane dışı (0196-0210) — KISMEN

| RPC | Ne yapar | Durum |
|---|---|---|
| `rosetta_playlist_dna` | Playlist'in DNA şarkılarını **davranıştan** çıkarır | ✅ çalışıyor |
| `rosetta_gate` | Tek şarkı × playlist → kabul/red | ✅ |
| `rosetta_suggest` | Kütüphane içinden aday | ✅ |
| `rosetta_external_suggestions` | **Kütüphane DIŞI** (Last.fm) | ✅ 0208 |
| `rosetta_playlist_offenders` | Listeye uymayan şarkılar | ✅ |

17 RPC canlıda. **Kütüphane dışı öneri Last.fm'e dayanıyor** çünkü ölçüldü:
Spotify `/recommendations` → 404, `/related-artists` → 403, `/top-tracks` → 403,
`/new-releases` → 403. **Tek açık kapı `/search` (200).**

### 2.3 Anlar (`/mood`) — öneri motoru DEĞİL

5 sabit mood; `mood_playlist` RPC ile 50 şarkı. Playlist önerisi üretmiyor,
kullanıcının kendi şarkılarını mood'a göre grupluyor. **Bu belgenin konusu dışında.**

---

## 3. Ölçümler (2026-08-04, canlı — karar anında YENİDEN ÖLÇ)

### 3.1 ★ DNA otomatik çıkıyor — ve Efendim'le örtüşüyor

`rosetta_playlist_dna` formülü: **dinleme %45 · bağlılık %35 · güncellik %20**
(bağlılık = şarkının ortalama ne kadarını dinlediğin; `reason_start='unknown'` ve
<30 sn ELENİR — [[play-events-unknown-gurultu-filtresi]]).

**late departure:**

| # | Şarkı | Sanatçı | Dinleme | Puan |
|---|---|---|---|---|
| 1 | **Friends** | Chase Atlantic | 115 | 76 |
| 2 | Reflections | The Neighbourhood | 87 | 73 |
| 3 | **Late Night Thoughts** | Belfa | 65 | 60 |
| 4 | Stan | Lofi Fruits | 18 | 56 |
| 5 | Scumbag - Acoustic | Goody Grace | 11 | 51 |
| 6 | **Bandito** | Twenty One Pilots | 9 | 47 |
| 7 | **Sunrise** | Kevitch | 38 | 45 |

⭐ **Efendim elle "Friends = o dönemin baş şarkısı" demişti — sistem hiçbir şey
sormadan onu 1. sıraya koydu.** Efendim'in Milestone taslağındaki 5 şarkının **4'ü
ilk 7'de** (Friends · Late Night Thoughts · Bandito · Sunrise). Yalnız *Sweater
Weather* listede yok — çünkü playlist içinden değil, muhtemelen başka bağlamda
dinlenmiş.

**space:**

| # | Şarkı | Sanatçı | Dinleme | Puan |
|---|---|---|---|---|
| 1 | Alev Alev | Elyas & Taha | 172 | 87 |
| 2 | Church | Chase Atlantic | 87 | 64 |
| 3 | Bonnie & Clyde | PERSONPERSON | 55 | 61 |
| 4 | Caroline | Boy In Space | 82 | 53 |

**Sonuç: DNA için form GEREKMİYOR.** Sistem çıkarır, kullanıcı düzeltir.

### 3.2 🔴 Kök neden — motor çalışıyor ama kimseye ulaşmıyor

| Ölçüm | Değer |
|---|---|
| Playlist sayısı | **112** |
| Öneri paketi üretilmiş | **3** |
| **Hiç açılmış playlist** | **4** |
| Dinleme kaydı | 124.398 |

Paket cron'u yalnız **son 30 günde açılmış** playlist'lere paket üretiyor
(0173 kararı: 113 × 6 sn = 11 dk yerine ~90 sn). 112 playlist'in 108'i hiç
açılmadığı için **hiç paket almıyor.**

Bugün 06:00'da çalışmış, 3 playlist'e 20'şer öneri üretmiş — **motor sağlam,
erişimi kısıtlı.** Yani "öneri yok" sorunu bir algoritma sorunu değil, bir
**tetikleme** sorunu.

### 3.3 Rosetta tabloları

| Tablo | Satır |
|---|---|
| `rosetta_constitution` | 39 |
| `rosetta_tag` | 33 |
| `rosetta_annotation` | 6 |
| `rosetta_suggested_track` · `track_decision` · `external_candidate` | **0** |

---

## 4. Teşhis — karmaşıklık NEREDE?

| Katman | Manuel iş | Değer | Karar |
|---|---|---|---|
| Playlist öneri motoru | **sıfır** | yüksek | ✅ KORU |
| `rosetta_playlist_dna` | **sıfır** | yüksek | ✅ KORU, öne çıkar |
| Kütüphane dışı (Last.fm) | **sıfır** | yüksek | ✅ KORU |
| `rosetta_playlist_offenders` | sıfır | orta | ✅ KORU |
| Anayasa (5 soru × 112 liste) | **çok yüksek** | düşük* | ⚠ opsiyonel yap |
| Etiketleme (130 kart × 33 çip ≈ 65 dk) | **çok yüksek** | düşük | ❌ zaten bırakıldı |
| Story/Scene/Milestone/Hafıza formu | **560 alan** | ? | ❌ **KALDIR** |

\* Anayasanın değeri düşük değil — ama **ön koşul olmamalı.** Motor anayasasız da
çalışıyor (yukarıdaki 3 paket anayasasız üretildi).

**Tek cümlelik teşhis:** Rosso'nun otomatik kısmı iyi çalışıyor; karmaşıklık
kullanıcıdan **girdi isteyen** kısımda. O kısım ön koşul olmaktan çıkarılmalı.

---

## 5. Öneri — Rosetta'nın en basit etkili hâli

### 5.1 Temel ilke

> **Sistem tahmin eder, kullanıcı düzeltir.**
> Boş form yok. Her ekran dolu gelir; kullanıcı yalnız *hayır* der.

Efendim'in tarifi zaten buydu:
> *"Sen incele, anla, öneride bulun. Ben beğenmediğimi silerim, beğendiğimi eklerim."*

### 5.2 Tek ekran: playlist → öneriler

```
late departure                                    [50 şarkı]

DNA (otomatik)          Friends · Reflections · Late Night Thoughts
                        ↳ [yanlış mı? düzelt]

── ÖNERİLER ────────────────────────────────────────────────
♪ Hazlett — Bug Collector                     [+ Ekle] [✕]
  Friends'e yakın · kütüphanende yok

♪ Sunrise — Kevitch  (kütüphanende, 38 dinleme)  [+ Ekle] [✕]
  Bu listede olmalıydı

── ÇIKARILMASI ÖNERİLENLER ─────────────────────────────────
♪ Stan — Lofi Fruits Music                    [Çıkar] [Kalsın]
  Listenin geri kalanından uzak
```

**Kullanıcının tek işi: `+ Ekle` / `✕` / `Çıkar` / `Kalsın`.** Yazı yazmak yok.

### 5.3 Ne KALDIRILIYOR

- ❌ Story · Scene metin alanları (**560 alan**)
- ❌ Milestone / DNA / Hafıza **elle işaretleme zorunluluğu**
- ❌ Dört modül · beş sekme yapısı
- ❌ Anayasanın **ön koşul** olması

### 5.4 Ne KALIYOR (ama opsiyonel)

- ✅ DNA — **otomatik**, kullanıcı yalnız yanlışsa düzeltir
- ✅ `❌ Bir daha önerme` — tek tıkla, kalıcı (`rosetta_never_suggest` hazır)
- ✅ 🧠 Hafıza işareti — **yalnız kullanıcı basar**, motor asla
  ([[otorite-veriler-degil-anilar]] korunur — çünkü bu bir *koruma*, bir *form* değil)
- ✅ Anayasa — isteyen doldurur, motor onsuz da çalışır

### 5.5 Uygulama sırası (v1 → v3, project rules §2)

| v | İş | Manuel iş | Not |
|---|---|---|---|
| **v1** | 🔴 **Paket kapsamını düzelt** (§3.2) — 112 playlist'in 108'i paket almıyor | **sıfır** | En yüksek kazanç/maliyet oranı. Cron süzgeci "son 30 günde açılmış" → *"kullanıcının en çok dinlediği N liste"* olmalı |
| **v2** | Playlist sayfasına **öneri + çıkarma** bölümü (§5.2) | sıfır | Motorlar hazır; yalnız yüzey |
| **v3** | Kütüphane dışı öneriyi aynı ekrana bağla | sıfır | `rosetta_external_suggestions` hazır |
| v4 | Anayasa/Hafıza — **opsiyonel** yüzey | isteğe bağlı | Ön koşul DEĞİL |

⚠ **v1 bir ürün kararı gerektirir** (Efendim): paket kimlere üretilecek? 112 × 6 sn
≈ 11 dk. Alternatif: en çok dinlenen 20 liste (~2 dk) veya kullanıcı bir listeye
girince **anında** üret.

---

## 6. Açık sorular (Efendim karar verecek)

1. **Paket kapsamı** — 112 playlist'in hepsine mi, en aktif N tanesine mi?
2. **Öneri yüzeyi** — mevcut `/playlists/[id]` sayfasına mı, `/rosetta`'ya mı?
   (Öneri: **`/playlists/[id]`** — kullanıcı zaten oraya gidiyor, yeni sayfa öğrenmek
   zorunda kalmaz. `/rosetta` ayrı bir yer olarak kalması karmaşıklığın kaynağı.)
3. **`/rosetta` ne olacak?** Sadeleşince ayrı sayfaya gerek kalmayabilir —
   Rosetta bir *sayfa* değil, playlist sayfasının **zekâsı** olabilir.
4. Manifesto belgesindeki Story/Scene/Milestone alanları silinsin mi, opsiyonel mi
   kalsın?

---

## 7. Bu belgenin dayandığı ölçüm dosyaları

- `docs/reference/chill-space-playlist-manifestosu.md` — küratörlük yönergesi
- `docs/plans/05-rosetta-muzik-isletim-sistemi.md` — Rosetta ana planı
- `docs/plans/06-oneri-motoru-calisma-defteri.md` — öneri motoru defteri
- `docs/reference/oneri-motoru-karar-referansi.md` — his-tabanlı motor kararları
