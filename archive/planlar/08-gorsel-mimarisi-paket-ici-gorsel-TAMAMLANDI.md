# 08 — Görsel Mimarisi: Görsel Paketin Alanıdır

> **Durum:** 🟢 **v1–v4 UYGULANDI** (2026-08-05) · Kat-1 kuyruğu kuruldu (§5.6)
> **Tek açık madde:** 61 eksik görselin dolumu — Spotify cezası (5 Ağu 23:04)
> bitince runner bir kez elle koşturulacak. Kod ve kuyruk hazır.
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

- [x] Migration: `build_user_period_pkg` `CREATE OR REPLACE`
      (§4 fonksiyon kuralları: `SET search_path = public`, `GRANT EXECUTE`)
- [x] `top_tracks` → `track_id` üzerinden `tracks.image_url` JOIN
- [x] `top_artists` → `artist_name` üzerinden `artists.image_url` JOIN
- [x] Uyguladıktan sonra **canlı sorguyla ölç**: payload'da alan var mı, dolu mu

**5.2 Web: Dashboard'u `src` yoluna geçir**

- [x] `getTopTracks` / `getTopArtists` dönüş tipine `imageUrl` ekle
- [x] Dashboard bileşenlerinde `<CoverArt src={...}>` geç
- [x] Sonuç: Dashboard kapakları **istek atmadan** anında boyanır

**5.3 Mobil: aynı alanı oku**

- [x] `apps/mobile/src/lib/packages.ts` → `PeriodTopTrack`/`PeriodTopArtist`
      tiplerine `image_url` ekle (şu an tipte yok, yorum da bunu söylüyor)
- [x] `HomeScreen` → `CoverArt url={t.image_url}` geç

### v2 — Son dinlenenler kendi görselini çeksin

- [x] `spotify_recently_played` cron'u: çektiği şarkıların `image_url`'i boşsa
      **aynı turda** doldur (zaten Spotify yanıtında `album.images` geliyor —
      **ek istek gerekmez**, yanıt zaten elde)
- [x] Ölçüm: tur sonrası son 20 şarkının doluluk oranı

⚠ Bu, ek Spotify isteği **getirmez**: `/me/player/recently-played` yanıtı
albüm görselini zaten içeriyor. Şu an atılıp sonra kör dolguyla tekrar
isteniyor — israf buradaydı.

### v3 — Kör dolguyu kaldır

- [x] `cover_backfill` cron servisi durdurulur (Efendim panelden siler)
- [x] `artist_image_backfill` cron servisi durdurulur
- [x] Kod dosyaları **silinmez**, `worker/app/cron/` altında kalır —
      ileride elle tek seferlik çalıştırma gerekebilir
- [x] ~~`RAILWAY.md`'den ilgili bölümler çıkarılır~~ → **böyle bir dosya yok**
      (2026-08-05 ölçümü). Kör dolgunun geçtiği tek kalıcı belge
      `reference/teknik-mimari-referansi.md` idi; oradaki
      `cover_backfill_runner` referansı kaldırıldı.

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

**Kurulacak** *(bu liste v4'te uygulandı — §v4'teki "Kurulan" bölümü sonucu
anlatır; aşağısı planlandığı andaki hâlidir, tarihsel kayıt):*

- [x] **Tek merkezî geçit** — `worker/app/services/api_gate.py`, 5 nokta bağlandı
- [x] ~~**Gerçek limit takibi** — yanıt başlıklarından kalan kota~~
      ⚠ **UYGULANAMAZ:** `X-RateLimit-Remaining` başlığı **YOK** (ölçüldü).
      Yerine kendi sayacımız kuruldu (migration 0215/0216).
- [x] **Hiyerarşi + limit** — CRITICAL %0 · HIGH %10 · NORMAL %25 · LOW %60
- [x] **Admin görünürlüğü** — cooldown paneli + `/admin/platform-sync`
      tam cron envanteri (2026-08-06, plan 00 v2)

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

## 5.6 KAT-1 KUYRUĞU — planın açık kalan deliği (2026-08-05 gece)

### Bulunan boşluk

Plan kör dolguyu kaldırdı (§v3) ama **yerine Kat-1 dolumunu koymadı**. §4'teki
hiyerarşi "paket içeriği paket üretilirken aynı turda doldurulur" diyor; kod
tarafında bunu yapan hiçbir şey yoktu. Sonuç: paket eksik görselle üretiliyor,
kimse doldurmuyor, boşluk kalıcılaşıyor.

**Ölçüm (2026-08-05 gece, 3 kullanıcı):**

| | track dolu | sanatçı dolu |
|---|---|---|
| Kullanıcı 1 | 50/50 (%100) | 49/50 (%98) |
| Kullanıcı 2 | 39/50 (%78) | 44/50 (%88) |
| Kullanıcı 3 | 38/50 (%76) | 43/50 (%86) |

