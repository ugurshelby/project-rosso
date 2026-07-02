# Cursor'a Verilecek Prompt — Faz 2 (Task 7-10, Spotify Recently-Played Sync)

**Amaç:** Bu dosya, Cursor Agent moduna (Composer 2.5 veya Sonnet 5 — MAX
Mode kapalı yeterli) verilecek **kendi başına yeterli** prompt'u içerir.
Aşağıdaki `---` arası blok olduğu gibi Cursor'a yapıştırılabilir.

**Kapsam:** Sadece Faz 2 (Task 7-10) — Spotify recently-played sync
çekirdeği: pagination fetch, play_events/tracks yazımı (matcher
entegrasyonu), 401/429 hata yönetimi, cron entry point. **Task 11 ve
sonrasına DOKUNMA** — onlar ayrı bir turda verilecek.

**Ön koşul (tamamlandı):** Faz 0-1 (Task 1-6) ve callback token-encrypt
fix bitti — `spotify_token.py`, `TOKEN_ENCRYPTION_KEY` (3 ortamda),
migration `0021_recently_played_sync_column.sql` (dosya var, henüz
uygulanmadı) hazır. Efendim ayrıca Spotify/YT Music bağlantısını
yeniden bağladı (eski düz-metin token yerine artık şifreli).

---

## KOPYALANACAK PROMPT

