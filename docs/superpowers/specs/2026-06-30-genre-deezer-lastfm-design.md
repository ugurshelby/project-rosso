# Genre Enrichment — Deezer + Last.fm (Spotify'ı Bırak)

> Tasarım tarihi: 2026-06-30 · Branch: `feature/phase-5`
> Bağlam: İlk gerçek ZIP başarıyla işlendikten sonra (122.996 play_event, 11.227
> track) enrichment Spotify `/tracks/{id}` ile artist ID toplamaya çalıştı ve
> **23 saatlik 429 duvarına** çarptı (`Retry-After=83359s`). Spotify Dev Mode
> kotası genre için kullanılamaz. Çözüm: kotasız, ISRC'siz, artist+title ile
> çalışan Deezer + Last.fm.
> Onay: Efendim, tasarımı bölüm bölüm onayladı.

---

## 1. Amaç & Kök Neden

11.227 track'in tür (genre) bilgisini güvenilir biçimde doldurmak. Spotify Dev
Mode kotası (23 saat 429) bunu imkânsız kılıyor. İronik olarak bugün eklenen
enrichment "Aşama A" (Spotify artist ID toplama) bu kota yüzünden işe yaramaz —
kaldırılacak. Genre artık **artist + title** ile (elimizde zaten var) iki
kotasız kaynaktan gelecek.

**Kanıt (canlı API testleri, 2026-06-30):**
- Deezer `/search` (artist+title, ISRC yok): track 10/10 bulundu. Album genre
  5/10 (yabancıda güçlü: Pop/Rap/Alternatif; TR albümlerde sık boş).
- Last.fm `track/artist.getTopTags`: Deezer'ın boş bıraktığı 5 zor TR sanatçının
  5/5'inde zengin etiket (arabesk, Turkish Rap, türk sanat müziği, ...).
- İkisi birleşince TR + yabancı coverage çözülüyor. İkisi de API-key (Last.fm)
  veya keysiz (Deezer), kotasız/hızlı.

**Tarihsel not:** Bu mimari 2026-06-24'te araştırılmış (`[[genre-enrichment-research]]`)
ama ISRC'ye dayanıyordu; 2026-06-29 worker yeniden-kurgusunda "Spotify tek kaynak"
diye basitleştirilmişti. Bu spec, ISRC olmadan (artist+title) güncellenmiş halidir.

## 2. Mimari & Veri Akışı

`genre_runner.run_one_genre_batch` yeniden kurgulanır:

```
enrichment cron (her 15 dk):
  1. cooldown.is_blocked('deezer')? VE is_blocked('lastfm')? → ikisi de bloklu ise ÇIK
  2. tracks WHERE genres IS NULL AND artists IS NOT NULL, ORDER BY created_at, LIMIT 50
  3. her track için (artist = artists[0], title):
       a. Deezer:  get_deezer_genres(artist, title)  → album.genres listesi
       b. Last.fm: get_lastfm_tags(artist, title)    → track→artist top tags
       c. normalize_genres(deezer + lastfm)          → kanonik union
  4. tracks.genres = kanonik liste yaz (boşsa NULL bırak → sonraki cron tekrar dener)
  5. genres IS NULL track kalmadıysa export_jobs.genre_pending=false (mevcut mantık korunur)
```

**Spotify çıkışı:** `collect_artist_ids` (Aşama A) ve Spotify importları
`genre_runner`'dan kaldırılır. `spotify_artist_ids` kolonu DB'de durur (ileride
gerekebilir) ama doldurulmaz. `spotify_artist.py`/`spotify_lookup.py` dosyaları
silinmez (export/diğer yerlerde referans riski — YAGNI, kapsam dışı).

## 3. Modül Yapısı

```
worker/app/services/
├── deezer_genre.py     → YENİ: get_deezer_genres(artist, title, http) -> list[str]
│                           /search (artist+title) → album_id → /album → album.genres
├── lastfm_genre.py     → YENİ: get_lastfm_tags(artist, title, api_key, http) -> list[str]
│                           track.getTopTags → boşsa artist.getTopTags
└── genre_normalize.py  → YENİ: normalize_genres(raw: list[str]) -> list[str]
```

Hepsi saf fonksiyon (mevcut `spotify_artist.py` kalıbı): http client enjekte
edilir, DB bilmez, test edilebilir. DB yazımı `genre_runner` orkestrasyonunda.

## 4. Normalize Sözlüğü (`genre_normalize.py`)

**Kanonik türler** (sabit küme, ~20):
`pop, hip-hop, rock, elektronik, r&b, jazz, klasik, arabesk, türk sanat müziği,
türk halk müziği, alternatif, metal, indie, folk, reggae, latin, soul, country,
anadolu rock, rap` (rap→hip-hop alias).

