-- ============================================================================
-- 0200 — fix: rosetta_seed_constitution sınıflandırma heuristiği
-- ============================================================================
-- 0199 canlıda 39 anayasa üretti ama sınıflandırma İKİ yerde yanlıştı.
-- Ölçümle yakalandı (2026-08-03), iddia değil.
--
-- ── HATA 1: sanatçı payı HEP ~0 çıkıyordu (hesap hatası) ───────────────────
-- 0199'daki ifade:
--     cross join lateral (select count(*) over (partition by t.artists[1]) cnt) x
-- `cross join lateral` her satır için TEK satırlık bir alt sorgu açıyor;
-- pencere fonksiyonu o tek satır üzerinde çalışıp hep 1 dönüyor.
--
-- Ölçülen sonuç: Saye 0.029 · Anadolu Rock 0.059 · Metalcore 0.005
-- Gerçek değerler: Saye 0.943 · Anadolu Rock 0.706 · Metalcore 0.014
--
-- SONUÇ: `en_buyuk_pay >= 0.60` koşulu HİÇ tetiklenmedi → 'artist' sınıfı
-- kimseye atanmadı. `Saye` (33/35 Elyas & Taha) 'genre' oldu.
--
-- ÇÖZÜM: sanatçı sayımı ayrı bir CTE'de (group by playlist, sanatçı),
-- sonra max(n)/sum(n). Doğrulandı:
--   now I'm become the death 0.960 · Saye 0.943 · Anadolu Rock 0.706
--   sonraki değer 0.444 (Soundtracks) — 0.60 eşiğinde net boşluk var.
--
-- ── HATA 2: 'genre' eşiği atmosfer listelerini yutuyordu ───────────────────
-- `tepe_tur >= 0.50` tek başına yetersiz: `Amalfi` tepe 0.65 ama yalnız
-- 5 TÜR ÇEŞİDİ var — o bir Akdeniz lounge ATMOSFER listesi, tür listesi değil.
--
-- Ölçüm, gerçek tür listelerinin hem yüksek tepe hem GENİŞ çeşitlilik
-- taşıdığını gösterdi:
--   Türkçe Pop 0.73 / 10 çeşit   ✓ tür
--   TrapSoul   0.66 / 12 çeşit   ✓ tür
--   Underground 0.58 / 12 çeşit  ✓ tür
--   Metalcore  0.52 / 18 çeşit   ✓ tür
--   Amalfi     0.65 /  5 çeşit   ✗ ATMOSFER (dar)
--   Anadolu Rock 0.59 / 5 çeşit  ✗ zaten 'artist' (Cem Karaca %71)
--
-- ÇÖZÜM: 'genre' = tepe >= 0.50 AND tur_cesidi >= 8.
-- Dar ve yoğun liste tür değil atmosferdir.
--
-- ⚠ CLAUDE.md §4.4 — 0199 uygulanmış; DÜZENLENMEZ, forward-fix yazılır.
--
-- ⚠ VERİ DÜZELTMESİ DE GEREKİYOR: 0199 zaten 39 satır yazdı ve `on conflict
-- do nothing` yüzünden yeniden çalıştırmak onları düzeltmez. Bu migration
-- YALNIZ taslak satırları (kullanıcının dokunmadıklarını) günceller:
-- purpose IS NULL AND red_lines = '[]' olanlar = hiç elle düzenlenmemiş.
-- Kullanıcı emeği KORUNUR.
--
-- GERİ ALINABİLİR: fonksiyon CREATE OR REPLACE; veri düzeltmesi yalnız
-- dokunulmamış taslak satırların `class` alanını değiştirir (veri SİLMEZ).
-- ============================================================================

