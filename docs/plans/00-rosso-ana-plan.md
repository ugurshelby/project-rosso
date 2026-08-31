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

## Panel — Efendim'in 10 dakikası

Kod bitti; bunlar dashboard'dan:

- [ ] **Vercel** `OWNER_EMAIL` production env (yerelde `.env.local`'de var)
- [ ] **Supabase Auth** — yeni e-posta kaydını kapat
- [ ] **Spotify Dashboard** — allowlist yalnız sahip
- [ ] Eski INACTIVE proje `fhtbjdoizrshuozlphay` silinebilir
- [ ] Search Console mülkü isteğe bağlı kalkar

---

## Bilinçli olarak kapalı (tetik yok)

Sosyal ölçek, Kimlik-V2 Google/Apple paneli, Yankı allowlist, LCP kimlikli
ölçüm, tasarım görsel onay kuyruğu — kişisel üründe açık iş değil.

Teknik borç tablosu (Timescale, Extended Access, …) duruyor; kullanıcı=1
iken hiçbiri tetiklenmez.
