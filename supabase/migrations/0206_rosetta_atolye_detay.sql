-- ============================================================================
-- 0206 — Rosetta atölye: playlist detay sorguları
-- ============================================================================
-- 0205 şemayı kurdu; bu migration detay sayfasının okuma yollarını ekler:
--   · `rosetta_playlist_tracks` — listenin içeriği + bekçi kararı + kullanıcı kararı
--   · `rosetta_playlist_offenders` — "bu listenin havasını bozanlar"
--
-- ⚠ Öneri ("yakışacak şarkılar") YOK: Efendim "öneri algoritmasını şimdi kurma"
-- dedi. Mevcut `rosetta_suggest` (0197/0198) geçici olarak o rolü doldurur;
-- gerçek algoritma ayrı bir işte gelecek.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız `create or replace function`. Tablo/veri DEĞİŞMİYOR. İdempotent.
-- ============================================================================

-- ── 1. Playlist içeriği + kararlar ─────────────────────────────────────────
-- Detay sayfasının ana listesi. Bekçi skorunu BURADA hesaplamıyoruz: 300
-- şarkılık bir listede 300 `rosetta_gate` çağrısı sayfayı kilitlerdi. Skor
-- yalnız "bozanlar" sorgusunda, sınırlı sayıda satır için hesaplanır.
create or replace function public.rosetta_playlist_tracks(
  p_user_id     uuid,
  p_playlist_id uuid
)
returns table (
  track_id     uuid,
  title        text,
  artist_name  text,
  image_url    text,
  duration_ms  integer,
  track_pos    integer,
  decision     text,
  synced_at    timestamptz
)
language sql
stable
security definer
set search_path = public
as $function$
  select t.id, t.title,
         case when array_length(t.artists,1) > 0 then t.artists[1] else null end,
         t.image_url, t.duration_ms, pt.position,
         d.decision, d.synced_at
  from public.playlist_tracks pt
  join public.tracks t on t.id = pt.track_id
  join public.playlists p on p.id = pt.playlist_id
  left join public.rosetta_track_decision d
         on d.track_id = pt.track_id
        and d.playlist_id = pt.playlist_id
        and d.user_id = p_user_id
  where pt.playlist_id = p_playlist_id
    and p.user_id = p_user_id
    and (p_user_id is not distinct from auth.uid() or auth.role() = 'service_role')
  order by pt.position;
$function$;

comment on function public.rosetta_playlist_tracks(uuid, uuid) is
  'Rosetta atolyesi (0206): playlist icerigi + kullanici karari. Bekci skoru BURADA hesaplanmaz (300 sarkilik listede 300 gate cagrisi sayfayi kilitler) - o rosetta_playlist_offenders''da.';

grant execute on function public.rosetta_playlist_tracks(uuid, uuid) to authenticated, service_role;

-- ── 2. "Bu listenin havasını bozanlar" ─────────────────────────────────────
-- Bekçiyi listedeki HER şarkıya karşı çalıştırır, eşiğin altında kalanları
-- döndürür. `rosetta_gate` (0197 + 0204) zaten kırmızı çizgi, sınıf eşiği ve
-- dönem eğilimini uyguluyor — burada tekrar edilmez.
--
-- ⚠ `keep` işaretli şarkı ASLA dönmez. Kullanıcı "bu kalıcı" dediyse bekçi ne
-- derse desin susar (Efendim: "bu şarkı kalıcıdır ... olan şarkı kaldırılmak
-- istenmez"). Bunu çağırana bırakmak, bir gün birinin unutmasına açık kapı
-- bırakırdı — burada ZORLANIR.
--
-- ⚠ `p_limit`: gate çağrısı ucuz değil. Sınırsız bırakılsaydı 300 şarkılık
-- listede 300 çağrı olurdu.
create or replace function public.rosetta_playlist_offenders(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer default 25
)
returns table (
  track_id     uuid,
  title        text,
  artist_name  text,
  image_url    text,
  score        numeric,
  verdict      text,
  reason       text
)
language sql
stable
security definer
set search_path = public
as $function$
  with aday as (
    select t.id, t.title,
           case when array_length(t.artists,1) > 0 then t.artists[1] else null end as sanatci,
           t.image_url
    from public.playlist_tracks pt
    join public.tracks t on t.id = pt.track_id
    join public.playlists p on p.id = pt.playlist_id
    where pt.playlist_id = p_playlist_id
      and p.user_id = p_user_id
      and (p_user_id is not distinct from auth.uid() or auth.role() = 'service_role')
      -- "Bu kalici" denmis sarki bozan sayilmaz — kullanicinin karari kazanir.
      and not exists (
        select 1 from public.rosetta_track_decision d
        where d.user_id = p_user_id and d.playlist_id = p_playlist_id
          and d.track_id = t.id and d.decision = 'keep'
      )
      -- Zaten "cikar" denmis olan tekrar sunulmaz.
      and not exists (
        select 1 from public.rosetta_track_decision d
        where d.user_id = p_user_id and d.playlist_id = p_playlist_id
          and d.track_id = t.id and d.decision = 'remove'
      )
  ),
  karar as (
    select a.*, public.rosetta_gate(p_user_id, p_playlist_id, a.id) as g
    from aday a
  )
  select k.id, k.title, k.sanatci, k.image_url,
         (k.g->>'score')::numeric,
         k.g->>'verdict',
         coalesce(k.g->'reasons'->>0, '')
  from karar k
  -- `unknown` DISARIDA: bekci karar veremediginde bu "bozuyor" demek DEGIL.
  -- Iceri alinsaydi imzasiz etiketler yuzunden tum liste "bozan" gorunurdu.
  where k.g->>'verdict' in ('rejected','weak')
  order by (k.g->>'score')::numeric nulls last
  limit greatest(p_limit, 1);
$function$;

comment on function public.rosetta_playlist_offenders(uuid, uuid, integer) is
  'Rosetta atolyesi (0206): listenin havasini bozan sarkilar (bekci rejected|weak). keep isaretli sarki ASLA donmez (kullanici karari bekciyi yener) - burada ZORLANIR, cagirana birakilmaz. unknown DISARIDA: karar verilemedi != bozuyor.';

grant execute on function public.rosetta_playlist_offenders(uuid, uuid, integer) to authenticated, service_role;
