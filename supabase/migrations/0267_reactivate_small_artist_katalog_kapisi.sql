-- 0267 — `reactivate_small_artist_pending`: KATALOG GENİŞLEMESİ KAPISI
--
-- Efendim'in kararı (2026-08-11):
--   "Eğer katalog genişlemediyse ve yeterli şarkısı olmayan artistler
--    kataloga eklenme sonrasında yeterli şarkı sayısına ulaşmadıysa
--    denenip durmasın. Yani yeni bir kullanıcı geldi zipini yükledi veya
--    mevcut kullanıcılar sanatçıya ait katalogda olmayan yeni şarkılar
--    dinlemediyse denenmemeli."
--
-- ═══════════════════════════════════════════════════════════════════
-- ÖLÇÜM (2026-08-11, canlı)
-- ═══════════════════════════════════════════════════════════════════
--   Bekleyen                            : 2.064 track · 1.576 sanatçı
--   5 track eşiğini geçen               : 0        ← iş her turda rows=0
--   Dağılım                             : 1.165 sanatçı TEK şarkılı,
--                                         en çoğu 4
--   Bekleyen sanatçılara YENİ track
--     · son 7 günde                     : 4
--     · son 30 günde                    : 1.795
--
-- Yani iş günde ~129 kez koşuyor ama girdisi haftada birkaç satır
-- değişiyor. Turların ezici çoğunluğu kanıtlanmış biçimde boşuna.
--
-- ═══════════════════════════════════════════════════════════════════
-- 🔴 NEDEN ZAMAN DEĞİL DE KATALOG?
-- ═══════════════════════════════════════════════════════════════════
-- `genre_runner.py`'de kayıtlı bir ders var: bu iş daha önce
-- **zamana göre** seyreltilmek istendi ("son 24 saatte tur var mı?").
-- Koşul `pipeline_runs`'tan okunuyordu ama o kayıt HER turda yazıldığı
-- için koşul ilk turdan sonra hep "yapıldı" dedi ve iş **bir daha hiç
-- çalışmadı**. Sessizce ölen bakım işi, pahalı çalışandan kötüdür.
--
-- Bu migration o tuzağa DÜŞMEZ: kapı saate değil **kataloğun kendisine**
-- bakar. Yeni şarkı geldiyse iş koşar, gelmediyse koşmaz. Sinyal işin
-- kendi girdisidir — dışarıdan bir sayaca bağlı değildir.
--
-- Somut olarak: bekleyen bir sanatçıya ait **en yeni track'in
-- `created_at`'i**, bu fonksiyonun son gerçek turundan sonraysa iş koşar.
-- Damga YALNIZ gerçekten tarama yapıldığında yazılır.
--
-- 🚫 Eşik (5) DEĞİŞTİRİLMEDİ. Ölçüm gösterdi ki bu kayıtlar zaten
--    aranıp Deezer'da bulunamamış (`small_artist_no_match`); eşiği
--    düşürmek onları geri getirmez — sorun eşik değil KAYNAK.
--
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ `algo_params` KULLANILMADI — ölçülerek elendi
-- ═══════════════════════════════════════════════════════════════════
-- İlk tasarımda damga `algo_params`'a yazılacaktı. Şema okununca
-- `value` kolonunun **`real`** (4 bayt kayan nokta) olduğu görüldü ve
-- canlıda ölçüldü:
--
--   gerçek epoch : 1786405873
--   `real`'e yazılınca : 1786410000   → **4.127 saniye İLERİ** (~69 dk)
--
-- `real` ~7 anlamlı basamak tutar; Unix epoch 10 basamaklı. Damga
-- geleceğe kayacağı için o pencerede eklenen şarkılar SESSİZCE atlanırdı
-- — kaçınmaya çalıştığımız tuzağın ta kendisi. Bu yüzden damga kendi
-- tablosunda, gerçek `timestamptz` olarak tutulur.

