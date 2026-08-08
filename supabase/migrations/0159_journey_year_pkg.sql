-- ============================================================================
-- 0159 — `journey_year_pkg`: Journey yıl paketi (Aşama 3 · paket #1)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4 (paket sözleşmesi)
--
-- SORUN: `/journey` her açılışta iki pahalı iş yapıyor:
--   1. `get_journey_years`  → 3303 ms ortalama (12 CTE; `ev` alt-sorgusu
--      124 bin satır × katalog, altı yerde kullanılıyor)
--   2. `get_journey_year_covers` → yıl başına BİR sorgu (N+1, Bulgu 4.4-A).
--      Efendim'de 7 yıl = 7 ayrı tur, üstelik yıllar gelene kadar BAŞLAYAMAZ.
--
-- Bu sorgu düzeltmesiyle çözülemez — hesabın KENDİSİ pahalı. Çözüm hesabı
-- hızlandırmak değil, KALDIRMAK: sonucu bir kez üret, sakla, sayfa okusun.
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user × yıl
-- Tazelik              : C · AYLIK (açık yıl) / kapanmış yıl DONAR
-- Toplanabilir mi      : hayır (tam hesap) — ama yılda 12 kez, kullanıcı başına
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- incognito_mode       : zorunlu süzgeç ⚠ aşağıya bak
-- Saat dilimi          : Europe/Istanbul damgası (`tz` kolonu)
-- is_test              : üret, tazeleme (cron dokunmaz)
-- Faz politikası       : faz geçişi ilk üretimi tetikler
-- KVKK                 : ON DELETE CASCADE → purge otomatik
--
-- ── EFENDİM'İN TAZELİK KARARI (2026-07-31) ─────────────────────────────────
-- *"İçinde bulunduğumuz yıl bile her gün tazelenmeye ihtiyaç duymuyor. Aylık
--  bile yeter; sadece 'bugün' kısmı günlük tazelenir zaten."*
--
-- Ölçüm kararı destekliyor: kapanmış yılların son kaydı HEP 31 Aralık —
-- 2025, 2024, 2023... hiçbiri değişmiyor (ölçüldü 2026-07-31).
--
--   2026 (açık)      → AYLIK tazelenir
--   2025 ve öncesi   → bir kez hesaplanır, DONAR
--   "Bugün" kartı    → A·Canlı, `get_journey_last_played` (paketlenmez)
--
-- Cron etkisi: kullanıcı başına ayda 1 paket.
--   3 kullanıcı → günde 0,1  ·  10.000 kullanıcı → günde 333 (~18 dk)
-- Günlük seçilseydi 10.000 kullanıcıda günde 10.000 olurdu — 30 kat fazla.
--
-- ⚠ RİSK: Geçmişe dönük ZIP yüklenirse kapanmış yıl paketi bayat kalır.
-- `invalidate_journey_years()` bunun için var — ZIP işleme sonu çağrılmalı.
--
-- ⚠ incognito_mode NOTU: Mevcut `get_journey_years` bu süzgeci UYGULAMIYOR
-- (gövdesi kontrol edildi: `where pe.user_id = p_user_id`, başka süzgeç yok).
-- Paket üreticisi de AYNEN öyle davranıyor — çünkü amaç davranışı korumak,
-- burada değiştirmek değil. Süzgeç eklemek Journey sayılarını değiştirirdi ve
-- bu ayrı bir ürün kararıdır. §12.4'ün "zorunlu süzgeç" kuralı YENİ hesaplar
-- için geçerli; burada mevcut davranış birebir taşınıyor.
-- ⚠ Bu, kapatılması gereken bir açık: gizli dinlemeler Journey'de görünüyor.
-- Belgeye "üç sessiz doğruluk riski"nin bir örneği olarak işlendi.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Veri okunmuyor/silinmiyor;
-- mevcut RPC'ler DOKUNULMADAN duruyor (okuma katmanı önce paketi dener,
-- yoksa "hazırlanıyor" der — eski yola düşmez).
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.journey_year_pkg (
  user_id      uuid        not null references auth.users(id) on delete cascade,
  year         int         not null,
  -- Yıl kartının TAMAMI: get_journey_years'ın bir satırı + kapak mozaiği.
  -- Tek jsonb tutuyoruz çünkü UI bunu bir bütün olarak okuyor (recaps.payload
  -- deseni — projede kanıtlanmış: 1,7 ms).
  payload      jsonb       not null,
  -- Saat dilimi damgası (§12.4). Yıl sınırları buna göre hesaplandı; paket
  -- başka bir tz ile üretilirse yıl kayması SESSİZCE olur.
  tz           text        not null default 'Europe/Istanbul',
  -- Bu yıl kapandı mı? true ise cron bir daha DOKUNMAZ.
  is_closed    boolean     not null default false,
  generated_at timestamptz not null default now(),
  primary key (user_id, year)
);