---

Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma) çalışıyorsun. `.cursor/rules/CURSOR.mdc`
dosyasındaki çalışma anayasasına uy (Türkçe, sade, plan-önce, sıfır
regresyon, küçük anlamlı commit'ler).

**Görevin:** `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md`
dosyasındaki implementasyon planından **SADECE Task 7'den Task 10'a kadar**
(Faz 2: Spotify Recently-Played Sync) uygula. **Task 11 ve sonrasına
DOKUNMA** — onlar ayrı bir turda verilecek.

### Önce oku (bu sırayla)

1. `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md` — Task
   7-10'u tam oku (satır 777-1511). Dosyanın başındaki "Global Constraints"
   bölümü tüm plana uygulanıyor, onu da oku.
2. `worker/app/services/spotify_token.py` — Faz 0-1'de yazıldı, Task 8'de
   `get_valid_spotify_token` fonksiyonu kullanılacak, imzasını incele.
3. `worker/app/matching/matcher.py` ve `worker/app/matching/repo.py` —
   Task 8'de `SupabaseTrackRepo.find_by_spotify_id` kullanılacak. **ÖNEMLİ:**
   `repo.py`'nin SELECT sorgusu `isrc` alanını DÖNDÜRMEZ — bu bilinen bir
   kısıt, plan bunu zaten hesaba katıyor (Task 8'in `_resolve_or_create_track`
   fonksiyonundaki yorum satırına bak).
4. `worker/app/services/cooldown.py` — `is_blocked`/`set_cooldown` imzaları.
5. `worker/app/services/run_log.py` — `record_run` imzası (Task 10'da
   kullanılacak, dosya zaten var, sadece imzayı doğrula).
6. `worker/app/cron/_logging.py` — `setup_logging` imzası.
7. `.cursor/rules/CURSOR.mdc` — çalışma kuralların.

### Uygulama kuralları

- **TDD, adım adım:** Her task'ta plan şu sırayı takip ediyor: (1) başarısız
  testi yaz, (2) çalıştırıp FAIL olduğunu doğrula, (3) minimal implementasyonu
  yaz, (4) çalıştırıp PASS olduğunu doğrula, (5) commit. Bu sırayı ATLAMA.
- **Plandaki kod bloklarını BİREBİR kullan** — kendi yorumunla değiştirme.
  Task 7 ve Task 9, aynı dosyaya (`spotify_recently_played.py`) art arda
  dokunuyor — Task 9'un "Step 3" kısmı Task 7'nin çıktısını GENİŞLETİYOR
  (üzerine yazmıyor, `try/except` bloğunu güncelliyor). Sırayla uygula.
- **Her task sonunda gerçekten commit at** — plan her task'ın Step 5'inde
  tam commit mesajını veriyor, onu kullan (`Co-Authored-By: Claude Opus 4.8
  <noreply@anthropic.com>` olduğu gibi kalsın, değiştirme).
- **Sıfır regresyon:** Her task sonrası
  `cd worker && venv/Scripts/python.exe -m pytest -q` çalıştır, PASS
  sayısının DÜŞMEDİĞİNİ doğrula. Şu anki taban: **263 test PASS** (Faz 0-1
  sonrası).
- **Task 10'daki `worker/RAILWAY.md` güncellemesi** sadece dokümantasyon —
  gerçek Railway servis oluşturma/deploy işlemini SEN yapma, o Efendim'in
  elle yapacağı bir adım (plan da bunu "Modify: RAILWAY.md" olarak
  belirtiyor, gerçek cron kaydı değil).

### Task 7-10 kapsamı (özet, tam detay plan dosyasında)

- **Task 7:** `worker/app/services/spotify_recently_played.py` (yeni) —
  `fetch_recently_played(access_token, after_ms, http)` — Spotify
  `/me/player/recently-played` endpoint'ini `next` URL'i takip ederek
  pagination ile sıfır veri kaybı hedefiyle çeker.
- **Task 8:** `worker/app/pipeline/recently_played_runner.py` (yeni) —
  `run_one_recently_played_sync(client, http, crypto_key)` — her aktif
  Spotify bağlantısı için fetch → matcher ile track eşleştirme → ISRC
  eksikse doldurma (`.is_("isrc", "null")` koşullu, race condition
  koruması) → yeni track INSERT (eşleşme yoksa) → `play_events` upsert →
  `last_recently_played_sync_at` güncelleme.
- **Task 9:** Task 7-8'i genişletir — 401 → `SpotifyAuthError` fırlatılır,
  runner bu bağlantıyı `is_active=false` yapıp bir sonraki bağlantıya
  geçer (cron çökmez). 429 → `SpotifyRateLimitError(retry_after)`
  fırlatılır, runner `cooldown.set_cooldown` çağırıp o turu durdurur.
- **Task 10:** `worker/app/cron/spotify_recently_played.py` (yeni) — Railway
  cron entry point, `python -m app.cron.spotify_recently_played` ile
  çalışır. `worker/RAILWAY.md`'ye dokümantasyon satırı eklenir.

### Bittiğinde bana raporla

Şu formatta: Ne yaptım (task 7-10 durumu) → Sonuç (test sayısı, kaç commit,
plandan sapma olduysa nedeni) → Sıradaki adım (Faz 3'e — Task 11-13,
playlist tazeleme — geçmeye hazır mıyız).

---

## Efendim İçin Not

Bu prompt'u Cursor'a **Agent modunda** yapıştırın. Model **Composer 2.5**
veya **Sonnet 5** yeterli — bu fazda da mimari karar yok, plan net.

**Task 8 içinde `[FABLE 5 ÖNERİLİR]` işareti YOK** (o işaret sadece Task 5,
11, 15, 16'da) — yani Faz 2'nin tamamı standart modelle güvenle
uygulanabilir.

**Dikkat edilecek risk (Cursor'a da not edildi):** Task 8'deki
`_resolve_or_create_track` fonksiyonu `repo.py`'yi DEĞİŞTİRMEDEN,
`.is_("isrc", "null")` koşuluyla çalışıyor — bu, Fable 5'in ikinci gözden
geçirmesinde bulunmuş bir race-condition düzeltmesiydi. Cursor bu kısmı
atlarsa (plandaki kodu birebir kullanmazsa) ISRC verisi bozulabilir, rapor
gelince bu noktayı özellikle kontrol edin.

Rapor gelince buraya (Claude Code oturumuna) yapıştırın — birlikte gözden
geçirip Faz 3 (Task 11-13, playlist tazeleme) için yeni bir Cursor
prompt'u hazırlarım.