CREATE TABLE IF NOT EXISTS public.maintenance_watermark (
  job_key      text PRIMARY KEY,
  last_scan_at timestamptz NOT NULL DEFAULT to_timestamp(0),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.maintenance_watermark IS
  'Bakim islerinin "nereye kadar tarandi" damgasi. 0267: algo_params.value '
  '`real` oldugu icin epoch saklamaya UYGUN DEGIL (olculdu: 4.127 sn ileri '
  'kayiyor) — bu tablo gercek timestamptz tutar.';

-- Yalnız service_role yazar; kullanıcıya dönük bir yüzeyi yok.
ALTER TABLE public.maintenance_watermark ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.maintenance_watermark FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.maintenance_watermark TO service_role;

INSERT INTO public.maintenance_watermark (job_key)
VALUES ('small_artist_reactivate')
ON CONFLICT (job_key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.reactivate_small_artist_pending()
RETURNS integer
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
declare
  cleared         integer;
  v_last_scan     timestamptz;
  v_newest_track  timestamptz;
begin
  -- ── 1) ERKEN ÇIKIŞ (0194) ────────────────────────────────────────────
  -- Pending track yoksa yapacak iş de yok.
  if not exists (
    select 1 from public.tracks
    where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
    limit 1
  ) then
    return 0;
  end if;

  -- ── 2) 🔴 KATALOG KAPISI (0267) ──────────────────────────────────────
  -- Bekleyen sanatçılara son taramadan BU YANA yeni track geldi mi?
  -- Gelmediyse eşiği geçen de olamaz — tarama matematiksel olarak boşuna.
  select last_scan_at
    into v_last_scan
  from public.maintenance_watermark
  where job_key = 'small_artist_reactivate';

  v_last_scan := coalesce(v_last_scan, to_timestamp(0));

  -- Bekleyen sanatçıların kataloğundaki en yeni track.
  -- ⚠ `idx_tracks_first_artist` (0263) bu JOIN'i taşıyor.
  with pending_artists as (
    select distinct artists[1] as artist
    from public.tracks
    where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
      and artists is not null
      and array_length(artists, 1) > 0
  )
  select max(t.created_at)
    into v_newest_track
  from public.tracks t
  join pending_artists pa on pa.artist = t.artists[1];

  -- Katalog genişlemediyse çık. Efendim'in şartı tam olarak budur.
  if v_newest_track is null or v_newest_track <= v_last_scan then
    return 0;
  end if;

  -- ── 3) SAYIM (0194 — JOIN'li, korelasyonlu alt sorgu DEĞİL) ──────────
  with pending_artists as (
    select distinct artists[1] as artist
    from public.tracks
    where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
      and artists is not null
      and array_length(artists, 1) > 0
  ),
  counts as (
    select t.artists[1] as artist, count(*) as n
    from public.tracks t
    join pending_artists pa on pa.artist = t.artists[1]
    group by t.artists[1]
  ),
  eligible as (select artist from counts where n >= 5)
  update public.tracks
  set genre_pending_reason = null
  where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
    and artists[1] in (select artist from eligible);

  get diagnostics cleared = row_count;

  -- ── 4) Kapıyı ilerlet — YALNIZ gerçek tarama yapıldığında ────────────
  -- ⚠ Bu satır adım 3'ten SONRA: tarama yapılmadan damga atılırsa iş
  --   sessizce ölür (yukarıdaki ders). Damga "tarandı" demektir.
  -- ⚠ Damga `v_newest_track` (taranan en yeni track) olur, `now()` DEĞİL:
  --   tarama sırasında eklenen bir track `now()` ile atlanırdı.
  update public.maintenance_watermark
  set last_scan_at = v_newest_track,
      updated_at   = now()
  where job_key = 'small_artist_reactivate';

  return cleared;
end;
$function$;

COMMENT ON FUNCTION public.reactivate_small_artist_pending() IS
  'Az-track''li sanatçının track sayısı 5''i geçince pending işaretini temizler. '
  '0194: erken çıkış + JOIN''li sayım. '
  '0267 (Efendim): KATALOG KAPISI — bekleyen sanatçılara son taramadan beri '
  'yeni track gelmediyse hiç taramaz. Kapı ZAMANA değil KATALOĞA bakar; '
  'sinyal işin kendi girdisidir, bu yüzden "sessizce ölme" riski yoktur.';

