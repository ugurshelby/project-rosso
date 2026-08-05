# 08 — Görsel Mimarisi: Görsel Paketin Alanıdır

> **Durum:** 🟢 **v1+v2 UYGULANDI** (2026-08-05) · v3 servis silme Efendim'de
> **Kapsam:** paket üreten DB fonksiyonları · `spotify_recently_played` cron'u ·
> kör dolgu cron'larının kaldırılması
> **Kural dosyaları:** `docs/reference/kural-veritabani-islemleri.md` (migration
> + dış API) · `docs/reference/kural-frontend-akisi.md` (UI tarafı)

---

## 1. Efendim'in kararı (2026-08-05)

> *"Görsel zaten kullanıcının UI'da göreceği paketlerle ilişkili. Eğer o kısımda
> görsel varsa pakete dahil edilir, bu kadar basit."*
>
> *"Kör dolguyu direkt kaldırabiliriz. Servisi de silerim. Paketlerin içine
> görselleri almak yeterli, anlık görmeye bağlı çekme de zamanla bize yeter.
> Kör dolgu bize limit kaybettiriyor boşuna."*
>
> *"DB'de kayıtlı olması direkt gelmesi için yeterli."*

**Model:** Görsel ayrı bir "dolgu işi" değil, **paketin bir alanı**. Paket
üretilirken görseli de içine girer. Paket dışı kalan yerler (keşif yüzeyleri)
zaten kendi kendini dolduran lazy sistemle çözülür.

---

## 2. Sorun (ölçüldü — 2026-08-04/05)

| Ölçüm | Değer |
|---|---|
| `tracks` görsel doluluğu | **%17,6** (5.578 / 31.668) |
| `artists` görsel doluluğu | **%6** (370 / 6.187) |
| `cover_backfill` bloklu tur oranı | 7 günde **%25 → %71** |
| Günlük yazılan görsel | 596 → **461** (düşüyor) |
| Ceza durumu (ölçüm anı) | **aktif**, `cover_backfill_429` |

**Kök neden:** Kör dolgu cron'u 26.090 track'lik kuyrukta dolaşıyor, Spotify
cezası yiyor, cezayı tazeliyor. Bu sırada **paketlerdeki 49 kritik eksik**
bekliyor — hepsinin `spotify_id`'si var, yani ~13 saniyelik iş.

⚠ *Ölçüm tarihi 2026-08-04/05. Karar anında yeniden ölç (`docs/README.md`
«İnceleme belgesi»).*

---

## 3. Mevcut mimari — ne çalışıyor, ne çalışmıyor

### 3.1 Lazy sistem ZATEN kendi kendini dolduruyor ✅

`CoverArt` → `/api/images/track/{id}`:

```
DB'de tracks.image_url VAR  → anında döner, Spotify'a gidilmez
DB'de YOK                   → Spotify'dan çeker → UI'a döner
                            → arka planda Storage'a yükler + image_url günceller
                            → sonraki açılış DB'den gelir
```

Üstelik optimize: 40ms batch birleştirme (20 kapak = 1 istek) · modül-içi cache ·
Storage transform (111 KB → 2 KB, webp).

**Sonuç:** Kör dolgu bu sistemin yapacağı işi önden yapmaya çalışıyor — ama
kullanıcının hiç görmeyeceği içerik için kota harcayarak.

### 3.2 İki UI yolu var, fark büyük

| Yol | Nasıl | Hız |
|---|---|---|
| **`src` verilmiş** — Journey · Recap · Mood | Sunucu paketten hazır URL gönderir; observer kurulmaz, `loading=eager` | **Anında** |
| **`src` verilmemiş** — Dashboard · Taste · Playlist | Ekrana gir → istek at → bekle → boya | Şelale |

⚠ İkinci yolda görsel **DB'de olsa bile** en az bir HTTP gidiş-dönüş var.
"DB'de kayıtlı" yeterli değil; **paketin içinde gelmiş olması** gerekiyor.

**Not:** Pakete `image_url` eklemek ekstra gidiş-geliş DEĞİL — tam tersine,
bugün her kapak için atılan `/api/images/…` isteklerini **tamamen kaldırır**.
Sunucu paketi zaten okuyor; alan eklenince istek sayısı artmaz, sıfırlanır.

### 3.3 Paketler tutarsız ⚠