Eksiklerin **hepsinin `spotify_id`'si var** — yani çekilebilir durumdalar,
sadece kimse çekmiyordu. `cover_backfill` cron'u **4 Ağustos'tan beri hiç iş
üretmedi** (son 8 turun tamamı `blocked`).

### Çözüm — kuyruk daraltıldı, runner korundu

Yeni runner yazmadım; mevcut runner'ların **aday kaynağını** değiştirdim.
Migration **0221** iki RPC ekliyor ve bunlar eski RPC'lerle **birebir aynı
dönüş şeklini** koruyor (`{id, spotify_id}` · `{id, name, bridge_track_spotify_id}`),
böylece runner mantığı — 250ms geçit, `is_blocked` kapısı, 429'da durma,
zaman bütçesi — hiç değişmeden çalışıyor.

```
kör kuyruk    : 25.948 track  → günlerce dolaşır, ceza yer, bitmez
Kat-1 kuyruğu :     49 track  → tek turda biter (~13 sn)
                   + 12 sanatçı (hepsinin köprü şarkısı var)
```

**425 kat** daha küçük kuyruk. Kör kuyruk RPC'leri **silinmedi** — elle tek
seferlik dolum için `candidates_rpc` parametresiyle hâlâ çağrılabilir.

**Koruma testleri (3 yeni, worker 651 → 654):** varsayılanın Kat-1 olduğunu
doğruluyor. Gerekçe: iki kuyruk aynı şekli döndürdüğü için varsayılanın
sessizce kör kuyruğa dönmesi **hiçbir testi kırmazdı**. Testi kasten bozarak
sınadım — gerilemede kırılıyor, düzeltince geçiyor.

### ✅ Dolum KOŞTU — 2026-08-06 03:06

Ceza (`katalog_dolum_429`, 5 Ağu 23:04) bitince tur otomatik koştu. §4.2 kapısı
beklerken **doğru davrandı**: her denemede "BLOKLU — N dk kaldı" deyip hiç
istek atmadı, kotayı korudu.

```
track aday: 49  ->  yazilan: 49
sanatci aday: 12 -> yazilan: 12
KALAN -> track: 0 · sanatci: 0
```

Paketler yeniden üretildi (`build_user_period_pkg` × 3 kullanıcı):

| | önce | sonra |
|---|---|---|
| Şarkı kapağı | %76–%100 | **150/150 = %100** |
| Sanatçı görseli | %86–%98 | **148/150 = %98,7** |

⚠ **Paket tazelemek ZORUNLU:** görseli `tracks`/`artists`'e yazmak yetmiyor —
paket JSON'u üretim anında donuyor. Dolumdan sonra paket yeniden üretilmezse
ekranda hiçbir şey değişmez. (Cron zaten günlük üretiyor; burada elle
tetiklendi ki sonuç aynı turda ölçülebilsin.)

⚠ Kalan 2 sanatçı (**Djo**, **Whales**) kuyrukta **değil**: `artists`
tablosunda karşılıkları yok, ad eşleşmesi tutmuyor. Kuyruk `artists` ile JOIN
yaptığı için bunlar hiç aday olmuyor — kapak dolumu sorunu değil, **katalog
eşleştirme** sorunu. Ayrı bir iş.

⚠ **Yeni ceza YOK:** 61 istek 250ms geçitle atıldı, 429 alınmadı.

---

## 6. Kabul kriterleri

- [x] `user_period_pkg.top_tracks[0]` içinde `image_url` var ve dolu —
      ölçüldü (3 kullanıcı, 50/50 alan mevcut)
- [x] Dashboard kapakları için `/api/images/…` isteği **atılmıyor** —
      `top-list.tsx` `src=` geçiyor, `CoverArt` `src` doluysa observer
      kurmuyor (`cover-art.tsx:194,200` — kod okundu)
- [x] Son dinlenenler turundan sonra o şarkıların `image_url`'i dolu (v2)
- [x] `cover_backfill` + `artist_image_backfill` durduruldu — ölçüldü:
      son tur **4 Ağustos 22:02**, son 8 turun tamamı `blocked`, hiç iş yok
- [x] `api_cooldowns`'da `cover_backfill_429` kaydı **yok** — tek kayıt
      `katalog_dolum_429` (benim ölçümümden, 5 Ağustos)
- [x] ✅ Paketlerdeki görsel doluluğu ≥ %95 — **HEDEF AŞILDI (2026-08-06 03:06)**
      Şarkı **150/150 = %100** · sanatçı **148/150 = %98,7**
      (öncesi: %76–%100 ve %86–%98). Kuyruk **0/0**. Bkz. §5.6.
- [x] `build` + `test` + `lint` + `type-check` temiz — worker **654/654**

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
