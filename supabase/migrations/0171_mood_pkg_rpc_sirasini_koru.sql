-- ============================================================================
-- 0171 — `build_mood_pkg`: RPC'nin SIRASINI koru (0169 forward-fix)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4
--
-- ── 🔴 SESSİZ SIRA HATASI — ölçümle yakalandı ──────────────────────────────
-- 0169'daki üretici, `mood_playlist`'ten gelen satırları kendi
-- `order by m.score desc, m.play_count desc` ifadesiyle sıralıyordu. Bu,
-- §12.4'ün "üretici RPC'yi ÇAĞIRIR, mantığını KOPYALAMAZ" kuralının ihlali:
-- `mood_playlist` eşit skorlu şarkılar için deterministik bir tie-breaker
-- taşımıyor, dolayısıyla kendi ORDER BY'ımız sırayı RPC'ninkinden AYIRIYORDU.
--
-- Eski üreticinin kaymasi, sıra sıra ölçüldü (2026-08-01, kimlikli):
--
--   gece3        0 / 50 satır kaydı   ← hiç bozulmuyordu
--   gecesurus    4 / 50
--   gunduz       5 / 50
--   sabah       11 / 50
--   odak        12 / 50
--
-- ⚠ İÇERİK DOĞRUYDU — track_id kümesi 50/50 eşleşiyordu. Bozuk olan yalnız
-- SIRAYDI. Tam sessiz hata sınıfı: kullanıcı listeyi görür, yanlış bir şey
-- fark etmez, ama sayfadaki sıra ile Spotify'a yazılan sıra FARKLI olurdu.
--
-- ⚠ Bunu INTERSECT YAKALAMADI (küme semantiği mükerrer satırları teke
-- indiriyor). `with ordinality` ile SIRA SIRA karşılaştırınca çıktı.
-- Yeni paketlerde doğruluk kontrolü SIRALI yapılmalı.
--
-- ── ÇÖZÜM ──────────────────────────────────────────────────────────────────
-- `with ordinality` ile RPC'nin kendi satır sırası (`ord`) yakalanır ve
-- `jsonb_agg(... order by m.ord)` ile aynen korunur. Üretici artık sıralama
-- hakkında HİÇBİR varsayım yapmıyor.
--
-- ⚠ `with ordinality` kolon listesi RPC'nin dönüş imzasıyla BİREBİR aynı
-- olmalı ve `ord` EN SONA gelir. Kolon atlanırsa değerler sessizce kayar
-- (paket #7'de aynı tuzak `pg_get_function_result` ile önlendi).
--
-- GERİ ALINABİLİR: Yalnız CREATE OR REPLACE FUNCTION. Şema DEĞİŞMİYOR,
-- veri SİLİNMİYOR. Mevcut paketler bir sonraki cron turunda düzelir.
-- ============================================================================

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

  if p_mood_key not in ('gece3', 'gecesurus', 'gunduz', 'sabah', 'odak') then
    raise exception 'gecersiz mood_key: %', p_mood_key;
  end if;

  -- ⚠ `order by m.ord`: RPC'nin KENDİ sırası. Kendi ORDER BY'ımızı yazmak
  -- sırayı RPC'ninkinden ayırır (0169'un hatası, ölçümle yakalandı).
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',    m.track_id,
             'title',       m.title,
             'artist_name', m.artist_name,
             'album',       m.album,
             'image_url',   m.image_url,
             'play_count',  m.play_count)
             order by m.ord),
           '[]'::jsonb)
    into v_tracks
  from public.mood_playlist(p_user_id, p_mood_key, 50) with ordinality m(
    track_id, title, artist_name, album, image_url, play_count, score, ord
  );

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
  'mood_pkg uretici (TEK mood). mood_playlist RPC sini CAGIRIR ve SIRASINI with ordinality ile AYNEN korur (0171 forward-fix). Limit 50 = MOOD_TRACK_LIMIT. Veri yoksa paket YAZMAZ.';

-- İzinler (§4.5) — 0169 ile aynı, CREATE OR REPLACE grant'ları korur ama
-- migration tek başına çalıştırılabilir olsun diye tekrarlanıyor.
grant execute on function public.build_mood_pkg(uuid, text) to authenticated, service_role;
