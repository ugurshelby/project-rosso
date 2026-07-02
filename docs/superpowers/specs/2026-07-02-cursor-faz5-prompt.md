# Cursor'a Verilecek Prompt — Faz 5 (Task 16, nightly_sync Aktivasyonu)

**Amaç:** Bu dosya, Cursor Agent moduna verilecek **kendi başına yeterli**
prompt'u içerir. Aşağıdaki `---` arası blok olduğu gibi Cursor'a
yapıştırılabilir.

**Kapsam:** Sadece Faz 5 (Task 16) — `nightly_sync.py`'ye cooldown
entegrasyonu + Railway cron entry point ile ilk kez production'a aktive
etme. **Task 17 ve sonrasına (YT Music fazları) DOKUNMA.**

**Ön koşul (tamamlandı, diskte doğrulandı):** Faz 0-4 bitti — 3 commit
(Faz 4), taban **179 test PASS** (TS tarafı). Worker tarafında taban
**288 test PASS** (Faz 3 sonrası, bu faz worker'a dokunacak).

---

## ⚠️ RİSK DEĞERLENDİRMESİ — BU FAZ ÖNCEKİLERDEN FARKLI

Bu, plandaki **en riskli task** — `[FABLE 5 ÖNERİLİR]` işareti gerçek bir
gerekçeye dayanıyor (önceki fazlardaki gibi "plan zaten düzeltilmiş, standart
model yeterli" durumu DEĞİL):

- `nightly_sync.py`, Spotify/Apple Music/YT Music'e **canlı YAZMA** (track
  ekleme/çıkarma) yapan kod — bu kod şu ana kadar **hiç production'da
  çalıştırılmamış** (pgmq kaldırıldığından beri ölü koddu).
- Task 2 (`YtThrottle`), Task 3 (`remove-items` endpoint), Task 4 (token
  kolon düzeltmesi) — bunlar hep bu günkü oturumda yazıldı, birbirleriyle
  gerçek bir entegrasyon testinde hiç birlikte çalışmadı.
- Yanlış bir birleşim, kullanıcının **gerçek playlist'lerinde istenmeyen
  ekleme/silme** yapabilir — geri alınması Spotify/YT Music tarafında kolay
  olmayabilir.

**Efendim'e öneri:** Bu faz için Cursor'da model seçiciden **Fable 5**'e
(MAX Mode ile) geçmeyi ciddi olarak düşünün. Önceki fazlarda plan zaten
Fable 5'in bulduğu bug'larla düzeltilmiş haldeydi, o yüzden standart model
yeterliydi — ama bu task'ta yeni bir "ilk kez birlikte çalışma" riski var,
plan bunu önceden test edemedi.

Aşağıdaki prompt, hangi modeli seçerseniz seçin kullanılabilir — ama
Fable 5 ile çalıştırmayı düşünüyorsanız, kod yazma kısmından SONRA mutlaka
**gerçek bir cron çalıştırması öncesi elle inceleme** yapın (bkz. "Efendim
İçin Not" altındaki ek güvenlik adımı).

---

## KOPYALANACAK PROMPT

---

Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma) çalışıyorsun. `.cursor/rules/CURSOR.mdc`
dosyasındaki çalışma anayasasına uy (Türkçe, sade, plan-önce, sıfır
regresyon, küçük anlamlı commit'ler).

**Görevin:** `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md`
dosyasındaki implementasyon planından **SADECE Task 16**'yı (Faz 5:
nightly_sync Aktivasyonu) uygula. **Task 17 ve sonrasına DOKUNMA.**

### Önce oku (bu sırayla)

1. `docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md` — Task
   16'yı tam oku (satır 2393-2537), özellikle "Neden Fable 5" bölümünü —
   bu task'ın risk profilini anlamak için.
2. `worker/app/jobs/nightly_sync.py` — TAM dosyayı oku. Bu, bugünkü
   oturumda Task 4'te düzeltildi (token kolon standardizasyonu) ama hiç
   canlı çalıştırılmadı. `run_nightly_sync()` fonksiyonunun tamamını,
   `_get_platform_tracks()` yardımcı fonksiyonunu, Spotify/Apple/YT Music
   üç platform dalını da oku.
3. `worker/app/sync/strategy.py` — `apply_spotify_diff`, `apply_apple_diff`,
   `apply_yt_diff` fonksiyonlarını oku (Task 2'de `YtThrottle` eklenen
   dosya). Bunlar `nightly_sync.py`'nin çağırdığı, gerçek yazma işlemini
   yapan fonksiyonlar.
4. `worker/app/services/cooldown.py` — `is_blocked(client, provider)`
   imzasını doğrula.
5. `worker/tests/test_nightly_sync.py` — mevcut testlerin yapısını oku
   (yeni test bu dosyaya eklenecek).
6. `.cursor/rules/CURSOR.mdc` — çalışma kuralların.

### Uygulama kuralları

- **TDD, adım adım:** (1) başarısız test → (2) FAIL doğrula → (3) minimal
  implementasyon → (4) PASS doğrula → (5) devam eden step'ler (cron dosyası,
  import doğrulaması, RAILWAY.md, commit).
