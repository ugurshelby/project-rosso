-- ============================================================================
-- 0195 — `user_stats_pkg`'e "son 1 yıl" dinleme süresi
-- ============================================================================
-- Kaynak: docs/reference/performans-anatomisi.md §11.1 — `/profile` ·
-- `/u/[username]` ~1.814 ms, en ağır kullanıcıda ~7.580 ms. "Sonra" sütunu boş.
--
-- ── YENİDEN ÖLÇÜM (2026-08-02) ─────────────────────────────────────────────
--   `recap_listening_summary` : 777 çağrı · ort **1.262 ms** · en kötü 7.972 ms
--   Toplam 981 sn — pg_stat_statements'ta 2. sırada.
--
-- Çağıran: `src/lib/social/profile.ts:209`. Profil sayfası bu ağır RPC'yi
-- **tek bir sayı** için çağırıyor: "dakika · son 1 yıl".
--
-- ── NEDEN MEVCUT PAKET YETMEDİ ─────────────────────────────────────────────
-- `user_stats_pkg.payload.total_ms` zaten var — ama o **TÜM ZAMANLAR**.
-- Profil kartındaki etiket açıkça *"son 1 yıl"* diyor
-- (public-profile-view.tsx:157). Paketteki sayıyı oraya koymak 4 kat büyük bir
-- rakamı "son 1 yıl" diye göstermek olurdu.
--
-- ⚠ Hazır bir alanı "yakın görünüyor" diye kullanmak, yavaşlığı düzeltirken
-- ekrana yanlış bilgi yazmaktır. Paket doğru soruyu cevaplayacak şekilde
-- genişletildi.
--
-- ── DEĞİŞİKLİK ─────────────────────────────────────────────────────────────
-- Payload'a `total_ms_1y` eklenir. Üretici zaten `recap_listening_summary`
-- çağırıyor; ikinci bir çağrı **cron içinde** yapılır — kullanıcı beklemez.
-- Maliyet cron'a taşınır, sayfa 0 sorguya iner.
--
-- ⚠ ESKİ PAKETLER: `total_ms_1y` yoksa okuyucu taraf null görür ve **eski
-- RPC yoluna düşer** (yedek yol korunur). Cron bir sonraki turda doldurur.
-- Bu, "paket yoksa canlı hesap yapma" kuralının istisnası DEĞİL: paket var,
-- yalnız yeni alanı henüz yok — geçiş dönemi.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE. Mevcut payload alanları
-- korunur, yalnız bir anahtar eklenir.

create or replace function public.build_user_stats_pkg(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_summary record;
  v_1y      record;
  v_genres  jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Tam geçmiş yolu: p_from NULL. (engine.ts getDashboardStats ile aynı biçim.)
  select s.total_tracks, s.total_artists, s.total_ms
    into v_summary
  from public.recap_listening_summary(p_user_id, null, now()) s
  limit 1;

  if v_summary is null then
    return false;
  end if;

  -- ── 0195: son 1 yıl — profil kartının gerçekten sorduğu soru ──
  -- Cron içinde ikinci bir çağrı; kullanıcı bunu beklemez.
  select s.total_ms
    into v_1y
  from public.recap_listening_summary(
         p_user_id,
         (now() - interval '365 days'),
         now()
       ) s
  limit 1;

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'genre', g.genre, 'play_count', g.play_count)
             order by g.play_count desc),
           '[]'::jsonb)
    into v_genres
  from public.user_genre_primary_counts(p_user_id) g;

  insert into public.user_stats_pkg (user_id, payload, generated_at)
  values (
    p_user_id,
    jsonb_build_object(
      'unique_tracks',  coalesce(v_summary.total_tracks, 0),
      'unique_artists', coalesce(v_summary.total_artists, 0),
      'total_ms',       coalesce(v_summary.total_ms, 0),
      -- ⚠ TÜM ZAMANLAR değil: profil kartı "son 1 yıl" diyor.
      'total_ms_1y',    coalesce(v_1y.total_ms, 0),
      'genres',         v_genres
    ),
    now()
  )
  on conflict (user_id) do update
    set payload      = excluded.payload,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

comment on function public.build_user_stats_pkg(uuid) is
  'user_stats_pkg uretici. Mevcut RPC leri CAGIRIR (mantigi kopyalamaz). '
  '0195: payload a total_ms_1y eklendi — profil karti "son 1 yil" diyor, '
  'total_ms ise TUM ZAMANLAR. Yanlis alani kullanmak yavasligi duzeltirken '
  'ekrana yanlis sayi yazmak olurdu. Veri yoksa paket YAZMAZ.';

grant execute on function public.build_user_stats_pkg(uuid) to authenticated, service_role;
