# Rosetta — Müzik İşletim Sistemi (Beta)

> **Kim için:** Yalnız Uğur Acıelma (`holocraftai@gmail.com`). Beta bayrağıyla kapalı.
> **Ne:** Playlist'lere anlamsal/duygusal/mekânsal bağlam ekleyen nitel katman + bu bağlamı
> çalıştırılabilir kurala çeviren **bekçi motoru** (şarkı öner/reddet).
> **Karar (2026-08-03):** Çıktı önce **bekçi**, konum **`/rosetta` ayrı sayfa**.
> **Karar referansı (2026-08-04):** [`../reference/oneri-motoru-karar-referansi.md`](../reference/oneri-motoru-karar-referansi.md)
> — his-tabanlı 5 katman, DNA Tracks, build-time JSON.

---

## 0. ★ ÜRÜN TANIMI (Efendim, 2026-08-04) — diğer her şeyi ezer

> **Rosetta, kişisel müzik küratörüdür.** Kullanıcının müzik hafızasını korur,
> playlistlerini geliştirir ve aynı hikâyeye ait yeni müzikler keşfetmesini sağlar.

**Ne DEĞİL:** ❌ Spotify alternatifi · ❌ AI chat uygulaması · ❌ şarkı etiketleme
aracı · ❌ müzik kütüphanesi yöneticisi.

### 0.1 Konumlandırma cümlesi

> Spotify sana **müzik önerir.** Rosetta ise playlistlerinin **hikâyesini koruyarak
> onları yıllar içinde olgunlaştırır.**

### 0.2 ⭐ Rosetta şarkı önermez — KARAR önerir

Bu, çıktı biçimini bağlayan kuraldır. Öneri bir liste öğesi değil; **gerekçesi ve
dört olası cevabı olan bir teklif**tir.

```
ÖNER   Hazlett
SEBEP  Friends ile Sunrise arasındaki boşluğu dolduruyor.

ÇIKAR  XXXX
SEBEP  Playlist son 3 yılda evrilirken bu parça yalnız kaldı.
```

⚠ Gerekçe **iki Milestone arasına** konumlanmalı — tür/sanatçı benzerliğine değil.
"X'e benziyor" diyen bir öneri kriteri geçmemiştir
(bkz. `../reference/chill-space-playlist-manifestosu.md` §4.7).

### 0.3 Merkez PLAYLIST'tir

Etiket · embedding · LLM = **altyapı**, ürün değil. Kullanıcı Rosetta'ya hiçbir zaman
*"bana şarkı öner"* diye gelmez; şöyle gelir:

> **"late departure'ı biraz daha güçlendirelim."**

Her ekran, öneri ve algoritma **bu soruya** hizmet ediyorsa ürün doğru yoldadır.

### 0.4 Öneri türleri (tek liste DEĞİL)

| Tür | Anlamı |
|---|---|
| **Yeni Keşif** | Hiç dinlemedin |
| **Yeniden Keşfet** | Bir zamanlar dinledin |
| **Eksik Halka** | Bu playlistte olmalıydı |
| **Yeni Çıkan** | Takip ettiğin dünyadan |
| **Cesur Öneri** | Normalde önermezdi — ama sevebilirsin |

### 0.5 Karar sistemi — yalnız dört seçenek

`✅ Ekle` · `❌ Bir daha önerme` · `❤️ DNA` · `🧠 Hafıza` — **fazlası gereksiz.**

⚠ `❤️ DNA` ve `🧠 Hafıza` yalnız **kullanıcının** basabileceği düğmelerdir; Claude/motor
bu atamayı **asla** yapmaz (§4.5 otorite kuralı).

---

## 1. Temel ilke — anayasa bir FİLTREdir

Her anayasa maddesi çalıştırılabilir bir kurala dönüşür, yoksa süs kalır.

### 1.1 ⚠ Audio Features yok — proxy mimarisi

**Ölçüldü (2026-08-03):** `energy`, `valence`, `danceability`, `tempo`, `acousticness`,
`instrumentalness`, `speechiness`, `loudness` için **sıfır kolon.** Spotify bu API'yi
Kasım 2024'te yeni uygulamalara kapattı.

