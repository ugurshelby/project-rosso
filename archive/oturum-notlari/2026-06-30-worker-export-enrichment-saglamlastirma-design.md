# Worker Export/Enrichment Sağlamlaştırma — 4 Açık Düzeltmesi

> Tasarım tarihi: 2026-06-30 · Branch: `feature/phase-5`
> Bağlam: İlk gerçek büyük ZIP (tüm geçmiş) yüklemesinde export `processing`'de
> takıldı. Kök neden araştırması, 2026-06-29 worker yeniden-kurgu spec'inin
> (`2026-06-29-worker-yeniden-kurgu-design.md`) §5'te tarif edilen iki-aşamalı
> enrichment akışının **implementasyona hiç yazılmadığını** ortaya çıkardı.
> Bu spec o eksik kısmı tamamlar + ilişkili 3 açığı kapatır.
> Onay: Efendim, tasarımı bölüm bölüm onayladı.

---

## 1. Amaç

Worker'ın gerçek büyük ZIP'lerde (binlerce benzersiz track) güvenilir, kendini
onaran ve UI'ı yanıltmayan şekilde çalışmasını sağlamak. Dört açık tek tutarlı
düzeltmeyle kapanır; hepsi aynı kök sebebe bağlı: **sistem hiç gerçek büyük ZIP
ile uçtan uca test edilmeden "163 test yeşil" diye tamamlanmış sayılmış.**

## 2. Kök Neden Analizi (kanıtlarla)

| # | Açık | Kanıt | Şiddet |
|---|---|---|---|
| 1 | **Export timeout** | `run_one_export` ortasında `get_track_artist_ids` (binlerce track × `SPOTIFY_ARTIST_DELAY_S=1.5`sn) Railway cron penceresini (~5dk) aşıyor → SIGKILL. Railway log: `10:55:20` lookup başladı, `11:00:25` yeni container — bitiş/hata logu yok. Job `processing`'de asılı, `pipeline_runs` kaydı yazılamadı. | KRİTİK |
| 2 | **Stale-job recovery yok** | `cron/export.py` yalnızca `status='queued'` seçer. `processing`'de çöken job sonsuza dek orada kalır. Eski sistemdeki `_recover_stale_jobs` silinmiş, yerine konmamış. | KRİTİK |
| 3 | **`genre_pending` temizlenmiyor** | `genre_pending` yalnızca `cron/export.py:50`'de `True` yazılıyor; hiçbir yerde `False` yapılmıyor. UI "tür bilgileri arka planda doluyor" rozeti kalıcı takılır. | ORTA |
| 4 | **Enrichment Aşama A yok** | `genre_runner` yalnızca `spotify_artist_ids IS NOT NULL` track'leri işler. Artist ID'siz track'ler için ID toplama adımı (spec 2026-06-29 §147-151) hiç yazılmamış → o track'ler asla genre alamaz. | ORTA (ama #1 çözümünün ön koşulu) |

**Birleştirici içgörü:** 2026-06-29 spec'i lookup'ı export'ta öngörmüş (§125-126)
ama kota edge-case'ini düşünürken (§147) **süre/timeout edge-case'ini** atlamış.
Aşama A yazılmadığı için, lookup'ı export'tan çıkarmak hem #1'i çözer hem #4'ü
zorunlu kılar. Bu, yeni tasarım değil — eksik implementasyonun tamamlanmasıdır.

## 3. Çözüm Mimarisi

Lookup tamamen export'tan çıkar, enrichment iki-aşamalı + kendini-temizleyen olur,
export cron kendini-onarır.

```
export cron (her 2 dk):
  0. STALE RECOVERY (yeni): processing + started_at < now()-15dk → queued'a al
  1. queued job al → ZIP indir → parse
  2. tracks yaz (spotify_artist_ids = NULL)   ← LOOKUP YOK, saniyeler
  3. play_events + podcast_events yaz
  4. status=completed, genre_pending=true → ÇIK

enrichment cron (her 15 dk):
  0. cooldown.is_blocked('spotify')? → evet ise ÇIK
  A. ARTIST ID TOPLA (yeni): spotify_artist_ids IS NULL AND spotify_id IS NOT NULL
       LIMIT 50 → /tracks/{id} → spotify_artist_ids yaz
  B. GENRE TOPLA (mevcut): genres IS NULL AND spotify_artist_ids IS NOT NULL
       LIMIT 50 → /artists/{id} → genres yaz
  C. PENDING TEMİZLE (yeni): genres IS NULL track kalmadıysa
       export_jobs SET genre_pending=false WHERE genre_pending=true
  ÇIK
```

## 4. Bileşen Tasarımı

### A. `export_runner.py` — lookup'ı çıkar (#1)
- **Kaldırılır:** `get_track_artist_ids` importu+çağrısı, `httpx.Client` bloğu (193-207),
  `artist_id_map`, `quota_hit` değişkenleri.
- `track_payload`'da `spotify_artist_ids` her zaman `None` (alanı hiç koymamak da olur;
  `insert_tracks_batch` NULL'ı doğru ele alıyor — migration 0012).
- Dönüş dict'inden `quota_hit_artist_ids` kalkar (artık export Spotify'a dokunmaz).
- `import httpx` ve `from ...spotify_artist import get_track_artist_ids` satırları temizlenir.
- **Saf helper'lar (`to_play_event_row` vb.) değişmez** → mevcut testler korunur.

