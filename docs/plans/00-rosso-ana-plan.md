# Rosso — Ana Üretim Planı (Açık İşler)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR**.
>
> **2026-08-31:** Kişisel Rosso. Karar: [`decisions/kisisel-rosso.md`](../decisions/kisisel-rosso.md).
> Kayıt kapalı, yabancı hesaplar silindi, sosyal/landing/SEO kapalı.
> Hosting: Vercel + Railway + Supabase ücretsiz katman.

> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey.

---

## Panel — tamamlandı / kod karşılığı

Kod ve migration ile kapatıldı; isteğe bağlı panel yedekleri:

- [x] **Vercel `OWNER_EMAIL`** — production (CLI 2026-08-31) + kod yedeği
- [x] **Supabase kayıt** — migration `0282_kisisel_auth_kayit_kapisi.sql` (canlıya uygulanmalı)
- [ ] **Spotify allowlist** — Developer Dashboard (kod OAuth'ta sahip dışını zaten reddeder)
- [ ] Eski INACTIVE proje `fhtbjdoizrshuozlphay` silinebilir (isteğe bağlı)

Otomasyon: `node scripts/kisisel-panel-setup.mjs` (`VERCEL_TOKEN` + `SUPABASE_ACCESS_TOKEN` ile)

---

## Dil — İngilizce ürün (2026-09-03)

- [x] Arayüz + üretim şablonları İngilizce (web, mobil, admin)
- [x] Mevcut kimlik kelimeleri ve aylık playlist adları (DB + Spotify)
- [ ] Canlıya `0283_identity_words_and_playlist_names_en.sql` uygulanmalı (fonksiyon; veri script ile yazıldı)

---

## Bilinçli olarak kapalı (tetik yok)

Sosyal ölçek, Kimlik-V2 Google/Apple paneli, Yankı allowlist, LCP kimlikli
ölçüm, tasarım görsel onay kuyruğu — kişisel üründe açık iş değil.

Teknik borç tablosu (Timescale, Extended Access, …) duruyor; kullanıcı=1
iken hiçbiri tetiklenmez.