"Kirli gitar tonu", "motive edici bassline", "synthwave gece hissi" doğrudan ölçülemez.
Uydurmak yerine **örnekten öğrenen imza** kuruyoruz:

```
Etiket [Kirli Gitar]  →  kullanıcı 3-5 mihenk taşı şarkı seçer
                      →  sistem ortak imzayı çıkarır:
                           · sanatçı kümesi
                           · tür slotları (genre_data->slots, ağırlıklı)
                           · yıl aralığı (p25–p75)
                           · süre profili (medyan ± sapma)
                           · davranış profili (tamamlanma, skip)
                      →  yeni şarkı: bu imzaya uzaklık = skor
```

**Bağlayıcı sonuç: mihenk taşı şarkı ZORUNLU.** Örnek şarkısı olmayan etiket
skorlamaya girmez — yalnız anlatı olarak saklanır.

### 1.2 Reddetme kesin, kabul olasılıksal

| Kural tipi | Karar | Örnek |
|---|---|---|
| **Kırmızı çizgi** (hard) | Kesin RED | sanatçı, tür slotu, yıl aralığı, dil |
| **Aranan his** (soft) | Skor katkısı | etiket imzasına yakınlık |

Bir hard kural eşleşirse skor hesaplanmaz — doğrudan `rejected`.

### 1.3 Sistem soğuk başlamaz

39 playlist için ölçülmüş imzalar var (`docs/reference/playlist-derin-analiz-raporu.md`):
tür dağılımı, omurga sanatçılar, saat/mevsim imzası, tamamlanma/skip/shuffle.
Anayasa bunların **üstüne** yazılır; migration 0198 her playlist için taslak üretir.

### 1.4 Mevcut altyapıya biniyor, sıfırdan kurmuyor

`user_taste_profile` zaten davranışsal DNA tutuyor: `intentionality`, `shuffle_reliance`,
`completion_loyalty`, `is_night_owl`, `exploration_rate`, `entropy`.
Rosetta'nın eklediği **nitel** katman; nicel taraf hazır.

---

## 2. Playlist sınıfları — farklı başarı kriterleri

Tek metrikle yargılama yok. Her sınıfın kendi kabul ölçütü var:

| Sınıf | Başarı ölçütü | Çeşitlilik düşüklüğü |
|---|---|---|
| `mood` Ruh Hali/Atmosfer | iç tutarlılık + duygusal rezonans | ✅ erdem |
| `activity` Aktivite | enerji sürekliliği + tempo odağı | ✅ erdem |
| `collection` Koleksiyon/Dönem | seçki bütünlüğü | ✅ **kasıtlı** |
| `artist` Sanatçı Arşivi | sevilen seçki (külliyat değil) | ✅ **kasıtlı** |
| `dynamic` Dinamik/Güncel | zamansal akış, tazelik | ⛔ aranmaz |
| `genre` Tür | prodüksiyon/ses kalıbı | ⚠ kısmen |

**Kural motoru sınıfa göre farklı eşik uygular.** `collection` için düşük tür çeşidi
uyarı üretmez; `genre` için üretir.

---

## 3. Veri şeması (migration 0196)

### 3.1 `rosetta_manifesto` — Global Müzik Manifestosu
Kullanıcı başına **tek satır**. Tüm playlist'lerin üstünde geçerli kurallar.

```
user_id       uuid PK → auth.users
payload       jsonb   -- { audio_prefs[], hard_filters[], vocal_pref, era_bias }
updated_at    timestamptz
```

### 3.2 `rosetta_constitution` — Playlist Anayasası
Playlist başına tek satır. §2'deki 5 soru + sınıf.

```
user_id       uuid  → auth.users
playlist_id   uuid  → playlists (on delete cascade)
class         text  -- mood|activity|collection|artist|dynamic|genre
purpose       text  -- "Bu playlist neden var?"
red_lines     jsonb -- [{type:artist|genre|year|lang|tag, value, note}]
seeking       jsonb -- [{tag, weight}] aranan his
dna_statement text  -- "Silinirse ne kaybolur?"
siblings      jsonb -- [{playlist_id, difference}]
updated_at    timestamptz
PK (user_id, playlist_id)
```

### 3.3 `rosetta_tag` — Etiket sözlüğü + imza
Çip taksonomisi. Sistem çipleri (`is_system`) + kullanıcının eklediği.

