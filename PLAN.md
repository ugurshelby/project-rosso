# PLAN — Rosso

**Tek depo:** `ugurshelby/project-rosso` (`web/`, `worker/`, `.github/workflows/`, `docs/`).
**Durum (2026-12-04):** Açık ürün veya teknik görev kalmadı.

## Tamamlanan ana başlıklar

### 1. Tek Monorepo ve Tam Temizlik (2026-11-25 → 2026-12-04)
- [x] `ugurshelby/project-rosso` tek monorepo yapısına geçildi; yerel kök klasör temiz monorepo olarak birleştirildi.
- [x] Eski `rosso-hafiza`, `rosso`, `web`/`worker` kopyaları ve `_calisma` çalışma artıkları yerelden temizlendi.
- [x] Mobil uygulama kalıntıları (`/api/mood/dogrula`, mobil Bearer JWT oturum yolu, mobil referanslar) tamamen kaldırıldı.
- [x] Sosyal, admin ve GCP/AI (`gcp-key.json`, `social_profiles` export kalıntıları) referansları temizlendi.

### 2. Kapsamlı Arayüz Yenilemesi (2026-11-27 → 2026-12-04)
- [x] Taste, Journey, Recap, History, Navigasyon, Settings, Playlists ve performans optimizasyonları tamamlandı (`1ce441f8`).
- [x] Landing page 5 bölüm yenilemesi (scroll-linked çoklu vibe-cards Hero, dinamik 3-tonlu Vibe Cards, minimal görsel Depth vitrini, tam merkezli simetrik Process, rafine Finale & Footer geçişi) tamamlandı (`4a8fd9d6`).

### 3. Aylık Veritabanı Yedeği, GitHub Sağlık Alarmı ve Token Hatırlatma E-Postası (2026-12-04)
- [x] `rosso-db-yedek-cron` haftalıktan aylığa (`0 4 1 * *`, her ayın 1'i 04:00 UTC) geçirildi; 90 gün saklama (son 3 aylık şifreli yedek).
- [x] Sağlık nöbetçisi (`saglik_kontrolu`) aylık yedek eşiği (33 gün) ve `public.token_hatirlaticilar` tablosu ile güncellendi.
- [x] Vault `saglik_github_repo` → `ugurshelby/project-rosso`; `/api/cron/github-dispatch` köprüsü ile `WORKER_GITHUB_PAT` üzerinden kesintisiz GitHub Issue + e-posta bildirimi kuruldu.
- [x] Ayarlar ekranında (yalnız sahip) token/alan adı/Spotify Premium tarih yönetimi ve tek tık "Test Hatırlatma Maili Gönder" paneli eklendi.

### 4. Arkadaş Ekleme ve Spotify Kurulum Arayüzü (2026-12-04)
- [x] Ayarlar ekranında (yalnız sahip) telefon dostu tek ekran kurulum: davet ekleme, anında e-posta onaylı hesap açma, ortak Dev App veya arkadaşa özel Spotify Client ID/Secret doğrulayıp AES-256 şifreli kaydetme, otomatik allowlist onayı.
- [x] Arkadaş tarafı `/data` ekranında önceden doğrulanmış anahtar varsa tek dokunuşla "Spotify’a Bağlan" kartı eklendi.

### 5. Kalite Kapıları ve Güvenlik Denetimi (2026-12-04)
- [x] Tüm 7 cron rotası tek nokta `requireCronSecret` (fail-closed, yalnız `CRON_SECRET`, sabit zamanlı karşılaştırma) ile sıkılaştırıldı.
- [x] Doğrulanmamış JSON sınırları (`export/delete`, `cron/trigger-worker-maintenance`, `playlists/[id]/tracks`, `settings/preferences`) sıkılaştırıldı.
- [x] Canlı Postgres RLS ve `SECURITY DEFINER` (`search_path`, `PUBLIC EXECUTE`) denetimi: `0` bulgu.
- [x] `.github/workflows/tests.yml` içine Semgrep güvenlik tarama işi eklendi.
