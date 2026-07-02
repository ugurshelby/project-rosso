# Cursor'a Verilecek Prompt — Faz 0-1 (Task 1-6)

**Amaç:** Bu dosya, Cursor Agent moduna (Composer 2.5 veya Sonnet 5 — MAX
Mode kapalı yeterli, bu fazda ağır mimari karar yok) verilecek **kendi
başına yeterli** prompt'u içerir. Aşağıdaki `---` arası blok olduğu gibi
Cursor'a yapıştırılabilir.

**Kapsam:** Sadece Faz 0 (ön doğrulama) + Faz 1 (ortak altyapı) = Task 1-6.
Faz 2 ve sonrası AYRI bir turda, bu faz onaylandıktan sonra verilecek.

---

## KOPYALANACAK PROMPT

---

Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma) çalışıyorsun. `.cursor/rules/CURSOR.mdc`
dosyasındaki çalışma anayasasına uy (Türkçe, sade, plan-önce, sıfır regresyon,
küçük anlamlı commit'ler).

**Görevin:** `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md`
dosyasındaki implementasyon planından **SADECE Task 1'den Task 6'ya kadar**
(Faz 0: Ön Doğrulama + Faz 1: Ortak Altyapı) uygula. **Task 7 ve sonrasına
DOKUNMA** — onlar ayrı bir turda verilecek.

### Önce oku (bu sırayla)

1. `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md` — plan
   dosyasının TAMAMINI oku (sadece Task 1-6 değil, dosyanın başındaki
   "Global Constraints" ve "File Structure" bölümlerini de — onlar tüm
   plana uygulanıyor). Özellikle dosyanın sonundaki **"Fable 5 Katkısı —
   İkinci Gözden Geçirme"** bölümünü dikkatlice oku; bu bölüm daha önce
   bulunan gerçek bug'ları ve düzeltmeleri açıklıyor, Task 1-6 içindeki
   kod bloklarına zaten işlenmiş durumda.
2. `docs/superpowers/specs/2026-07-02-platform-senkronizasyon-design.md`
   — onaylı tasarım spec'i, §10'da referans dosya listesi var. Bu spec'i
   TAM okumana gerek yok ama §1 (Ortak Mimari) bölümünü oku.
3. `.cursor/rules/CURSOR.mdc` — çalışma kuralların.

### Uygulama kuralları

- **TDD, adım adım:** Her task'ta plan şu sırayı takip ediyor: (1) başarısız
  testi yaz, (2) çalıştırıp FAIL olduğunu doğrula, (3) minimal implementasyonu
  yaz, (4) çalıştırıp PASS olduğunu doğrula, (5) commit. Bu sırayı ATLAMA —
  özellikle "önce testi çalıştır, fail olduğunu gör" adımını atlayıp direkt
  implementasyona geçme, plan bunu kasıtlı olarak istiyor.
- **Plandaki kod bloklarını BİREBİR kullan** — kendi yorumunla değiştirme.
  Plan zaten TDD ile önceden tasarlanmış, dosya yolları/fonksiyon
  imzaları/test mock'ları birbirine bağımlı şekilde yazılmış.
- **Her task sonunda gerçekten commit at** — plan her task'ın Step 5'inde
  tam commit mesajını veriyor, onu kullan (sonuna zaten
  `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` ekli — bunu
  `Co-Authored-By: Cursor <noreply@cursor.sh>` şeklinde DEĞİŞTİRME, olduğu
  gibi bırak, proje geçmişinde tutarlılık için).
- **Task 1 (ön doğrulama) sonunda DURUP bana rapor ver** — özellikle
  `TOKEN_ENCRYPTION_KEY` env kontrolü sonucu ve mevcut test sayısı (258
  bekleniyordi, farklıysa bana söyle, devam etme).
- **Sıfır regresyon:** Her task sonrası `cd worker && venv/Scripts/python.exe -m pytest -q`
  çalıştır, PASS sayısının DÜŞMEDİĞİNİ doğrula.
- **Migration'ı UYGULAMA** (Task 6) — sadece dosyayı oluştur, `supabase db push`
  çalıştırma, bunu ben elle yapacağım.

### Task 1-6 kapsamı (özet, tam detay plan dosyasında)

- Task 1: Ön doğrulama (env kontrolü, mevcut test sayısı, nightly_sync.py
  token referanslarını grep ile doğrulama) — kod değişikliği yok.
- Task 2: `YtThrottle` sınıfı eklenmesi (`worker/app/services/yt_throttle.py`)
  — gerçek bug fix, `strategy.py`'nin beklediği API tamamlanıyor.
- Task 3: `/yt/playlists/remove-items` endpoint'i eklenmesi
  (`worker/app/routers/ytmusic_router.py`) — gerçek bug fix.
- Task 4: `nightly_sync.py` token kolon düzeltmesi (`oauth_token` →
  `access_token`/`refresh_token`).
- Task 5: Worker-tarafı Spotify token refresh
  (`worker/app/services/spotify_token.py`, yeni dosya).
- Task 6: `last_recently_played_sync_at` migration dosyası (SADECE dosya
  oluştur, uygulama).

### Bittiğinde bana raporla

Şu formatta: Ne yaptım (task 1-6 durumu) → Sonuç (test sayısı, kaç commit) →
Sıradaki adım (Faz 2'ye geçmeye hazır mıyız, yoksa bir sorun mu var).

---

## Efendim İçin Not

Bu prompt'u Cursor'a **Agent modunda** yapıştırın (görseldeki mod
seçicisinden). Model için **Composer 2.5** veya **Sonnet 5** yeterli — bu
fazda mimari karar yok, plan zaten net. MAX Mode'a gerek yok.

Task 1-6 bitip rapor gelince, buraya (bu Claude Code oturumuna) sonucu
yapıştırın — birlikte gözden geçirip Faz 2 (Task 7-10, Spotify
recently-played) için yeni bir Cursor prompt'u hazırlarım.