```
user_id      uuid
tag_key      text   -- 'ozlem','bassline','bos-otoyol','siyah'...
facet        text   -- emotion|context|atmosphere|sound  (0203: 6→4)
label        text
signature    jsonb  -- ÜRETİLEN imza (0197 hesaplar) — asla elle yazılmaz
anchor_count int    -- kaç mihenk taşı var (0 → skorlamaya GİRMEZ)
computed_at  timestamptz
PK (user_id, tag_key)
```

### 3.4 `rosetta_annotation` — Etiketleme (şarkı/sanatçı/playlist)
Asıl veri girişi burada. Tek tabloda üç hedef tipi.

```
id           uuid PK
user_id      uuid
target_type  text   -- track|artist|playlist
target_id    uuid   -- track_id | artist_id | playlist_id
tags         text[] -- rosetta_tag.tag_key dizisi
energy       int    -- 1..10 (null olabilir)
hour_hint    int    -- 0..23 (null)
season       text   -- yaz|sonbahar|kis|ilkbahar (null) — mevsimin TEK kaynağı
story        text   -- serbest kısa anı (null)
is_anchor    bool   -- MİHENK TAŞI mı? imza bundan çıkar
is_exception bool   -- aykırı/köprü şarkı
exception_note text
created_at   timestamptz
UNIQUE (user_id, target_type, target_id)
```

**Neden tek tablo:** üç ayrı tablo aynı kolonları taşırdı; sorgu ve RLS üçe katlanırdı.

---

## 4. Bekçi motoru (migration 0197)

### 4.1 `rosetta_build_tag_signature(user_id, tag_key)`
`is_anchor = true` işaretli annotation'lardan imza çıkarır → `rosetta_tag.signature`.

İmza içeriği:
```json
{
  "artists":  {"Reignwolf": 0.4, "Black Pistol Fire": 0.3},
  "genres":   {"rock": 0.5, "garage rock": 0.3, "alternatif": 0.2},
  "year_p25": 2012, "year_p75": 2021,
  "dur_med":  218000,
  "anchor_n": 5
}
```

### 4.2 `rosetta_gate(user_id, playlist_id, track_id)` → jsonb
Bekçi kararı. **Tek şarkı, tek playlist.**

```
1. HARD: red_lines taranır → eşleşme varsa {verdict:'rejected', reason}
2. HARD: global manifesto hard_filters → aynı
3. SOFT: seeking etiketlerinin imzalarına yakınlık → 0..100 skor
4. SINIF eşiği: class'a göre kabul barajı
5. → {verdict:'accepted'|'weak'|'rejected', score, reasons[], matched_tags[]}
```

**Skor bileşenleri (ağırlıklar):**
- sanatçı örtüşmesi %35
- tür slotu örtüşmesi %35
- yıl aralığı uyumu %15
- süre profili uyumu %15

`anchor_count = 0` olan etiket **skora katılmaz** (§1.1).

### 4.3 `rosetta_suggest(user_id, playlist_id, limit)` → tablo
Kullanıcının kütüphanesinden (dinlediği ama listede olmayan şarkılar) bekçiden geçen
adayları skor sırasıyla döndürür. **Genişletme motoru** — sil/böl değil.

---

## 5. Taslak üretici (migration 0198)

`rosetta_seed_constitution(user_id)` — 39 playlist için ölçümden taslak anayasa üretir:

| Alan | Nereden |
|---|---|
| `class` | tür saflığı + sanatçı yoğunluğu + shuffle oranı heuristiği |
| `red_lines` | *boş* — kullanıcı doldurur (ölçümden çıkarılamaz) |
| `seeking` | baskın tür slotları → tür çipleri |
| `purpose` | *boş* — kullanıcı doldurur |
| `dna_statement` | çakışma matrisinden: "en yakın liste X, fark Y" |
| `siblings` | Jaccard ≥ %15 olan listeler |

**Kullanıcı hiçbir şey doldurmadan sistem çalışır durumda olur**; doldurdukça keskinleşir.

---

## 6. UI — `/rosetta` (Dashboard katmanı)

**Anayasa:** `docs/design/katmanlar/dashboard-design.md` · Skill: `ui-ux-pro-max`
**Müfettiş:** iş bitiminde `rosetta-frontend` (project rules §5.1)

