# Cursor'a Verilecek Prompt — Faz 3 (Task 11-13, Playlist Tazeleme)

**Amaç:** Bu dosya, Cursor Agent moduna verilecek **kendi başına yeterli**
prompt'u içerir. Aşağıdaki `---` arası blok olduğu gibi Cursor'a
yapıştırılabilir.

**Kapsam:** Sadece Faz 3 (Task 11-13) — Spotify playlist tazeleme:
snapshot_id diff, playlist_tracks senkron (delete-all + reinsert), cron
entry point. **Task 14 ve sonrasına DOKUNMA** — onlar ayrı bir turda
verilecek (Task 14, playlist CRUD, yeni OAuth scope re-consent gerektiriyor,
daha riskli).

**Ön koşul (tamamlandı, Cursor raporuyla, henüz Jarvis diskte tam
doğrulamadı ama commit'ler mevcut):** Faz 0-1, callback token-encrypt fix,
Faz 2 (Task 7-10, Spotify recently-played sync) bitti. Taban test sayısı:
**272 PASS** (worker tarafı). `spotify_token.py`, `matching/repo.py`,
`cooldown.py` zaten var ve kullanılabilir durumda.

---

## KOPYALANACAK PROMPT

---

Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma) çalışıyorsun. `.cursor/rules/CURSOR.mdc`
dosyasındaki çalışma anayasasına uy (Türkçe, sade, plan-önce, sıfır
regresyon, küçük anlamlı commit'ler).

**Görevin:** `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md`
dosyasındaki implementasyon planından **SADECE Task 11'den Task 13'e kadar**
(Faz 3: Playlist Tazeleme) uygula. **Task 14 ve sonrasına DOKUNMA.**

### Önce oku (bu sırayla)

1. `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md` — Task
   11-13'ü tam oku (satır 1512-2033). "Global Constraints" bölümü tüm
   plana uygulanıyor.
2. `worker/app/services/spotify_token.py` — `get_valid_spotify_token`
   imzasını incele (Task 12'de kullanılacak).
3. `worker/app/matching/repo.py` — `SupabaseTrackRepo.find_by_spotify_id`
   imzasını incele (Task 12'de kullanılacak, Faz 2'de de aynı desen
   kullanıldı).
4. `worker/app/pipeline/recently_played_runner.py` — Faz 2'de yazıldı,
   Task 12'nin runner'ı BENZER bir desende (aktif bağlantıları döngüyle
   gezme, `_resolve_or_create_track` yardımcı fonksiyonu) yazılacak, tutarlı
   kalması için buna göz at.
5. `worker/app/services/run_log.py`, `worker/app/cron/_logging.py` —
   Task 13'te kullanılacak, Faz 2'de zaten kullanıldı.
6. `worker/RAILWAY.md` — Faz 2'de 4. servis olarak `spotify-recently-played-cron`
   eklendi, mevcut format neyse (tablo satırı mı, numaralı bölüm mü) ona
   uy — plan tablo satırı öneriyor ama gerçek dosya farklı formatta olabilir
   (Faz 2'de Cursor bunu fark edip mevcut formata uydurmuştu, aynısını yap).
7. `.cursor/rules/CURSOR.mdc` — çalışma kuralların.

### Uygulama kuralları

- **TDD, adım adım:** (1) başarısız test → (2) FAIL doğrula → (3) minimal
  implementasyon → (4) PASS doğrula → (5) commit. Bu sırayı ATLAMA.
- **Plandaki kod bloklarını BİREBİR kullan.** Task 12'nin implementasyonu
  KRİTİK bir kısıt içeriyor: `playlist_tracks` tablosunun gerçek UNIQUE
  constraint'i `(playlist_id, position)`'dır, `(playlist_id, track_id)`
  DEĞİL. Bu yüzden plan `upsert` KULLANMIYOR — playlist değiştiğinde önce
  TÜM `playlist_tracks` satırları silinir, sonra sırayla yeniden eklenir
  (delete-all + reinsert). Bu deseni değiştirme, aksi halde production'da
  hata verir (Fable 5'in bulduğu gerçek bir bug, plan zaten düzeltilmiş
  haliyle yazıldı).
- **Task 12'nin İKİNCİ kritik kısıtı:** `fetch_playlist_snapshot_id`
  fonksiyonu Task 11'de yazılıyor ama Task 12'nin runner'ı BİLEREK
  KULLANMIYOR — `fetch_user_playlists` yanıtı zaten her playlist için
  `snapshot_id` taşıyor, ayrı bir GET gereksiz. Plan bunu net belirtiyor,
  atlamamaya dikkat et.
- **Her task sonunda commit at** — plan Step 5'lerdeki commit mesajlarını
  birebir kullan (`Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`).
- **Sıfır regresyon:** Her task sonrası
  `cd worker && venv/Scripts/python.exe -m pytest -q`, taban **272 PASS**
  düşmemeli.
- **Task 13'teki `worker/RAILWAY.md` güncellemesi** sadece dokümantasyon —
  gerçek Railway cron servisi oluşturmayı SEN yapma, Efendim elle yapacak.

### Task 11-13 kapsamı (özet, tam detay plan dosyasında)

- **Task 11 `[FABLE 5 ÖNERİLİR — ama plan zaten Fable 5'in bulduğu 2
  düzeltmeyi içeriyor, standart modelle de güvenle uygulanabilir]`:**
  `worker/app/services/spotify_playlists.py` (yeni) — `fetch_user_playlists`,
  `fetch_playlist_snapshot_id` (yazılır ama Task 12'de kullanılmaz, sadece
  API yüzeyi için hazır bulunsun), `fetch_playlist_items` (pagination,
  pozisyon numaralı).
- **Task 12:** `worker/app/pipeline/playlist_refresh_runner.py` (yeni) —
  `run_one_playlist_refresh(client, http, crypto_key)` — her aktif Spotify
  bağlantısı için: uzak playlist listesini çek, DB'deki mevcut playlist'lerle
  `snapshot_id` karşılaştır, değişmemişse atla (item fetch YAPMA), değiştiyse
  `fetch_playlist_items` çek → `playlists` tablosuna upsert → **eski
  `playlist_tracks` satırlarını sil → yeni satırları sırayla ekle**
  (`_resolve_or_create_track` ile matcher/yeni-track deseni, Faz 2'yle
  tutarlı).
- **Task 13:** `worker/app/cron/playlist_refresh.py` (yeni) — Railway cron
  entry point, `python -m app.cron.playlist_refresh` ile çalışır.
  `worker/RAILWAY.md`'ye dokümantasyon satırı eklenir.

### Bittiğinde bana raporla

Şu formatta: Ne yaptım (task 11-13 durumu) → Sonuç (test sayısı, kaç
commit, plandan sapma olduysa nedeni) → Sıradaki adım (Faz 4'e — Task 14-15,
playlist CRUD + yeni scope — geçmeye hazır mıyız, bu fazın OAuth
re-consent gerektirdiğini hatırlat).

---

## Efendim İçin Not

Bu prompt'u Cursor'a **Agent modunda** yapıştırın. Model **Composer 2.5**
veya **Sonnet 5** yeterli.

**Task 11'in `[FABLE 5 ÖNERİLİR]` işareti** orijinal plan yazımında
konmuştu (veri bütünlüğü riski gerekçesiyle) ama Fable 5'in ikinci gözden
geçirmesi zaten bu riski bulup düzeltti (snapshot_id gereksiz GET'i +
UNIQUE constraint uyumsuzluğu) — düzeltilmiş plan kodu net ve
uygulanabilir olduğu için standart modelle (Composer/Sonnet) devam
edilebilir, Fable 5'e geçmeye gerek yok.

**Faz 4'ü (Task 14-15) beklerken hatırlatma:** Task 14, Spotify OAuth
scope genişletmesi (playlist yazma izni) gerektiriyor — bu, Efendim'in
Spotify bağlantısını **tekrar re-consent ile yeniden bağlamasını**
gerektirecek (yeni scope, kullanıcının onayını ister). Faz 3 raporu
gelince bu noktayı Efendim'e hatırlatın.

Rapor gelince buraya (Claude Code oturumuna) yapıştırın — birlikte gözden
geçirip Faz 4 (Task 14-15, playlist CRUD) için yeni bir Cursor prompt'u
hazırlarım.
