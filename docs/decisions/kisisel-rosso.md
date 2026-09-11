# Kişisel Rosso & Çok Kullanıcılı Mimariye Dönüş

> **Tarih:** 2026-08-31 (Kişisel Dönem) → **2026-09-11 (Çok Kullanıcılı Mimariye Dönüş)**
> **Durum:** 2026-08-31'deki geçici kişisel kilit kaldırıldı; Rosso orijinal çok kullanıcılı vizyonuna ve 5 organik hesap + sentetik test profilleriyle sosyal keşif mimarisine geri döndü.
> **Yeni Durum:**
> - Rota ve auth kilitleri açıldı (`/register`, `/onboarding`, `/social`, `/messages`, `/u/[username]`).
> - Railway Python worker tamamen sonlandırıldı; Supabase `pg_cron` ve akıllı Stale-While-Revalidate tetikleyicilerle sıfır maliyet mimarisi kuruldu.
> - Spotify Developer modu kota sınırları için "Organik Kullanıcı (Allowlist)" ve "Test Profili (Bypass)" ayrımı uygulandı.
> - Veri katmanları için blurlu Kilitli Önizleme (Locked Preview) ve Seviye Atlama Paneli (Phase Level-Up) entegre edildi.

## Tarihçe & Arka Plan

### 2026-08-31 (Geçici Kişisel Dönem)
- Sahip: `OWNER_EMAIL` (canlıda `@ugur` / holocraftai).
- Kayıt/OAuth kapatılmış, yabancı `auth.users` kilitlenmişti.
- Sosyal ve eşleşme rotaları gizlenmişti.

### 2026-09-11 (Çok Kullanıcılı Mimariye Geri Dönüş)
- `OWNER_EMAIL` sert kilidi kaldırıldı; `isOwner()` yetkisi yalnızca admin/yönetim ayrıcalıkları için korundu.
- Çok kullanıcılı kayıt kapısı migration `0290_cok_kullanici_kayit_kapisi_ac.sql` ile tekrar açıldı.
- Sosyal modül ve detaylı profil sayfaları geri bağlandı.
- Test kullanıcılarının veritabanı bütünlüğü korundu; gerçek Spotify API çağrılarından izole edildi.

## Panel (kodun kapatamadığı → kod karşılığı eklendi)

1. **Vercel** — `OWNER_EMAIL` production env (isteğe bağlı; `owner.ts` production yedeği var).
2. **Supabase Auth** — `0282_kisisel_auth_kayit_kapisi.sql` canlıya uygulanmalı (SQL Editor veya `scripts/db-migration-uygula.mjs` + çalışan DB bağlantısı).
3. **Spotify Developer Dashboard** — allowlist'te yalnız sahip (OAuth callback zaten sahip dışını reddeder).
4. **Eski proje** `fhtbjdoizrshuozlphay` (INACTIVE) silinebilir.
5. Search Console mülkü isteğe bağlı kaldırılır.

Otomasyon (token varsa): `node scripts/kisisel-panel-setup.mjs`

## Tekrar silme

`CONFIRM=SİL node scripts/kisisel-temizlik.mjs --sil` — cron'a bağlanmaz.
Envanter: `node scripts/kisisel-envanter.mjs`.
