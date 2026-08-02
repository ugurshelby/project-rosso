-- ============================================================================
-- 0182 — A8: büyüme serisi playlist ID ile eşleşsin (ad VEYA URI)
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P1 (A8)
--
-- ── SORUN (2026-08-02 ölçüldü) ─────────────────────────────────────────────
-- 0177'nin `playlist_growth_series(uuid, text)` imzası TEK bir `playlist_uri`
-- alıyor. Ama Spotify export'unda playlist URI'si yok: `playlist_uri` sütunu
-- kimi satırda playlist ADI, kimi satırda gerçek URI tutuyor (bkz. 0180).
--
-- 112 playlist'in kaçı eşleşiyor:
--   yalnız ad ile           : 21
--   yalnız URI ile          : 13
--   ad VEYA URI (0180 gibi) : 30   ← doğru olan
--
-- Yani tek parametreli çağrı en iyi ihtimalle 21 listede çalışır; A1 aynı
-- sayfada 30 listede tarih gösterirken A8 grafiği 9'unda sessizce boş kalırdı.
-- İki özellik aynı veriden besleniyor, eşleştirmeleri ayrışamaz.
--
-- ── ÇÖZÜM ──────────────────────────────────────────────────────────────────
-- Yeni AŞIRI YÜKLEME (overload): `playlist_growth_series(uuid, uuid)` playlist
-- ID alır ve eşleştirmeyi 0180 ile birebir aynı yapar.
--
-- ⚠ Eski `(uuid, text)` imzası SİLİNMEDİ — "tüm kütüphane" görünümü (p_playlist_uri
-- = NULL) onu kullanıyor ve o çağrının eşleştirmeye ihtiyacı yok. Silmek geri
-- alınamaz bir değişiklik olurdu (§4.4/1); iki imza yan yana yaşar.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE + yeni imza. Veri dokunulmadı.

create or replace function public.playlist_growth_series(
  p_user_id uuid,
  p_playlist_id uuid
)
returns table(
  month date,
  added_count bigint,
  cumulative_count bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with pl as (
    select p.name, p.platform_id
    from public.playlists p
    where p.id = p_playlist_id and p.user_id = p_user_id
  ),
  monthly as (
    select date_trunc('month', pte.added_at)::date as m,
           count(*) as n
    from public.playlist_track_events pte
    join pl on (
          pte.playlist_uri = pl.name
       or pte.playlist_uri = 'spotify:playlist:' || pl.platform_id
    )
    where pte.user_id = p_user_id
      and pte.added_at is not null
    group by 1
  )
  select m,
         n,
         -- Kümülatif DB tarafında (0178'in tip dersi: açıkça ::bigint).
         (sum(n) over (order by m rows between unbounded preceding and current row))::bigint
  from monthly
  order by m;
end;
$$;

comment on function public.playlist_growth_series(uuid, uuid) is
  'A8 — tek playlist''in büyüme serisi, ID ile. Eşleştirme ad VEYA URI '
  '(0180 ile aynı kural): 112 listeden 30''u eşleşir. Eşleşmeyende boş döner, '
  'UI hiç render etmez.';

grant execute on function public.playlist_growth_series(uuid, uuid) to authenticated, service_role;