### 6.1 Dört modül (Efendim, 2026-08-04)

⚠ Bu bölüm **eski "üç sekme" (Manifesto · Anayasalar · Etiketleme) tarifinin yerine
geçer.** O akış 2026-08-04'te bırakıldı: 130 kart × 33 çip ≈ 65 dk mesai üretiyordu ve
sanatçı/playlist etiketinin motora katkısı **sıfır** ölçüldü.

| # | Modül | Ağırlık | Ne yapar |
|---|---|---|---|
| 1 | **Playlist Studio** ⭐ | **ürünün %70'i** | Her şey buradan başlar |
| 2 | **Discovery** ⭐ | haftalık | Keşif — ama Discover Weekly gibi DEĞİL |
| 3 | **Memory** | koruma | Playlist kimliği. **LLM dokunamaz, yalnız okur** |
| 4 | **Insights** | **2. faz** | Analitik — playlist ne kadar değişti |

**2. Discovery** — her şarkının altında **"neden önerildi?"** zorunlu. Haftalık küme
hangi kimlikten geldiğini söyler (örn. *late departure · space · kirli gitar ·
2021 atmosferi*).

**3. Memory** — Story · Scene · DNA · Memory Songs · Manifesto · Notlar.
⚠ **Yazma yetkisi yalnız kullanıcıda.** Motor ve Claude buradan **okur**, yazamaz.

**4. Insights (2. faz)** — playlist son 6 ayda ne kadar değişti · hangi sanatçılar
arttı · hangi dönemler bitti · en çok gelişen / en çok **donan** playlist.

### 6.1.1 Playlist sayfası — beş sekme

```
┌─ Overview ─┬─ Improve ─┬─ Discover ─┬─ History ─┐
```

| Sekme | İçerik |
|---|---|
| **Overview** | Playlist · Spotify · Story · Scene · DNA |
| **Improve** | ➕ yeni şarkılar · ➖ çıkarılacaklar · ✏️ isim · 📝 açıklama |
| **Discover** | Bu playlist için yeni şarkılar |
| **History** | Bu playlist nasıl değişti? |

### 6.2 Düşük sürtünme kuralı

- Her ekranda **tek birincil eylem**
- Çip paneli: tek dokunuş = seç, uzun dokunuş = mihenk taşı işaretle
- Serbest metin **her zaman opsiyonel**, hiçbir akışı bloklamaz
- Klavye: `1-9` çip seçimi, `Enter` sonraki, `Esc` atla

### 6.3 Faz kilidi

Beta bayrağı: yalnız `holocraftai@gmail.com`. Diğer kullanıcılar `/rosetta` → 404.
⚠ Kilit **kaynak-farkındalıklı** olmalı (bkz. memory: faz-kilidi-kaynak-farkindalikli-olmali)
— sayfaya değil, **veriye** bakan bir kontrol; API rotaları da aynı kontrolü yapar.

---

## 7. Uygulama sırası (v1 → v3, project rules §2)

**v1 — çalışan en küçük hâl** ✅ 2026-08-03
- [x] 0196 şema (4 tablo + RLS + izinler), idempotent doğrulandı
- [x] TS tipleri + çip sözlüğü
- [x] `/rosetta` sayfası (okuma: sınıf dağılımı, çip sözlüğü, 39 anayasa listesi)

**v2 — bekçi devrede** ✅ 2026-08-03
- [x] 0197 imza çıkarıcı + `rosetta_gate` (+ 0198 fix: 42702 ambiguous)
- [x] `/api/rosetta/gate` · `/api/rosetta/annotate` · `/api/rosetta/constitution`
- [x] 0201 etiketleme adayları (gürültü filtreli)
- [x] 0202 sanatçı + playlist adayları
- [x] Etiketleme sekmesi — client akışı (çip basma UI)