REVOKE EXECUTE ON FUNCTION public.reactivate_small_artist_pending() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.reactivate_small_artist_pending() TO service_role;

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — davranışı sınar, parametreyi değil
-- ═══════════════════════════════════════════════════════════════════
-- ⚠ Nöbetçi fonksiyonun SONUCUNU ölçer, parametresini değil. İki tur koşar:
--     1. tur — damga epoch 0, yani kapı AÇIK → taramalı, damga ilerlemeli
--              (ilerlemezse iş bir daha hiç koşmaz: "sessizce ölme" tuzağı)
--     2. tur — katalog değişmedi → kapı KAPALI olmalı, 0 dönmeli, damga
--              aynı kalmalı (yoksa kapı hiç çalışmıyor demektir)
--   Ayrıca damganın GELECEKTE olmadığı ve bekleyen sayısının tutarlı
--   kaldığı sınanır. Test verisi yaratılmaz — canlı katalog üstünde ölçer.
DO $$
DECLARE
  v_ilk       integer;
  v_ikinci    integer;
  v_damga_1   timestamptz;
  v_damga_2   timestamptz;
  v_pending   integer;
  v_bekleyen_once integer;
  v_bekleyen_sonra integer;
BEGIN
  SELECT count(*) INTO v_pending FROM public.tracks
  WHERE genre_pending_reason IN ('artist_too_small','small_artist_no_match');

  IF v_pending = 0 THEN
    RAISE NOTICE '0267 nobetci ATLANDI: bekleyen kayit yok, kapi sinanamaz';
    RETURN;
  END IF;

  v_bekleyen_once := v_pending;

  -- 1. tur: kapı açık (damga epoch 0) → taramalı ve damgayı ilerletmeli
  v_ilk := public.reactivate_small_artist_pending();

  SELECT last_scan_at INTO v_damga_1 FROM public.maintenance_watermark
  WHERE job_key = 'small_artist_reactivate';

  IF v_damga_1 IS NULL OR v_damga_1 <= to_timestamp(0) THEN
    RAISE EXCEPTION
      '0267 KIRIK: tarama yapildi ama damga ilerlemedi — is bir daha hic kosmaz';
  END IF;

  -- 🔴 Damga GELECEKTE olmamali (algo_params `real` tuzagi tam buydu):
  --    ileri kaymis damga, sonradan eklenen sarkilari sessizce atlatirdi.
  IF v_damga_1 > now() THEN
    RAISE EXCEPTION '0267 KIRIK: damga GELECEKTE (%) — yeni sarkilar atlanir', v_damga_1;
  END IF;

  -- 2. tur: katalog degismedi → kapi KAPALI olmali
  v_ikinci := public.reactivate_small_artist_pending();

  SELECT last_scan_at INTO v_damga_2 FROM public.maintenance_watermark
  WHERE job_key = 'small_artist_reactivate';

  IF v_damga_2 IS DISTINCT FROM v_damga_1 THEN
    RAISE EXCEPTION '0267 KIRIK: katalog degismeden damga degisti (% -> %)',
      v_damga_1, v_damga_2;
  END IF;

  IF v_ikinci <> 0 THEN
    RAISE EXCEPTION '0267 KIRIK: katalog degismeden % satir aktive edildi', v_ikinci;
  END IF;

  -- 🔴 REGRESYON: kapi bekleyen kayitlari YANLISLIKLA temizlememeli.
  --    1. tur olcumde 0 satir aktive etmeli (hicbiri 5 esigini gecmiyor).
  SELECT count(*) INTO v_bekleyen_sonra FROM public.tracks
  WHERE genre_pending_reason IN ('artist_too_small','small_artist_no_match');

  IF v_bekleyen_sonra <> v_bekleyen_once - v_ilk THEN
    RAISE EXCEPTION '0267 KIRIK: bekleyen sayisi tutarsiz (% -> %, aktive=%)',
      v_bekleyen_once, v_bekleyen_sonra, v_ilk;
  END IF;

  RAISE NOTICE '0267 nobetci gecti: 1.tur aktive=% · 2.tur=0 (kapi kapandi) · damga=%',
    v_ilk, v_damga_1;
END;
$$;