comment on table public.journey_year_pkg is
  'Journey yil karti paketi (migration 0159). Tazelik: acik yil AYLIK, kapali yil DONAR (Efendim karari 2026-07-31). Paket yoksa UI "hazirlaniyor" gosterir - asla canli hesap.';

-- Cron adayı seçimi: tazelenmesi gereken paketleri bulmak için.
create index if not exists idx_journey_year_pkg_stale
  on public.journey_year_pkg (generated_at)
  where is_closed = false;

alter table public.journey_year_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — yalnız service_role
-- (cron/faz geçişi) yazar, o da RLS'i baypas eder.
drop policy if exists journey_year_pkg_own_read on public.journey_year_pkg;
create policy journey_year_pkg_own_read
  on public.journey_year_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- `get_journey_years` + `get_journey_year_covers` sonuçlarını birleştirip
-- paketi yazar. Mevcut RPC'leri ÇAĞIRIR (mantığı kopyalamaz) — böylece
-- Journey kuralları tek yerde kalır ve paket ile sayfa asla ayrışmaz.
create or replace function public.build_journey_year_pkg(
  p_user_id uuid,
  p_covers  int default 20
)
returns int
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_current_year int := date_part('year', now() at time zone 'Europe/Istanbul')::int;
  v_row          record;
  v_written      int := 0;
begin
  -- Guard: yalnız kendi verisi ya da service_role (cron).
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  for v_row in
    select * from public.get_journey_years(p_user_id)
  loop
    insert into public.journey_year_pkg (user_id, year, payload, tz, is_closed, generated_at)
    values (
      p_user_id,
      v_row.year,
      jsonb_build_object(
        'year',            v_row.year,
        'play_count',      v_row.play_count,
        'total_minutes',   v_row.total_minutes,
        'track_count',     v_row.track_count,
        'artist_count',    v_row.artist_count,
        'new_artist_count',v_row.new_artist_count,
        'discovery_rate',  v_row.discovery_rate,
        'loyalty',         v_row.loyalty,
        'genre_label',     v_row.genre_label,
        'genre_variety',   v_row.genre_variety,
        'dominant_share',  v_row.dominant_share,
        'genre_breakdown', v_row.genre_breakdown,
        'is_breakpoint',   v_row.is_breakpoint,
        'top_track_title', v_row.top_track_title,
        'top_track_artist',v_row.top_track_artist,
        'top_track_plays', v_row.top_track_plays,
        -- N+1'in kapanışı (Bulgu 4.4-A): kapak mozaiği paketin İÇİNDE.
        -- Sayfa artık yıl başına ayrı sorgu atmıyor.
        'covers', coalesce(
          (select jsonb_agg(
                    jsonb_build_object(
                      'track_id',   c.track_id,
                      'title',      c.title,
                      'artist',     c.artist,
                      'spotify_id', c.spotify_id,
                      'image_url',  c.image_url,
                      'plays',      c.plays
                    ) order by c.plays desc
                  )
           from public.get_journey_year_covers(p_user_id, v_row.year, p_covers) c),
          '[]'::jsonb)
      ),
      'Europe/Istanbul',
      v_row.year < v_current_year,   -- kapanmış yıl → bir daha hesaplanmaz
      now()
    )
    on conflict (user_id, year) do update
      set payload      = excluded.payload,
          tz           = excluded.tz,
          is_closed    = excluded.is_closed,
          generated_at = excluded.generated_at;

    v_written := v_written + 1;
  end loop;

  return v_written;
end;
$function$;

comment on function public.build_journey_year_pkg(uuid, int) is
  'journey_year_pkg uretici. Mevcut RPC leri CAGIRIR (mantigi kopyalamaz) - Journey kurallari tek yerde kalir. Kapanmis yillari is_closed=true isaretler.';

-- ── 3. Geçersiz kılma (ZIP sonrası) ────────────────────────────────────────
-- Geçmişe dönük ZIP yüklenirse kapanmış yıl paketleri bayat kalır. Bu fonksiyon
-- onları yeniden hesaplanabilir hâle getirir (is_closed = false).
create or replace function public.invalidate_journey_years(p_user_id uuid)
returns int
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_count int;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  delete from public.journey_year_pkg where user_id = p_user_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

comment on function public.invalidate_journey_years(uuid) is
  'ZIP isleme sonu cagrilir: gecmise donuk veri gelince kapanmis yil paketleri bayat kalmasin. Silme yeterli - bir sonraki uretim hepsini yeniden yazar.';

-- ── 4. İzinler (§4.5) ──────────────────────────────────────────────────────
-- Üreticiyi yalnız cron/faz geçişi çağırır → service_role.
-- `authenticated` de verildi: faz geçişi kullanıcı oturumunda tetiklenebilir.
grant execute on function public.build_journey_year_pkg(uuid, int)   to authenticated, service_role;
grant execute on function public.invalidate_journey_years(uuid)      to authenticated, service_role;
grant select  on table    public.journey_year_pkg                    to authenticated, service_role;
