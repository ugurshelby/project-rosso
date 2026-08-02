-- ============================================================================
-- 0190 — P6 kalibrasyon yardımcı RPC'leri
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P6
--
-- `scripts/wrapped-duygu-kalibrasyon.mjs` bu iki fonksiyonu okur. Kalibrasyon
-- tek seferlik bir iş değil: yeni bir Wrapped geldiğinde yeniden koşturulacak
-- (§6.1 — karar anında yeniden ölç). Bu yüzden scriptin bağımlılıkları da
-- migration olarak kalıcı.
--
-- ⚠ Bu dosya canlıya uygulandıktan SONRA diske yazıldı (numara taramasında
-- 189→191 boşluğu olarak yakalandı). `apply_migration` diske yazmaz; ikisi
-- ayrı adım, ikisi de şart (CLAUDE.md §4.4).
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Veri yazılmaz.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) Tür bazlı düz sayım — ⚠ KALİBRASYONDA KULLANILMADI
-- ─────────────────────────────────────────────────────────────────────────────
-- İlk yaklaşımdı ve YANLIŞ sonuç verdi: bir şarkı hem "pop" hem "alternatif"
-- taşıyınca iki duyguya birden tam pay veriyordu → toplam %165 çıktı.
-- Doğrusu track_genre_plays_2025 (aşağıda): pay şarkı içinde bölüşülür.
--
-- Fonksiyon yine de duruyor çünkü "hangi tür kaç kez dinlendi" başlı başına
-- geçerli bir soru — yalnız duygu yüzdesi hesabı için uygun değil.
create or replace function public.genre_play_counts_2025(p_user_id uuid)
returns table(
  genre text,
  play_count bigint,
  total_plays bigint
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
  with p as (
    select pe.id, pe.track_id
    from public.play_events pe
    where pe.user_id = p_user_id
      and pe.played_at >= '2025-01-01'::timestamptz
      and pe.played_at <  '2026-01-01'::timestamptz
  ),
  toplam as (select count(*)::bigint as n from p),
  sayim as (
    select g as tur, count(*)::bigint as n
    from p
    join public.tracks t on t.id = p.track_id
    cross join lateral unnest(t.genres) g
    group by g
  )
  select s.tur, s.n, (select n from toplam)
  from sayim s
  order by s.n desc;
end;
$$;

comment on function public.genre_play_counts_2025(uuid) is
  'P6 yardımcı — 2025 tür bazlı dinleme sayıları. ⚠ Duygu yüzdesi hesabı için '
  'UYGUN DEĞİL: çok etiketli şarkıyı birden çok sayar (ölçüldü, toplam %165). '
  'O iş için track_genre_plays_2025 kullanılır.';

grant execute on function public.genre_play_counts_2025(uuid) to service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) Şarkı bazlı sayım — kalibrasyonun GERÇEKTEN kullandığı
-- ─────────────────────────────────────────────────────────────────────────────
-- Tür DİZİSİ bazında gruplu döner. Script her dinlemenin 1 birimini o
-- şarkının türleri arasında bölüştürür → toplam asla %100'ü aşmaz.
create or replace function public.track_genre_plays_2025(p_user_id uuid)
returns table(
  genres text[],
  play_count bigint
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
  select coalesce(t.genres, '{}'::text[]) as g,
         count(*)::bigint
  from public.play_events pe
  join public.tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
    and pe.played_at >= '2025-01-01'::timestamptz
    and pe.played_at <  '2026-01-01'::timestamptz
  group by coalesce(t.genres, '{}'::text[]);
end;
$$;

comment on function public.track_genre_plays_2025(uuid) is
  'P6 kalibrasyon yardımcısı — 2025 dinlemeleri, tür DİZİSİ bazında gruplu. '
  'Şarkı başına pay bölüşümü için gerekli (bkz. genre_play_counts_2025 notu).';

grant execute on function public.track_genre_plays_2025(uuid) to service_role;
