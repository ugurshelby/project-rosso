-- ============================================================
-- 0247_gelen_eslesme_istekleri_rpc.sql
-- KIRIK 1 — `match_requests` hiçbir ekranda GÖSTERİLMİYORDU.
--
-- ⚠ ÖLÇÜLEN KIRIK (2026-08-06, Efendim'in testi):
--   Efendim /discover'da "Tanış"a bastı → `send_match_request` → satır yazıldı.
--   Karşı taraf bunu ASLA göremez. Ölçüm:
--     · `match_requests` kelimesi `src/` altında **0 kez** geçiyor
--     · DB'de 3 `pending` istek duruyor (zeynep/gizem/nazlı)
--     · `respond_match_request` RPC'si VAR (kabul/ret çalışır)
--     · ama LİSTELEYEN hiçbir RPC/sorgu yok
--
--   Yani sistem yarım: kabul mekanizması var, kabul edilecek şeyi gösteren
--   ekran yok. Keşfet'in ANA aksiyonunun karşılığı boşluğa düşüyordu.
--
-- ══ NEDEN RPC (doğrudan sorgu yerine) ═════════════════════════════════════
--   RLS zaten yeterli (`mr_select`: sender VEYA receiver görebiliyor), yani
--   listeleme doğrudan `.from('match_requests')` ile de yapılabilirdi.
--   RPC'yi uyum yüzdesi için yazıyorum: her satır için `pair_match_score`
--   çağırmak istemci tarafında **N+1** olurdu. Tek turda toplanıyor.
--
-- ⚠ `_affinity_pct(raw_score, NULL, NULL)` — 0239'daki TEK GÖSTERİM KAYNAĞI
--   kuralına uyar (O5). Keşfet ile aynı sayı, aynı fonksiyon, aynı girdi.
--   Ayrı bir yüzde hesabı yazmak iki yüzeyde farklı sayı üretirdi.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_incoming_match_requests(p_limit integer DEFAULT 50)
RETURNS TABLE(
  request_id     uuid,
  sender_id      uuid,
  username       citext,
  display_name   text,
  age            integer,
  bio            text,
  main_photo_path text,
  created_at     timestamptz,
  affinity_pct   integer,
  shared_rare    jsonb,
  shared_artist_count integer,
  shared_track_count  integer
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $function$
DECLARE
  v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT
    mr.id,
    mr.sender_id,
    sp.username,
    sp.display_name,
    date_part('year', age(sp.birth_date))::int,
    sp.bio,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = mr.sender_id
      ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    mr.created_at,
    -- ⚠ Keşfet ile AYNI kaynak (0239 O5): pair_match_score.raw_score
    public._affinity_pct(pm.raw_score, NULL, NULL),
    pm.shared_rare,
    pm.shared_artist_count,
    pm.shared_track_count
  FROM public.match_requests mr
  JOIN public.social_profiles sp ON sp.user_id = mr.sender_id
  CROSS JOIN LATERAL public.pair_match_score(v_me, mr.sender_id) pm
  WHERE mr.receiver_id = v_me
    AND mr.status = 'pending'
    -- Engellenen taraftan gelen istek gösterilmez (§3.4 hijyen).
    AND NOT public.are_blocked(v_me, mr.sender_id)
  ORDER BY mr.created_at DESC
  LIMIT GREATEST(1, LEAST(100, p_limit));
END;
$function$;

COMMENT ON FUNCTION public.get_incoming_match_requests(integer) IS
  'KIRIK 1: bana gelen bekleyen eslesme istekleri. match_requests hicbir ekranda '
  'gosterilmiyordu (src/ altinda 0 kez geciyordu). Uyum yuzdesi _affinity_pct ile '
  'Kesfet ile AYNI kaynaktan (0239 O5) — iki yuzeyde farkli sayi cikmasin.';

REVOKE EXECUTE ON FUNCTION public.get_incoming_match_requests(integer) FROM anon;

-- ── Gönderdiğim bekleyen istekler (Efendim "İstek gönderildi" durumunu
--    Keşfet dışında da görebilmeli; ayrıca geri çekme ihtiyacı doğarsa hazır) ──
CREATE OR REPLACE FUNCTION public.get_outgoing_match_requests(p_limit integer DEFAULT 50)
RETURNS TABLE(
  request_id     uuid,
  receiver_id    uuid,
  username       citext,
  display_name   text,
  main_photo_path text,
  status         text,
  created_at     timestamptz
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $function$
DECLARE
  v_me UUID := auth.uid();
BEGIN
  IF v_me IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT
    mr.id, mr.receiver_id, sp.username, sp.display_name,
    (SELECT ph.storage_path FROM public.profile_photos ph
      WHERE ph.user_id = mr.receiver_id
      ORDER BY ph.is_main DESC, ph.position ASC LIMIT 1),
    mr.status, mr.created_at
  FROM public.match_requests mr
  JOIN public.social_profiles sp ON sp.user_id = mr.receiver_id
  WHERE mr.sender_id = v_me
    AND mr.status = 'pending'
    AND NOT public.are_blocked(v_me, mr.receiver_id)
  ORDER BY mr.created_at DESC
  LIMIT GREATEST(1, LEAST(100, p_limit));
END;
$function$;

COMMENT ON FUNCTION public.get_outgoing_match_requests(integer) IS
  'KIRIK 1: gonderdigim bekleyen eslesme istekleri.';

REVOKE EXECUTE ON FUNCTION public.get_outgoing_match_requests(integer) FROM anon;
