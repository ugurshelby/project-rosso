-- ============================================================================
-- 0199 — Rosetta: anayasa TASLAK üretici (Beta · v3)
-- ============================================================================
-- Plan: docs/plans/05-rosetta-muzik-isletim-sistemi.md §5
--
-- ── NE ─────────────────────────────────────────────────────────────────────
-- Kullanıcının playlist'leri için ÖLÇÜMDEN taslak anayasa üretir. Amaç:
-- kullanıcı hiçbir şey doldurmadan sistem çalışır durumda olsun; doldurdukça
-- keskinleşsin. (Soğuk başlangıç yok — 0196 §1.3.)
--
-- ── ⚠ NE ÜRETİLİR, NE ÜRETİLMEZ ────────────────────────────────────────────
--   class          → ÜRETİLİR (ölçülebilir heuristik, aşağıda gerekçeli)
--   seeking        → ÜRETİLİR (baskın tür slotları)
--   siblings       → ÜRETİLİR (Jaccard ≥ %15 çakışma)
--   dna_statement  → ÜRETİLİR (çakışmadan türetilmiş taslak cümle)
--   purpose        → ÜRETİLMEZ ⛔ kullanıcı doldurur ("neden var" ölçülemez)
--   red_lines      → ÜRETİLMEZ ⛔ kullanıcı doldurur ("asla girmez" ölçülemez)
--
-- Ölçümden çıkarılamayan alanı üretmek, kullanıcının niyetini uydurmak olur.
-- Boş bırakılır ve UI'da "sen doldur" olarak gösterilir.
--
-- ── ⚠ SINIF EŞİKLERİ ÖLÇÜLDÜ (2026-08-03, 39 playlist) ─────────────────────
-- Eşikler uydurulmadı; gerçek dağılıma bakılarak seçildi:
--
--   en_buyuk_sanatci_pay ≥ 0.60 → 'artist'
--     ölçüm: now I'm become the death 0.96 · Saye 0.94 · Anadolu Rock 0.71
--     sonraki değer 0.44 (Soundtracks) — 0.60'ta net bir boşluk var.
--
--   tepe_tur_pay ≥ 0.50 → 'genre'
--     ölçüm: Anadolu Rock 0.59 · now I'm become 0.56 · I'm the man 0.55
--            Bilemiyorum Altan 0.54 · Saye/explicit 0.53
--
--   ad bağlam kelimesi içeriyorsa → 'activity' (workout/study/araba/spor)
--   üstteki hiçbiri değilse       → 'mood' (en güvenli varsayılan)
--
-- ⚠ Taslak YANLIŞ olabilir — kullanıcı UI'dan değiştirir. Amaç doğru tahmin
-- değil, boş ekran yerine düzenlenebilir bir başlangıç vermek.
--
-- ── ⚠ VAR OLAN ANAYASAYI EZMEZ ─────────────────────────────────────────────
-- `on conflict do nothing` — kullanıcı bir kez dokunduysa taslak üretici bir
-- daha karışmaz. Kullanıcı emeği makine tahminine feda edilmez.
--
-- GERİ ALINABİLİR: yalnız CREATE FUNCTION + INSERT ... ON CONFLICT DO NOTHING.
-- Mevcut satır GÜNCELLENMEZ, silinmez.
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

  -- Çip sözlüğü yoksa önce onu kur (0196) — bağımlılık sessizce kırılmasın.
  perform public.rosetta_seed_tags(p_user_id);

  with mine as (
    select p.id, p.name
    from public.playlists p
    where p.user_id = p_user_id
      and (p.description is null or p.description <> 'Rosso · kişisel arşiv')
  ),
  -- Sanatçı yoğunluğu: en büyük sanatçının payı
  art as (
    select m.id,
           max(x.cnt)::numeric / nullif(count(*),0) en_buyuk_pay
    from mine m
    join public.playlist_tracks pt on pt.playlist_id = m.id
    join public.tracks t on t.id = pt.track_id
    cross join lateral (
      select count(*) over (partition by t.artists[1]) cnt
    ) x
    group by m.id
  ),
  -- Tür slotu ağırlıkları (0196'da ölçüldü: slots/weights hizalı)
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
  gen_tot as (select id, sum(w) tot from gen_raw group by id),
  gen_top as (
    select g.id, g.slot, g.w / nullif(gt.tot,0) pay,
           row_number() over (partition by g.id order by g.w desc) rn
    from gen_raw g join gen_tot gt on gt.id = g.id
  ),
  -- Çakışma (Jaccard) — kardeş playlist tespiti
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
           coalesce(a.en_buyuk_pay, 0) sanatci_pay,
           coalesce((select pay from gen_top g where g.id = m.id and g.rn = 1), 0) tur_pay,
           case
             -- ⚠ Sıra önemli: sanatçı arşivi tür saflığından ÖNCE gelir.
             -- `Saye` hem 0.94 sanatçı hem 0.53 tür — ama o bir sanatçı arşivi.
             when coalesce(a.en_buyuk_pay,0) >= 0.60 then 'artist'
             when m.name ~* '(workout|spor|study|ders|araba|car|bariyere|ride)' then 'activity'
             when coalesce((select pay from gen_top g where g.id=m.id and g.rn=1),0) >= 0.50
               then 'genre'
             else 'mood'
           end sinif
    from mine m left join art a on a.id = m.id
  )
  insert into public.rosetta_constitution
    (user_id, playlist_id, class, seeking, siblings, dna_statement)
  select
    p_user_id,
    k.id,
    k.sinif,
    -- seeking: baskın 3 tür slotu, ağırlığıyla. Tür çipi sözlükte olmayabilir;
    -- kullanıcı UI'dan duygu/mekân çipleriyle değiştirir. Amaç boş bırakmamak.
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
  on conflict (user_id, playlist_id) do nothing;   -- ⚠ kullanici emegini EZMEZ

  get diagnostics v_n = row_count;
  return v_n;
end;
$function$;

comment on function public.rosetta_seed_constitution(uuid) is
  'Rosetta taslak anayasa uretici (0199). class/seeking/siblings/dna_statement URETIR; purpose ve red_lines URETMEZ (olcumden cikarilamaz, kullanici doldurur). on conflict do nothing = kullanici emegini ezmez. Esikler 39 playlist olcumunden (2026-08-03).';

grant execute on function public.rosetta_seed_constitution(uuid) to authenticated, service_role;
