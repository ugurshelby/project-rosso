# Cursor Görevi — FAZ 2.3: Anlık Tazelik Görünürlüğü (UI)

> Backend (Claude) tamamladı: kullanıcı `/dashboard`, `/taste`, `/playlists`'e girince
> veya Spotify bağlayınca worker arka planda verisini tazeliyor (fire-and-forget).
> Senin işin bunu kullanıcıya **görünür** kılmak. Sadece görsel/metin katmanı.

## ⛔ SINIR
- `worker/`, `supabase/`, `src/lib/`, `src/app/api/`, `src/types/database.ts` → **DOKUNMA.**
- `src/lib/sync/trigger-refresh.ts` benim (Claude), dokunma.
- Dokunabileceğin: `src/app/(dashboard)/**` sayfalarının JSX'i, `src/components/**` (görsel),
  yeni bir küçük client component.

## Elindeki veri (backend hazır)
`platform_connections.last_recently_played_sync_at` — kullanıcının son recently-played
tazeleme damgası (timestamptz). B2 düzeltmesinden sonra GÜVENİLİR: her zaman en yeni
dinlemeyi gösterir. Dashboard'da bu damgayı okuyup göstergeye besleyebilirsin (sayfa
zaten server component, Supabase erişimi var — SELECT yalnızca, insert/update yok).

## GÖREV
1. **"Son güncelleme" rozeti** — dashboard (ve istersen /taste) üstünde ince bir satır:
   "Son güncelleme: az önce / 3 dk önce / 2 saat önce". `last_recently_played_sync_at`'ten
   relatif zaman. (dashboard/page.tsx'te `formatRelativeTime` zaten var — kullan.)
2. **"Yenile" düğmesi** — küçük bir client component. Tıklayınca `router.refresh()`
   çağırır (server component yeniden render → trigger-refresh yeniden tetiklenir →
   yeni veri gelir). İkinci tıklamayı debounce et (worker'da da 2 dk debounce var,
   ama UI'da spam engelle: butonu 5 sn disable et + spinner).
3. **İlerleme hissi** — router.refresh() sürerken butonda ince bir spinner. Sayfa
   bloklanmaz (zaten fire-and-forget). `prefers-reduced-motion` sabit ikon göster.

## Kritik: NE YAPMA
- Worker'ı doğrudan çağırma. Tetik zaten server component render'ında oluyor.
  Senin "Yenile" düğmen yalnız `router.refresh()` yapar — gerisi otomatik.
- last_sync damgasını YAZMA, sadece OKU/göster.
- Yeni migration/RPC ekleme.

## Metin (Rosso tonu — jargonsuz)
- ✅ "Son güncelleme: 3 dk önce"
- ✅ "Yenile"
- ❌ "Sync", "refresh", "cron", "recently-played" (kullanıcıya jargon sızmasın)

## Teslim
- `npm run type-check` ✓ · `npm run build` ✓ · mobilde 390px yatay scroll yok.
- Sınır kontrolü: `git status --short worker/ supabase/ src/lib/ src/app/api/ | grep '^ M'` → boş.
