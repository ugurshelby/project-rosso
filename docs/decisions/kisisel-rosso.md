# Kişisel Rosso

> **Tarih:** 2026-08-31 · **Durum:** uygulandı
> **Karar:** Rosso yalnız sahibin müzik hafızasıdır. Yeni kayıt yok.
> Çok kullanıcılı yüzey (sosyal, landing, SEO) kapalı. Hosting ücretsiz
> katmanda kalır (Vercel + Railway + Supabase).

## Ne

- Sahip: `OWNER_EMAIL` (canlıda `@ugur` / holocraftai).
- Kilitle, sonra sil: kayıt/OAuth kapalı, sonra yabancı `auth.users` CASCADE.
- Katalog (`tracks` / `artists`) ortak kalır; olaylar kişisel.
- Sosyal şema/RPC durur (silmek bakım kazandırmaz, kırılma riski taşır).
  Nav, rota ve `match_batch` kapalı.

## Panel (kodun kapatamadığı)

1. **Vercel** — `OWNER_EMAIL` production env.
2. **Supabase Auth** — yeni kayıtları kapat (Authentication → Providers → Email → disable signups).
3. **Spotify Developer Dashboard** — allowlist'te yalnız sahip.
4. **Eski proje** `fhtbjdoizrshuozlphay` (INACTIVE) silinebilir.
5. Search Console mülkü isteğe bağlı kaldırılır.

## Tekrar silme

`CONFIRM=SİL node scripts/kisisel-temizlik.mjs --sil` — cron'a bağlanmaz.
Envanter: `node scripts/kisisel-envanter.mjs`.
