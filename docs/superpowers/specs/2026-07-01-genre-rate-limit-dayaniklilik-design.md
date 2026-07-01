# Genre Pipeline Rate-Limit Dayanıklılığı (Tasarım)

**Tarih:** 2026-07-01
**Durum:** Onaylandı (Efendim)
**Kapsam:** worker/ genre enrichment pipeline — rate limit güvenliği

---

## 1. Amaç

Tam katalog (11.227 track) + cron 5 dk açılmadan önce genre pipeline'daki iki
rate-limit riskini gider:

1. **MusicBrainz 1 req/sn ihlali** — 8 paralel thread bağımsız `time.sleep(1.1)`
   yapıyor → efektif ~7 req/sn. MB kuralı ihlal (503, ısrar edilirse geçici IP-ban).
2. **429 → cooldown beslenmiyor** — `deezer_genre`/`lastfm_genre` `raise_for_status()`
   yapıyor, `build_track_genre_data` geniş `except` ile yutuyor → 429 sessizce
   kayboluyor, `set_cooldown` hiç çağrılmıyor. `is_blocked` kapısı var ama pasif.

## 2. Kanıt (kod incelemesi, 2026-07-01)

- `genre_runner.py:191` — `asyncio.Semaphore(_ASYNC_CONCURRENCY=8)`, her track
  ayrı thread'de `build_track_genre_data` → MB paralel.
- `musicbrainz_genre.py:28` — `_RATE_LIMIT_SLEEP=1.1`, ama thread-başına bağımsız.
- `cooldown.py` — `is_blocked`/`set_cooldown` altyapısı hazır; genre tarafında
  `set_cooldown` çağrısı YOK (grep ile doğrulandı).

## 3. Yük hesabı (cron 5 dk, mevcut batch 150)

| Kaynak | Track başı istek | 150 track | Limit | Durum |
|--------|-----------------|-----------|-------|-------|
| Deezer | ~2 | ~300 | ~50 req/sn | Rahat |
| Last.fm | 1-2 | ~225 | ~5 req/sn | Sınırda |
| MusicBrainz | ~2 | ~300 | **1 req/sn (katı)** | **İHLAL** |

## 4. Mimari

### Bileşen 1 — MusicBrainz global seri kilit

`musicbrainz_genre.py`'de **process-genelinde `threading.Lock` + son-istek zaman
damgası** (modül seviyesi). `_get` fonksiyonu:

1. Kilidi al.
2. Son istekten bu yana geçen süre < `_RATE_LIMIT_SLEEP` (1.1s) ise farkı bekle.
3. İsteği at, son-istek zaman damgasını güncelle.
4. Kilidi bırak.

Sonuç: 8 thread paralel çalışsa da MB çağrıları **tek sırada, ≥1.1s aralıkla**.
Deezer/Last.fm paralelliği DEĞİŞMEZ (yalnızca MB seri).

Mevcut `time.sleep(_RATE_LIMIT_SLEEP)` satırı kilit-tabanlı bekleme ile değişir.
Test'te `_RATE_LIMIT_SLEEP` 0'a çekilebilir (mevcut desen korunur).

**Batch küçültme:** MB seri olunca batch yavaşlar. `enrichment.py`'de
`batch_limit` **150 → 40**. 40 track × ~2 MB isteği × 1.1s ≈ **~90 sn** — cron
5 dk aralığının altında, batch'ler çakışmaz.

### Bileşen 2 — 429 → set_cooldown beslemesi

`build_track_genre_data`'daki her kaynak try/except'i `httpx.HTTPStatusError`
yakalar; **429 ise** o track için `(provider, retry_after)` sinyali biriktirir.
Sinyal, dönen genre_data'dan ayrı bir kanalla batch'e taşınır (fonksiyon dönüşü
genişletilir ya da toplayıcı yapı kullanılır — uygulama sırasında en temiz yol).

`run_one_genre_batch` batch sonrası:
- Herhangi bir track'te 429 alınan provider için `set_cooldown(client, provider,
  retry_after, reason)` çağırır. Retry-After header varsa cap'li (`MAX_COOLDOWN_S`)
  kullanır, yoksa **varsayılan 60 sn**.
- 429 alan track'ler `lookup_failed` YAZILMAZ (429 kalıcı hata değil) — sonraki
  turda tekrar denenir.

Bir sonraki cron `is_blocked` ile o kaynağı atlar (mekanizma zaten var,
`genre_runner.py:155-159`).

## 5. Veri akışı (değişen kısım)

```
build_track_genre_data:
  Deezer/Last.fm çağrısı → 429 (HTTPStatusError) → yakala
    → rate_limited sinyali: (provider, retry_after)
  MB çağrısı → global kilit ile ≥1.1s aralıkla seri
run_one_genre_batch:
  batch sonrası 429 sinyallerini topla
    → set_cooldown(provider, retry_after or 60)
    → 429 alan track'ler lookup_failed DEĞİL (tekrar denenecek)
```

## 6. Test stratejisi (TDD)

- **MB kilit:** ardışık iki `_get` çağrısı arasında ≥`_RATE_LIMIT_SLEEP` geçtiğini
  doğrula (monotonik saat mock / kilit davranışı).
- **429 yakalama:** `build_track_genre_data` 429'da rate-limited sinyali döndürür,
  o track için `lookup_failed` YAZMAZ.
- **set_cooldown çağrısı:** batch'te 429 olan provider için `set_cooldown`
  çağrıldığını doğrula (fake client).
- **Batch limit:** `enrichment.py` `batch_limit=40` (mevcut test varsa güncelle).
- **Regresyon:** mevcut 252 worker testi kırılmamalı.

## 7. Kapsam dışı (YAGNI)

- Exponential backoff retry katmanı (spotify_lookup'taki gibi) — genre için aşırı;
  cooldown + sonraki-cron retry yeterli.
- MB'yi koşullu yapma / kapatma — global kilit seçildi, MB üçüncü kaynak korunuyor.

## 8. Doğrulama

1. Worker test paketi (yeni testler + mevcut 252) yeşil.
2. Küçük canlı test: 40'lık bir batch elle çalıştır, MB isteklerinin ≥1.1s
   aralıkla gittiğini logdan doğrula, süre <2 dk.
3. Sonuç OK → tam katalog açma + cron 5 dk (Efendim, Railway) — bu spec kapsamı dışı.