| Paket | `image_url` | Beslediği ekran |
|---|---|---|
| `journey_year_pkg.covers` | ✅ var | Journey — hazır |
| `mood_pkg` | ✅ var | Mood — hazır |
| **`user_period_pkg.top_tracks`** | ❌ **YOK** | Dashboard "en çok dinlenen" |
| **`user_period_pkg.top_artists`** | ❌ **YOK** | Dashboard sanatçılar |
| `user_taste_pkg.genres` | — | Taste: tür/saat verisi, **görsel istemiyor** |

---

## 4. Öncelik hiyerarşisi (Efendim onayladı)

| Kat | Ne | Ne zaman çekilir |
|---|---|---|
| **1** | Paket içeriği (period · journey · mood · recap) | Paket üretilirken **aynı turda** |
| **2** | Son dinlenenler | `spotify_recently_played` turunda, **aynı anda** |
| **3** | Playlist içerikleri | Playlist refresh'le birlikte (%96,7 zaten dolu) |
| **4** | Keşif yüzeyleri (artist/track detay, geçmiş) | **Lazy — istendiğinde** |
| **5** | ~~Genel kör dolgu~~ | ❌ **KALDIRILIYOR** |

**Kat 4 gerekçesi (Efendim'in örneği):** Kullanıcı playlist'ten bir sanatçıya
tıklar, sanatçının en çok dinlenen 10 şarkısını görür; bazıları hiçbir pakette
yok. O an lazy ile çekilir, placeholder gösterilir, DB'ye yazılır. Sonraki
açılışta hazırdır. Öngörülemeyen içeriği önceden çekmek kotayı boşa harcar.

---

## 5. Yapılacaklar

### v1 — Paketlere görsel alanı (asıl iş)

**5.1 `build_user_period_pkg` — `image_url` ekle**

`top_tracks` ve `top_artists` JSON nesnelerine `image_url` alanı girer.
Kaynak: `tracks.image_url` / `artists.image_url` (JOIN).

- [ ] Migration: `build_user_period_pkg` `CREATE OR REPLACE`
      (§4 fonksiyon kuralları: `SET search_path = public`, `GRANT EXECUTE`)
- [ ] `top_tracks` → `track_id` üzerinden `tracks.image_url` JOIN
- [ ] `top_artists` → `artist_name` üzerinden `artists.image_url` JOIN
- [ ] Uyguladıktan sonra **canlı sorguyla ölç**: payload'da alan var mı, dolu mu

**5.2 Web: Dashboard'u `src` yoluna geçir**

- [ ] `getTopTracks` / `getTopArtists` dönüş tipine `imageUrl` ekle
- [ ] Dashboard bileşenlerinde `<CoverArt src={...}>` geç
- [ ] Sonuç: Dashboard kapakları **istek atmadan** anında boyanır

**5.3 Mobil: aynı alanı oku**

- [ ] `apps/mobile/src/lib/packages.ts` → `PeriodTopTrack`/`PeriodTopArtist`
      tiplerine `image_url` ekle (şu an tipte yok, yorum da bunu söylüyor)
- [ ] `HomeScreen` → `CoverArt url={t.image_url}` geç

### v2 — Son dinlenenler kendi görselini çeksin

- [ ] `spotify_recently_played` cron'u: çektiği şarkıların `image_url`'i boşsa
      **aynı turda** doldur (zaten Spotify yanıtında `album.images` geliyor —
      **ek istek gerekmez**, yanıt zaten elde)
- [ ] Ölçüm: tur sonrası son 20 şarkının doluluk oranı

⚠ Bu, ek Spotify isteği **getirmez**: `/me/player/recently-played` yanıtı
albüm görselini zaten içeriyor. Şu an atılıp sonra kör dolguyla tekrar
isteniyor — israf buradaydı.

### v3 — Kör dolguyu kaldır

- [ ] `cover_backfill` cron servisi durdurulur (Efendim panelden siler)
- [ ] `artist_image_backfill` cron servisi durdurulur
- [ ] Kod dosyaları **silinmez**, `worker/app/cron/` altında kalır —
      ileride elle tek seferlik çalıştırma gerekebilir
- [ ] `RAILWAY.md`'den ilgili bölümler çıkarılır

⚠ **Silmeden önce ölç:** kaldırıldıktan sonra 1 hafta boyunca paketlerdeki
doluluk düşüyor mu? Düşmüyorsa karar doğrulanmış olur.

### v4 — 🔑 "railway limit takibi sistemi" ✅ **UYGULANDI (2026-08-05)**

> Anahtar söz verildi, sistem kuruldu. Ayrıntı: `logs/2026-08-05.md`.
>
> **Amaç:** *"Hiç ceza yemeyeceğiz çünkü sistem her zaman hiyerarşiye uygun,
> limitten haberdar ve limit sınırına uygun çalışacak."*

**⚠ İLK ÖLÇÜM PLANIN VARSAYIMINI ÇÜRÜTTÜ:** `X-RateLimit-Remaining` diye bir
başlık **YOK** (canlı ölçüm, tüm başlıklar döküldü). "Başlıktan kalan limiti
oku" maddesi uygulanamaz — **kendi sayacımızı** kurduk.

**Ceza yiye yiye ölçüldü (Efendim'in kararı):**

| # | Bulgu |
|---|---|
| 1 | Sınır **HIZ DEĞİL** — 20 istek/sn'de bile 200 istek ceza almadı |
| 2 | Sınır **HACİM** — 4 istek/sn'de **398 istekte** 429 |
| 3 | Ceza **85.898 sn = 23,86 SAAT** — bir kez çarpınca gün bitiyor |
| 4 | Ceza **uç bazlı** — `search` çalışırken `tracks` 429 |
| 5 | Ceza **sabit bitişe sayar** — istek atmak uzatmıyor (önceki tezim yanlıştı) |

**Kurulan:**
- Migration **0215** (`api_budgets` + 3 RPC) · **0216** (forward-fix: iade
  `used`'i eksiye düşürüyordu, canlı sınamada yakalandı)
- `worker/app/services/api_gate.py` — üç kapılı merkezî geçit
- 5 nokta bağlandı; 2 ayrı havuz (`spotify_recently_played`, `nightly_sync`)
  kaldırıldı — biri ceza yerken diğeri istek atmaya devam ediyordu
- Hiyerarşi: CRITICAL %0 · HIGH %10 · NORMAL %25 · LOW %60
- Testler **651/651** (+12; `test_api_gate.py` geçidin kendi kanıtı)

**Kalan:** admin görünürlüğü (`budget_status` panelde) — ayrı tur.

---

<details><summary>Uygulama öncesi plan notları (tarihsel)</summary>

**Ölçülen sorun 1 — üç iş cooldown'a hiç uymuyor** (2026-08-05 taraması):

| Dosya | Provider | Durum |
|---|---|---|
| `catalog_backfill` | `spotify` | ✅ (bilinçli durdurulmuş) |
| `recently_played_runner` | `spotify_recently_played` | ✅ **ayrı havuz** |
| `isrc_backfill` · `genre_runner` · `small_artist_backfill` | `deezer` | ✅ |
| **`playlist_refresh_runner`** | — | ❌ **hiç yok** (12 saatte bir koşar) |
| **`auto_playlist_generator`** | — | ❌ **hiç yok** |
| **`sync/strategy.py`** | — | ❌ **hiç yok** |

⚠ `recently_played` AYRI havuz kullanıyor — bilinçli olabilir (kullanıcı
token'ı vs. app Client Credentials farklı kotalar) ama şu an **iki havuz
birbirinden habersiz**: biri ceza yerken diğeri istek atmaya devam eder.

**Ölçülen sorun 2 — kalan limit bilinmiyor:** sistem 429'u *yedikten sonra*
öğreniyor. Limit yönetimi değil, **çarpma-sonrası fren**.

**Kurulacak:**

- [ ] **Tek merkezî geçit** — Spotify'a istek atan HER yol aynı kapıdan geçer
      (üç korumasız dosya dahil); iki havuz tek mantıkta birleşir
- [ ] **Gerçek limit takibi** — yanıt başlıklarından kalan kota DB'ye yazılır,
      işler "kalan bütçe" bilerek çalışır
- [ ] **Hiyerarşi + limit** — kota azaldıkça yalnız üst kat çalışır
      (paket içeriği → son dinlenenler → playlist), alt kat bekler
- [ ] **Admin görünürlüğü** — kalan limit + cooldown durumu panelde

⚠ **İşe başlarken İLK adım:** Spotify'ın `X-RateLimit-Remaining` başlığını
gerçekten gönderip göndermediğini **tek istekle ölç.** Ölçmeden "gönderiyor"
varsaymak, ölçülmemiş bir iddiayı kurala çevirmek olur — ve tüm sistem o
varsayımın üstüne kurulur.

> ✅ **Bu uyarı işe yaradı:** ilk ölçüm başlığın var olmadığını gösterdi ve
> tasarım daha kod yazılmadan değişti. Ölçmeden başlasaydık, sistemin tamamı
> olmayan bir başlığı okumak üzere kurulmuş olurdu.

</details>

---

## 5.5 UYGULAMA KAYDI (2026-08-05)

### v1 — Paketlere görsel ✅

| İş | Dosya | Not |
|---|---|---|
| Migration | `supabase/migrations/0214_period_pkg_gorsel_alani.sql` | Canlıya uygulandı **ve diske yazıldı** |
| Paket okuyucu | `src/lib/analytics/engine.ts` | ⚠ Tip eklemek yetmedi — okuyucu alanı **atıyordu**, `map()` içine de eklendi |
| Ara katman | `dashboard/listenings-content.tsx` | Kendi `TrackItem` tipi vardı, sözleşme eksik kalmasın diye alan eklendi |
| UI | `components/recap/top-list.tsx` | Her iki `CoverArt`'a `src` + `fallbackTitle` |
| Son Dinlenenler | `dashboard/page.tsx` | `src={play.image_url}` |
| Mobil | `apps/mobile/src/lib/packages.ts` + `HomeScreen.tsx` | Eski "paket görsel taşımıyor" yorumu düzeltildi |

**Canlı ölçüm (migration sonrası):** `top_tracks` %78 · `top_artists` %88 dolu.
3 kullanıcının paketi de tazelendi. Boş kalanlar `src=null` → lazy yola düşer.

### v2 — Son dinlenenler kendi kapağını yazar ✅

- `worker/app/services/spotify_recently_played.py` → `_largest_image()` +
  `image_url` alanı okunuyor
- `worker/app/pipeline/recently_played_runner.py` → iki yazma dalı:
  yeni track INSERT'inde ve mevcut track UPDATE'inde
  (`.is_("image_url","null")` — mevcut kapağı **ezmez**)
- **5 test eklendi** (`test_spotify_recently_played.py`): kapak okunuyor mu ·
  en büyük görsel seçiliyor mu · album yoksa çökmüyor mu · bozuk `images`
  alanı çökertmiyor mu

⚠ Test yazarken bir tuzak yakalandı: `_item(images=None)` `album` anahtarını
hiç eklemiyordu, yani "album yok" testini tekrarlıyordu. `album.images`
bozukluğu ayrı senaryo — testi elle kurup ayırdım.

### Doğrulama

worker **639/639** (635 → 639) · kök type-check temiz · lint **0 hata** ·
dokunduğum alanlarda **76/76** · build başarılı.

⚠ Kök test paketinde **1 kırık test var: `like-track.test.ts`** — bana ait
DEĞİL. Başka bir oturum `like-track.ts`'e `scope_missing` durumu eklemiş,
testi henüz güncellememiş (`git diff` ile doğrulandı). Dokunmadım.

## 6. Kabul kriterleri

- [ ] `user_period_pkg.top_tracks[0]` içinde `image_url` var ve dolu
- [ ] Dashboard kapakları için `/api/images/…` isteği **atılmıyor** (ağ sekmesi)
- [ ] Son dinlenenler turundan sonra o şarkıların `image_url`'i dolu
- [ ] `cover_backfill` + `artist_image_backfill` durduruldu
- [ ] 1 hafta sonra: `api_cooldowns`'da `cover_backfill_429` kaydı **yok**
- [ ] Paketlerdeki görsel doluluğu ≥ %95 (ölçüm anı: period %? · journey %89,8)
- [ ] `build` + `test` + `lint` + `type-check` temiz (sıfır regresyon)

---

## 7. Riskler

| Risk | Önlem |
|---|---|
| Paket payload'ı büyür | Görsel URL'i ~100 bayt × 50 şarkı = ~5 KB. Paket zaten JSONB; ölçülecek ama sorun beklenmiyor |
| Paket üretilirken görsel DB'de yoksa `null` gelir | Sorun değil — UI `src=null` görürse eski lazy yola düşer (mevcut davranış korunur) |
| Kör dolgu kalkınca bazı ekranlar boşalır | Kat 4 lazy sistemi zaten dolduruyor; 1 hafta ölçümle doğrulanacak |
| Eski paketler alansız kalır | Cron bir sonraki turda üzerine yazar (günlük). Acil ise `force=True` ile tetiklenir |

---

## 8. Bu planın DIŞINDA bıraktıklarım

- **Railway servis birleştirme (21 → 5):** Efendim'in kararı: *"sistem
  çalışıyorsa servis sayısının önemi yok, kritik durum olmadıkça silmeye gerek
  yok."* Yalnız kör dolgu servisleri kaldırılıyor — o da limit kaybettirdiği
  için, sayı azaltmak için değil.
- **`user_taste_pkg`'ye görsel:** tür/saat verisi taşıyor, görsel istemiyor.