**v3 — genişletme motoru** ✅ 2026-08-03
- [x] 0199 taslak üretici + 0200 fix (sınıflandırma iki hata düzeltildi)
- [x] `rosetta_suggest` — canlı doğrulandı
- [x] Anayasalar sekmesi düzenleme UI (39 kart, form)
- [x] "listeyi büyüt" akışı (öneri listesi; Spotify'a YAZMAZ — kasıtlı)

**v4 — kullanım turu sonrası düzeltme** ✅ 2026-08-03 (0203)

Efendim gerçekten kullandı; sistem bunun üzerine düzeldi. Ölçüm önce yapıldı:

- [x] **Mevsim tek kaynağa indi.** İki kaynak vardı ve ölçüldü — *gerçekten
      çakıştılar* (bir şarkıda çip `kis+sonbahar`, sütun `sonbahar`). Çip
      silindi, `annotation.season` tek otorite
- [x] **6 facet → 4** — Renk+Mekân → Atmosfer (ikisi de "hangi sahnede
      geçiyor"u soruyordu), `nostalji` teknikten duyguya
- [x] **Mihenk taşı büyük butona** — ölçüldü: 4 şarkının hiçbirinde işaretli
      değildi, yani 10,25 çip/şarkı girilmesine rağmen motora hiçbir şey
      geçmiyordu
- [x] **Klavye kısayolları** (Enter/Esc/A/1-9/←→), yazma alanlarında devre dışı
- [x] **Çip uyarısı** (>5) — engellemez, söyler
- [x] **Özel çip** — `rosetta_add_custom_tag` + `/api/rosetta/tag`;
      `tag_key` normalizasyonu YALNIZ DB'de (iki yerde olsa aynı çip iki
      anahtarla bölünür, imza da bölünür)
- [x] **İmza donması hatası** — mihenk taşı *kaldırılınca* imza tazelenmiyordu;
      motor var olmayan örnekten öğrenmeye devam ediyordu. Eski+yeni çiplerin
      birleşimi tazeleniyor, canlıda sınandı (`anchor_count` 1 → 0)

**Doğrulama (2026-08-03, 0203 sonrası):** `type-check` temiz · Rosetta lint
sıfır · `test` 405/405 · `build` OK (`/api/rosetta/tag` rotada) · canlı sınama
5 senaryo geçti, test verisi silindi.

- [x] **Manifesto sekmesi** — `/api/rosetta/manifesto` + `ManifestoEditor`.
      Global `hard_filters` artık arayüzden kurulabiliyor. Canlı sınandı:
      `{"type":"genre","value":"metalcore"}` → bekçi `rejected`, `score: 0`,
      gerekçe `Kirmizi cizgi: tur "metalcore"` (skor HİÇ hesaplanmadı)

**v5 — açık işlerin kapatılması + müfettiş denetimi** ✅ 2026-08-03 (0204)

- [x] **`era_bias` motora bağlandı.** Ölçüldü: `release_year` %86,7 dolu
      (27.440/31.648, 1931-2026). **EĞİLİM olarak** uygulandı — skoru 0.75
      çarpar, sıfırlamaz. "1990 sonrasını severim" diyen biri 1989 yapımı bir
      başyapıtı sessizce kaybetmemeli; sert sınır isteyen `year_before`/
      `year_after` kırmızı çizgisini kullanır. **Yılı bilinmeyen şarkı
      cezalandırılmaz** — eksik veri, tercihe aykırılık kanıtı değildir
- [x] **`vocal_pref` KALDIRILDI** (tipten de). Ölçüldü: `gender` kolonu yalnız
      `social_profiles`'ta ve o *kullanıcıların* cinsiyeti — şarkıcıların değil.
      Sanatçı vokal cinsiyeti verisi yok. Olmayan veriyi tipte tutmak ileride
      birini "var" sanmaya iter
- [x] **Kırmızı çizgi artık KAYNAĞINI söylüyor** — `(global manifesto)` /
      `(bu listeye özel)` + `red_line_source` alanı. Kullanıcı 39 listeden
      birinde ret görünce sınırı doğru yerde arasın

**Müfettiş denetimi (`rosso-frontend`, Dashboard katmanı) — 7 sapma düzeltildi:**

- [x] ⛔ **Focus ring yalnız form alanlarındaydı** — çipler, sekmeler, butonlar
      klavyeyle gezilince görünmüyordu. Tam da klavye kısayolu eklenen sayfada
- [x] ⛔ **5 sekme dar ekranda sayfayı yatay kaydırıyordu** — şerit kendi
      içinde kaydırılır oldu (`overflow-x` + `flex-shrink: 0`)
- [x] ⛔ **Özel çip hatası SESSİZDİ** — istek başarısızsa `return`; kullanıcı
      "Ekle"ye basıp hiçbir şey olmadığını görüyordu. Ağ hatası da yakalanmıyordu
- [x] ⚠ `.warn` accent kullanıyordu → `--color-warning` (design §3.1: mor
      "buradasın" der, uyarı demez — aynı hata playlist kartlarında yapılmıştı)
- [x] ⚠ Kaydetme durumları `role="status"` taşımıyordu (4 yer)
- [x] ⚠ Sayılar `tr-TR` ayracı almıyordu (§3.5) — 5 yer
- [x] ⚠ Sekmelerde `aria-current="page"` vardı → `aria-pressed` (sayfa
      bağlantısı değil, görünüm değiştirici)
- [x] `prefers-reduced-motion` yeni `.anchorButton`/`.editorHeader`'ı kapsamıyordu
- [x] Dar ekran (≤480px): select tam genişlik, kısayol ipuçları gizli

**Geçen denetim maddeleri:** hardcoded hex YOK · 8pt (kalan px'ler hairline/
optik) · her yöne glow YOK · uppercase YOK · 3 eşit kart YOK (Bento 7+5) ·
loading/empty/error her panelde · ops-teal sızması YOK · Bodoni/Archivo YOK.

**Güvenlik (§4.5):** 11 Rosetta fonksiyonunun tamamı `security definer` +
`search_path=public` pinli, izinler `{postgres, authenticated, service_role}`.
`audit_secdef_anon_exec()` **boş döndü** — anon'a açık fonksiyon yok.

**Doğrulama (0204 sonrası):** `type-check` temiz · Rosetta lint sıfır ·
`test` 405/405 · `build` OK (5 API rotası) · canlı sınama **5 senaryo**:
global çizgi kaynağı · era dışı (86→65) · era içi (düşüm yok) · yılı bilinmeyen
(cezalandırılmadı) · özel çip normalizasyon. Test verisi silindi, sınamada
ezilen `Benimle Kayboldun` anayasası 0200 mantığıyla geri kuruldu.

**Kalan (bende değil):**
- [ ] Görsel doğrulama — project rules §5.2: tarayıcıyı göremem, Efendim'in ekran
      görüntüsü gerekir

---

## 8. Açık kararlar

1. **Etiket sözlüğü genişletilebilir mi?** v1'de sistem çipleri sabit; kullanıcı çipi v3.
2. **Bekçi Spotify'a yazar mı?** v1-v3 **HAYIR** — yalnız öneri gösterir.
   Yazma ayrı bir onay adımı gerektirir (mood/create-playlist dersi: dış dünyaya
   bayat/otomatik yazma yok).
3. **Cron gerekir mi?** İmza yeniden hesabı ucuz ve nadir → v1-v3'te **cron yok**,
   annotation değişince tetiklenir.

4. **⚠ BİLİNEN ZAYIFLIK — tek etiketli anayasa gevşek kalıyor.**
   Canlı ölçüm (2026-08-03, `Blues`): tek `seeking` etiketiyle kurulan anayasada
   Türkçe alternatif parçalar (Madrigal, Mavi Gri, 163) 43-45 skor topluyor ve
   `weak` çıkıyor — çünkü "kirli gitar" imzasında `alternatif` ağırlığı %39.

   Bu bir **tasarım kusuru değil, girdi yetersizliği.** Motor doğru çalışıyor;
   imza az örnekten çıktığı için geniş kalıyor. Çözüm iki yönlü:
   (a) playlist başına 2-3 `seeking` etiketi, (b) etiket başına 5+ mihenk taşı.

   **Durum (2026-08-03):** Etiketleme sekmesi yazıldı ve mihenk taşı büyük
   butona çevrildi, yani araç hazır. Zayıflık **kapanmadı** çünkü kapanması
   koda değil kullanıma bağlı: canlıda hâlâ `imzalı çip = 0`. Efendim birkaç
   şarkıyı mihenk taşı yaptıkça daralacak. Bunu "çözüldü" saymak, ölçülmemiş
   bir iyileşmeyi kaydetmek olurdu.
