-- ============================================================================
-- 0169 — `mood_pkg`: /mood/[key] an listeleri (Aşama 3 · paket #6)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4
--
-- ── ⚠ ÖLÇÜM: kapsamın YARISI zaten çözülmüştü (CLAUDE.md §6.1) ─────────────
-- Belge bu paketi "🔴 1533 ms" diye tanımlıyordu ve asıl derdi `/mood` LİSTE
-- sayfasıydı (5 mood × 1533 ms ≈ 7,6 sn). O sorun **Bulgu 5.1-A kararıyla
-- zaten çözülmüş**: liste sayfası artık `getMoodPlaylist` çağırmıyor, yalnız
-- sabit kart sayısı gösteriyor (Efendim'in "50 sabit" ürün kararı).
--
-- Kalan tek yüzey `/mood/[key]` detay sayfası. Kimlikli ölçüm (2026-08-01):
--
--   gece3      3061 ms (soğuk) → tekrar  279 ms
--   gecesurus   351 ms
--   odak        300 ms
--   sabah       285 ms
--   gunduz      283 ms
--
-- Yani gerçek maliyet ~280-350 ms; ilk 3061 ms soğuk başlangıçtı (§11.4).
-- Efendim'in kararı: "yine de yap" — paket #3'teki "168 ms de olsa
-- iyileştirebiliyorsak yapalım" ilkesiyle aynı.
--
-- ── ⚠ EN KRİTİK KARAR: create-playlist API'si PAKETE BAĞLANMAZ ─────────────
-- `mood_playlist`'in İKİ çağıranı var (§12.3 taraması):
--   1. /mood/[key] sayfası          → PAKETE geçer  ✅
--   2. /api/mood/create-playlist    → RPC'de KALIR  ⛔
--
-- Sebep: create-playlist kullanıcının Spotify hesabına GERÇEK playlist yazıyor.
-- Pakete bağlansaydı kullanıcı "şu an" değil "gece yarısı üretilmiş" listeyi
-- Spotify'a yazardı — dış dünyaya taşan, GERİ ALINAMAZ bir bayatlık.
-- Sayfada bayat liste görmek kabul edilebilir; Spotify'a bayat yazmak değil.
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user × mood (5 sabit an)
-- Tazelik              : B · Günlük
-- Toplanabilir mi      : ❌ tam hesap (skor sıralaması toplanamaz)
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- Saat dilimi          : ⚠ Europe/Istanbul damgası ZORUNLU — mood seçimi
--                        saat dilimine bağlı (gece3 = 03:00 civarı). UTC'ye
--                        düşerse listeler 3 saat kayar ve KİMSE fark etmez.
-- is_test              : üret, tazeleme (cron dokunmaz)
-- KVKK                 : ON DELETE CASCADE → purge otomatik
--
-- ⚠ Gece yükü bu paketin en pahalı yanı: kullanıcı başına 5 satır.
-- 10.000 kullanıcıda günde 50.000 paket. Bugün 3 kullanıcı = 15 paket.
-- Ölçekte kuyruk/batch gerekliliği burada BAŞLAR (§Cron bütçesi).
--
-- ⚠ incognito_mode: Kaynak RPC'nin davranışı AYNEN korunuyor (üretici onu
-- ÇAĞIRIYOR, mantığı kopyalamıyor). 0159/0161/0163/0165/0167 aynı desen.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Mevcut RPC DOKUNULMUYOR.
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.mood_pkg (
  user_id      uuid        not null references auth.users(id) on delete cascade,
  mood_key     text        not null,
  -- [{track_id, title, artist_name, album, image_url, play_count}]
  payload      jsonb       not null,
  tz           text        not null default 'Europe/Istanbul',
  generated_at timestamptz not null default now(),
  primary key (user_id, mood_key)
);

comment on table public.mood_pkg is
  'Mood (an) listeleri paketi (migration 0169). /mood/[key] detay sayfasini besler. ⚠ /api/mood/create-playlist PAKETE BAGLANMAZ - Spotify a bayat liste yazmamak icin RPC de kalir. Tazelik: B-Gunluk.';

-- Cron adayı seçimi: bayat paketleri bulmak için.
create index if not exists idx_mood_pkg_stale
  on public.mood_pkg (generated_at);

alter table public.mood_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — service_role (cron) yazar.
drop policy if exists mood_pkg_own_read on public.mood_pkg;
create policy mood_pkg_own_read
  on public.mood_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- Mevcut RPC'yi ÇAĞIRIR (mantığı kopyalamaz) — mood skor/eşik kuralları tek
-- yerde kalır ve paket ile sayfa asla ayrışmaz.
--
-- ⚠ TEK MOOD üretir; runner beş mood için beş kez çağırır. Böylece bir mood'un
-- hatası diğer dördünü düşürmez (izolasyon, `pipeline` deseni).
create or replace function public.build_mood_pkg(p_user_id uuid, p_mood_key text)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_tracks jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Geçerli mood anahtarı mı? (kod ile DB'nin ayrışmasını engeller)
  if p_mood_key not in ('gece3', 'gecesurus', 'gunduz', 'sabah', 'odak') then
    raise exception 'gecersiz mood_key: %', p_mood_key;
  end if;

  -- ⚠ Limit 50 = `MOOD_TRACK_LIMIT` (mood.ts). Sayfanın istediğinin BİREBİR
  -- aynısı; paket eksik tutarsa sayfa sessizce daha az şarkı gösterir.
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',    m.track_id,
             'title',       m.title,
             'artist_name', m.artist_name,
             'album',       m.album,
             'image_url',   m.image_url,
             'play_count',  m.play_count)
             order by m.score desc, m.play_count desc),
           '[]'::jsonb)
    into v_tracks
  from public.mood_playlist(p_user_id, p_mood_key, 50) m;

  -- Veri yoksa paket YAZMA: "hazırlanıyor" ile "veri yok" ayrımı korunur.
  if jsonb_array_length(v_tracks) = 0 then
    return false;
  end if;

  insert into public.mood_pkg (user_id, mood_key, payload, tz, generated_at)
  values (p_user_id, p_mood_key, v_tracks, 'Europe/Istanbul', now())
  on conflict (user_id, mood_key) do update
    set payload      = excluded.payload,
        tz           = excluded.tz,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

comment on function public.build_mood_pkg(uuid, text) is
  'mood_pkg uretici (TEK mood). Mevcut mood_playlist RPC sini CAGIRIR. Limit 50 = MOOD_TRACK_LIMIT. Veri yoksa paket YAZMAZ.';

-- ── 3. İzinler (§4.5) ──────────────────────────────────────────────────────
grant execute on function public.build_mood_pkg(uuid, text) to authenticated, service_role;
grant select  on table    public.mood_pkg                   to authenticated, service_role;