### B. `genre_runner.py` — Aşama A artist ID toplama (#4)
- Yeni fonksiyon: `collect_artist_ids(client, settings, *, batch_limit) -> dict`.
  `spotify_artist_ids IS NULL AND spotify_id IS NOT NULL` track'leri al →
  `get_track_artist_ids` ile artist ID çek → `tracks.spotify_artist_ids` update →
  `{outcome, processed, updated, quota_hit}` döndür.
- `run_one_genre_batch` Aşama A'yı Aşama B'den ÖNCE çağırır; ikisi de aynı cooldown
  kapısından sonra çalışır. Aşama A `quota_hit` dönerse cooldown yazılır ve Aşama B
  o tur atlanır (kota dolu, ikincil çağrı yapma).
- Dönüş: birleşik `{outcome, artist_ids_collected, genres_updated, ...}`.

### C. `genre_runner.py` — `genre_pending` temizleme (#3)
- `run_one_genre_batch` sonunda: `tracks WHERE genres IS NULL` sayısı 0 ise
  `export_jobs UPDATE genre_pending=false WHERE genre_pending=true`. Global ve
  idempotent (tracks global katalog; kullanıcı bazlı eşleme gerekmez).
- Cooldown nedeniyle erken çıkışta temizleme YAPILMAZ (iş bitmemiş olabilir).

### D. `cron/export.py` — stale-job recovery (#2)
- `main()` başında, queued seçiminden ÖNCE:
  `export_jobs UPDATE status='queued' WHERE status='processing' AND started_at < now()-interval '15 minutes'`.
- 15dk eşiği: lookup'sız export saniyeler sürdüğü için fazlasıyla güvenli marj.
- Kurtarılan iş sayısı tek satır INFO loglanır (gözlem için).
- Saf-SQL yerine supabase-py `.update().lt(...)` kullanılır (tutarlılık).

## 5. Test Stratejisi (TDD)

Her bölüm önce failing test:
- **A:** `run_one_export` mixed/streaming testinde artık Spotify çağrısı YOK; fake
  client'ta `rpc` çağrısı `spotify_artist_ids=None` ile gelir; dönüşte `quota_hit_artist_ids`
  anahtarı yok. Mevcut `test_export_runner.py` (5 test) korunur/uyarlanır.
- **B:** `collect_artist_ids` fake client + fake http ile artist ID yazıyor; boş
  batch'te `empty`; quota_hit'te cooldown set ediliyor.
- **C:** genres-eksik-yok senaryosunda `genre_pending=false` yazılıyor; eksik varsa yazılmıyor.
- **D:** `cron/export` testi (yeni veya genişletme): eski `processing` job queued'a alınıyor,
  taze `processing` job dokunulmuyor.
- Tüm worker suite (166) sıfır regresyonla geçmeli.

## 6. Migration Etkisi

**YENİ MIGRATION GEREKMEZ.** Gereken her şey mevcut:
- `tracks.spotify_artist_ids`, `export_jobs.genre_pending` (0012)
- `idx_tracks_artist_ids_pending`, `idx_tracks_genre_pending` (0012)
- `export_jobs.started_at` (mevcut), `insert_tracks_batch` NULL-safe (0012)

## 7. Güvenlik & Sıfır Regresyon

- Worker `service_role` ile çalışır; yeni sorgular aynı izolasyonda.
- Stale-recovery yalnızca `processing` + eski `started_at` filtreli → taze işi bozmaz.
- Lookup kaldırılması parser/normalize akışına dokunmaz; saf helper testleri korunur.
- Idempotent: tüm update'ler tekrar çalıştırılabilir, çift yan etki yok.

## 8. Kapsam Dışı (YAGNI)

- Cron timeout süresini Railway'de uzatma (gerek kalmadı; export saniyeler sürüyor).
- Export'ta checkpoint/resume (lookup kalkınca export zaten kısa; gereksiz karmaşa).
- Genre kaynağını çeşitlendirme (Spotify artist tek kaynak kalır — 2026-06-29 §11).
- UI değişikliği (rozet davranışı `genre_pending` temizlenince zaten düzelir).

## 9. Dağıtım & Doğrulama

1. Kod TDD ile, bölüm bölüm commit.
2. Tam worker suite + push.
3. Railway otomatik deploy (mevcut deployment'tan).
4. Takılı job zaten `queued`'a alındı (10:54 ZIP) — yeni deploy sonrası export cron
   onu lookup'sız işlemeli (saniyeler). Sonra enrichment cron artist ID + genre'yi
   arka planda toplar.
5. Canlı doğrulama: `export_jobs`→completed, `play_events`/`tracks` dolu,
   sonraki turlarda `tracks.spotify_artist_ids`/`genres` dolmaya başlar, en sonunda
   `genre_pending=false`.