create or replace function public.rosetta_seed_constitution(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_n integer := 0;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  perform public.rosetta_seed_tags(p_user_id);

  with mine as (
    select p.id, p.name
    from public.playlists p
    where p.user_id = p_user_id
      and (p.description is null or p.description <> 'Rosso · kişisel arşiv')
  ),
  -- ⚠ FIX 1: sanatci sayimi AYRI CTE'de. 0199'daki `count(*) over` ifadesi
  -- cross join lateral icinde tek satir gorup hep 1 donuyordu.
  sanatci_say as (
    select m.id, t.artists[1] sanatci, count(*) n
    from mine m
    join public.playlist_tracks pt on pt.playlist_id = m.id
    join public.tracks t on t.id = pt.track_id
    group by m.id, t.artists[1]
  ),
  art as (
    select id, max(n)::numeric / nullif(sum(n),0) en_buyuk_pay
    from sanatci_say group by id
  ),
  gen_raw as (
    select m.id, sl.val slot,
           sum(coalesce((t.genre_data->'weights'->>((sl.ord-1)::int))::numeric, 0.3)) w
    from mine m
    join public.playlist_tracks pt on pt.playlist_id = m.id
    join public.tracks t on t.id = pt.track_id
    cross join lateral jsonb_array_elements_text(t.genre_data->'slots')
                       with ordinality sl(val, ord)
    where t.genre_data is not null
    group by m.id, sl.val
  ),
  -- ⚠ FIX 2: tur CESIDI de olculuyor — dar ve yogun liste TUR degil ATMOSFER
  gen_tot as (select id, sum(w) tot, count(*) cesit from gen_raw group by id),
  gen_top as (
    select g.id, g.slot, g.w / nullif(gt.tot,0) pay, gt.cesit,
           row_number() over (partition by g.id order by g.w desc) rn
    from gen_raw g join gen_tot gt on gt.id = g.id
  ),
  sz as (select playlist_id, count(*) n from public.playlist_tracks
         where playlist_id in (select id from mine) group by 1),
  pair as (
    select a.playlist_id a_id, b.playlist_id b_id, count(*) ortak
    from public.playlist_tracks a
    join public.playlist_tracks b
      on a.track_id = b.track_id and a.playlist_id <> b.playlist_id
    where a.playlist_id in (select id from mine)
      and b.playlist_id in (select id from mine)
    group by 1,2
  ),
  jac as (
    select p.a_id, p.b_id,
           round(100.0 * p.ortak / nullif(sa.n + sb.n - p.ortak, 0)) pct
    from pair p join sz sa on sa.playlist_id = p.a_id
                join sz sb on sb.playlist_id = p.b_id
  ),
  sib as (
    select j.a_id id,
           jsonb_agg(jsonb_build_object('playlist_id', j.b_id, 'overlap_pct', j.pct)
                     order by j.pct desc) siblings,
           (select m2.name from mine m2 where m2.id =
              (select j2.b_id from jac j2 where j2.a_id = j.a_id
                order by j2.pct desc limit 1)) en_yakin,
           max(j.pct) en_yuksek_pct
    from jac j where j.pct >= 15
    group by j.a_id
  ),
  karar as (
    select m.id, m.name,
           case
             -- Sira onemli: sanatci arsivi tur saflığından ONCE gelir.
             when coalesce(a.en_buyuk_pay,0) >= 0.60 then 'artist'
             when m.name ~* '(workout|spor|study|ders|araba|car|bariyere|ride)' then 'activity'
             -- ⚠ tepe VE cesit birlikte: dar+yogun = atmosfer, genis+yogun = tur
             when coalesce((select pay from gen_top g where g.id=m.id and g.rn=1),0) >= 0.50
              and coalesce((select cesit from gen_top g where g.id=m.id and g.rn=1),0) >= 8
               then 'genre'
             else 'mood'
           end sinif
    from mine m left join art a on a.id = m.id
  )
  insert into public.rosetta_constitution
    (user_id, playlist_id, class, seeking, siblings, dna_statement)
  select
    p_user_id, k.id, k.sinif,
    coalesce((select jsonb_agg(jsonb_build_object('tag', g.slot, 'weight', round(g.pay,2))
                               order by g.pay desc)
              from gen_top g where g.id = k.id and g.rn <= 3 and g.pay >= 0.10), '[]'::jsonb),
    coalesce(s.siblings, '[]'::jsonb),
    case when s.en_yakin is not null
      then 'Taslak: en yakin liste "' || s.en_yakin || '" (%' || s.en_yuksek_pct
           || ' ortusme). Bu listenin ondan farki ne? — sen doldur.'
      else 'Taslak: bu liste hicbir listeyle %15+ ortusmuyor — kendi adasinda. Silinirse ne kaybolur? — sen doldur.'
    end
  from karar k left join sib s on s.id = k.id
  on conflict (user_id, playlist_id) do nothing;

  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

comment on function public.rosetta_seed_constitution(uuid) is
  'Rosetta taslak anayasa uretici (0199, fix 0200). class/seeking/siblings/dna_statement URETIR; purpose ve red_lines URETMEZ. Sinif: artist(sanatci pay>=0.60) > activity(ad) > genre(tepe>=0.50 VE cesit>=8) > mood. Esikler 39 playlist olcumunden.';

-- ── VERİ DÜZELTMESİ: 0199'un yanlış yazdığı taslakları düzelt ──────────────
-- ⚠ YALNIZ dokunulmamış taslaklar: purpose IS NULL ve red_lines bos.
-- Kullanici bir kez elle duzenlediyse (purpose yazdiysa ya da kirmizi cizgi
-- koyduysa) o satira DOKUNULMAZ — kullanici emegi makine tahminine feda
-- edilmez (0199 sozlesmesi).
create or replace function public.rosetta_refresh_draft_classes(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_n integer := 0;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  with mine as (
    select p.id, p.name from public.playlists p
    where p.user_id = p_user_id
      and (p.description is null or p.description <> 'Rosso · kişisel arşiv')
  ),
  sanatci_say as (
    select m.id, t.artists[1] sanatci, count(*) n
    from mine m
    join public.playlist_tracks pt on pt.playlist_id = m.id
    join public.tracks t on t.id = pt.track_id
    group by m.id, t.artists[1]
  ),
  art as (select id, max(n)::numeric / nullif(sum(n),0) pay from sanatci_say group by id),
  gen_raw as (
    select m.id, sl.val slot,
           sum(coalesce((t.genre_data->'weights'->>((sl.ord-1)::int))::numeric, 0.3)) w
    from mine m
    join public.playlist_tracks pt on pt.playlist_id = m.id
    join public.tracks t on t.id = pt.track_id
    cross join lateral jsonb_array_elements_text(t.genre_data->'slots')
                       with ordinality sl(val, ord)
    where t.genre_data is not null
    group by m.id, sl.val
  ),
  gen as (
    select id, max(w)/nullif(sum(w),0) tepe, count(*) cesit
    from gen_raw group by id
  ),
  karar as (
    select m.id,
           case
             when coalesce(a.pay,0) >= 0.60 then 'artist'
             when m.name ~* '(workout|spor|study|ders|araba|car|bariyere|ride)' then 'activity'
             when coalesce(g.tepe,0) >= 0.50 and coalesce(g.cesit,0) >= 8 then 'genre'
             else 'mood'
           end sinif
    from mine m left join art a on a.id = m.id left join gen g on g.id = m.id
  )
  update public.rosetta_constitution c
     set class = k.sinif, updated_at = now()
    from karar k
   where c.user_id = p_user_id
     and c.playlist_id = k.id
     and c.class is distinct from k.sinif
     and c.purpose is null                      -- ⚠ elle doldurulmamis
     and coalesce(jsonb_array_length(c.red_lines),0) = 0;   -- ⚠ kirmizi cizgi yok

  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

comment on function public.rosetta_refresh_draft_classes(uuid) is
  'Rosetta: 0199un yanlis yazdigi TASLAK siniflarini duzeltir (0200). YALNIZ purpose IS NULL ve red_lines bos olan satirlara dokunur - kullanici emegi korunur. Veri SILMEZ.';

grant execute on function public.rosetta_seed_constitution(uuid)     to authenticated, service_role;
grant execute on function public.rosetta_refresh_draft_classes(uuid) to authenticated, service_role;