**Eşleme (`_GENRE_MAP`, lowercase alias → kanonik):**
- `rap/hip hop`, `turkish rap`, `rap`, `hip-hop`, `hip hop` → `hip-hop`
- `türk sanat musikisi`, `tsm`, `turkish classical music` → `türk sanat müziği`
- `arabesk`, `damar` → `arabesk`
- `singer-songwriter`, `acoustic` → `folk`
- `alternatif`, `alternative` → `alternatif`
- `pop` → `pop`, `rock` → `rock`, `metal` → `metal`, ... (her kanonik kendine)

**Gürültü filtresi (atılır):** `all, baba, turkish, turkey, türkçe`, sanatçı
adları, tek harf/sayı, ve sözlükte karşılığı olmayan her etiket. **Yalnızca
kanonik türler yazılır** (recap tutarlılığı). Eşleşmeyen anlamlı etiket düşürülür.

**Davranış:**
```python
normalize_genres(["Rap/Hip Hop", "Turkish Rap", "All", "arabesk"])
  → ["hip-hop", "arabesk"]   # union, dedup, gürültü elenmiş, kanonik
```

Sözlük kod içinde sabit dict (migration yok); büyürse JSON'a taşınır (YAGNI).

## 5. Hata Yönetimi & Cooldown

- Deezer ve Last.fm **bağımsız**: biri patlasa/boş dönse diğeri çalışır
  (try/except, tek track hatası batch'i durdurmaz — `spotify_artist._fetch_each` kalıbı).
- 429 → ilgili provider'a `cooldown.set_cooldown` (mevcut servis; provider
  `'deezer'` / `'lastfm'`). `api_cooldowns.provider` serbest TEXT → migration yok.
- Track bulunamaz/genre boş → `genres` NULL kalır, sonraki cron tekrar dener
  (idempotent). Cache yok (YAGNI); `tracks.genres` zaten sonuç-cache'i gibi
  (dolu track yeniden sorgulanmaz). Çoğu track ilk turda dolacak; kalıcı
  bulunamayanların her tur yeniden denenmesi kabul edilir.
- İstek aralığı: Deezer ~0.1sn, Last.fm ~0.25sn (rate-limit dostu).

## 6. Test Stratejisi (TDD)

- **`genre_normalize`** (saf, gerçek API yok): alias eşleme, gürültü filtresi,
  union+dedup, boş giriş.
- **`deezer_genre` / `lastfm_genre`** (fake http): doğru URL/parse, boş/404 → `[]`,
  429 sinyali.
- **`genre_runner`** (fake client + fake kaynaklar): track'in genres'i normalize+
  birleşik yazılıyor; cooldown kapısı; `genre_pending` temizleme (mevcut C testleri korunur).
- Aşama A (`collect_artist_ids`) testleri kaldırılır. Tüm worker suite sıfır regresyon.

## 7. Migration Etkisi

**GEREKMEZ.** `tracks.genres` (TEXT[]) zaten var. `api_cooldowns.provider`
serbest TEXT. Yeni kolon/tablo/RPC yok. Spotify kolonu dokunulmadan durur.

## 8. Güvenlik & Sıfır Regresyon

- Worker `service_role`; yeni dış API çağrıları sunucudan (Railway), kullanıcı
  verisi dışarı sızmaz (yalnızca artist+title sorgulanır — zaten public katalog).
- Last.fm API key Railway env (`LAST_FM_API_KEY`); `.env.local`'de mevcut.
- Export akışı, parser'lar, RPC'ler **dokunulmaz** — yalnızca enrichment değişir.
- Idempotent: tüm yazımlar tekrar çalıştırılabilir.

## 9. Kapsam Dışı (YAGNI)

- `enrichment_cache` tablosu (tracks.genres yeterli).
- `spotify_artist.py` / `spotify_lookup.py` dosyalarını silme (referans riski).
- MusicBrainz 3. fallback (Deezer+Last.fm coverage testlerde yeterli; gerekirse sonra).
- Discogs / başka kaynak.
- Genre kaynağını UI'da gösterme / kullanıcıya seçtirme.

## 10. Dağıtım & Doğrulama

1. TDD ile modül modül commit.
2. Tam worker suite + push → Railway otomatik deploy.
3. Spotify cooldown'u (17:45'e dek) artık önemsiz — Deezer/Last.fm ayrı provider.
4. Canlı: enrichment cron turlarında `tracks.genres` dolmaya başlar; bir kaç tur
   sonra `with_genres` artar, en sonunda `genre_pending=false`. Railway log +
   `pipeline_runs` ile izlenir.