- **Plandaki kod bloklarını BİREBİR kullan** — bu task'ta özellikle,
  cooldown kontrolünün DB sorgusundan ÖNCE yapılması kritik (plan bunu
  net gösteriyor, atlamamaya dikkat et).
- **Sıfır regresyon:** Her adım sonrası
  `cd worker && venv/Scripts/python.exe -m pytest -q`, taban **288 PASS**
  düşmemeli.
- **RAILWAY.md güncellemesi** sadece dokümantasyon — gerçek Railway cron
  servisi oluşturmayı SEN yapma, Efendim elle yapacak. **Bu özellikle bu
  task için kritik: kodu yaz ve test et, ama gerçek cron'u KURMA/TETİKLEME
  yetkisi sende değil.**

### Task 16 kapsamı (özet, tam detay + kod plan dosyasında)

`worker/app/jobs/nightly_sync.py`'ye cooldown entegrasyonu eklenir —
`run_nightly_sync()` başlamadan önce `cooldown.is_blocked(client,
"nightly_sync")` kontrolü yapar, bloklandıysa DB sorgusuna hiç gitmeden
`{"outcome": "blocked"}` döner. Fonksiyon sonuna da `{"outcome": "success"}`
dönüş değeri eklenir (şu an hiçbir şey return etmiyor). Ardından
`worker/app/cron/nightly_sync_cron.py` (yeni) — Railway cron entry point.
`worker/RAILWAY.md`'ye dokümantasyon satırı eklenir.

### Bittiğinde bana raporla

Şu formatta: Ne yaptım → Sonuç (test sayısı, kaç commit) → **Task 16'nın
gerçek kapsamının SADECE cooldown entegrasyonu + cron dosyası olduğunu,
gerçek Railway cron kurulumunun/tetiklemesinin YAPILMADIĞINI açıkça
teyit et** → Sıradaki adım (Faz 6-7 — YT Music entegrasyonu — için onay
bekliyorum, bu iki fazın da kendi riskleri var, ayrı ayrı ele alınmalı mı
sorusu).

---

## Efendim İçin Not

**Bu prompt'u vermeden önce bir karar:** Standart model (Composer/Sonnet)
mi, yoksa Fable 5 (MAX Mode) mi? Yukarıdaki risk değerlendirmesini okuyup
karar verin — ben Fable 5'i öneriyorum ama task'ın kapsamı (sadece cooldown
kontrolü + cron dosyası, gerçek yazma mantığına dokunmuyor) aslında dar,
bu yüzden standart modelle de güvenle yapılabilir. Riskli olan Task 16'nın
kendisi değil, **bu kodun ilk kez gerçek Railway cron'unda çalıştırılması**
— o adımı Cursor zaten yapmıyor (kod+test only).

**KRİTİK — ek güvenlik adımı (Efendim'in kendisi yapmalı, Cursor'a
bırakılmaz):** Cursor raporu gelip kod+test onaylandıktan sonra, gerçek
Railway cron'unu kurmadan önce:
1. `sync_rules` tablosunda şu an aktif (enabled=true) kaç kural var kontrol
   edin — muhtemelen sıfır veya çok az (bu özellik hiç kullanıcıya
   sunulmamıştı).
2. Eğer sıfırsa, cron'u kursanız bile ilk çalıştırmada hiçbir şey
   yazmayacak (güvenli) — riski düşürür.
3. Eğer test amaçlı bir `sync_rules` kaydı oluşturacaksanız, gerçek
   playlist'iniz yerine boş/test bir playlist ile deneyin.

Rapor gelince buraya (Claude Code oturumuna) yapıştırın — birlikte gözden
geçirip, hem Railway cron kurulumu konusunda hem de Faz 6-7 (YT Music)
için nasıl ilerleyeceğimizi konuşuruz.
