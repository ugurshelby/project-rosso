-- ============================================================================
-- 0187 — A3: Beğeni → taste ağırlığı
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P2 (A3)
-- Plan metni: *"A3 — Beğeni → taste skoru — **ağırlık bu pakette belirlenir**."*
--
-- Plan ağırlığı belirlemeyi bu pakete bırakmış. Ölçerek belirledim.
--
-- ── ÖLÇÜM 1: beğeni, ağırlığın tekrarı mı? (2026-08-02, canlı) ─────────────
--   Beğenilen şarkıların ort. ağırlığı : 33,10
--   Genel ortalama                     : 27,45
--   → yalnız 1,21 kat. Beğeni büyük ölçüde dinlemeyle ÖRTÜŞÜYOR.
--
-- 2.583 ağırlık satırının 1.822'si (%70,5) zaten beğenili. Yani beğeniyi
-- doğrudan ağırlığa çarpan olarak eklemek, çoğunlukla zaten ağır olanı daha
-- da ağırlaştırırdı — zengini zenginleştiren, ayırt etmeyen bir sinyal.
--
-- ── ÖLÇÜM 2: asıl değer NEREDE (kararı bu belirledi) ───────────────────────
--   Aktif beğeni (unlike edilmemiş)         : 2.662
--   Ağırlık tablosunda VAR                  : 1.822
--   **Ağırlık tablosunda YOK**              :   828   ← buradaymış
--   Katalogda hiç yok                       :    12
--
-- `user_track_weights` bir eşiğin üstünü tutuyor (ölçüldü: en az play_count=10).
-- 828 şarkıyı kullanıcı beğenmiş ama yeterince çalmamış → taste profili onları
-- HİÇ GÖRMÜYOR. 801'inin türü biliniyor, 41 farklı tür taşıyorlar.
--
-- İşte A3'ün kattığı şey bu: "az dinledim ama sevdim" sinyali. Zaten çok
-- dinlenen şarkıya beğeni bonusu vermek gürültü; hiç görülmeyene ses vermek
-- bilgi.
--
-- ── SEÇİLEN AĞIRLIK ────────────────────────────────────────────────────────
-- Beğenilmiş ama eşik altında kalan şarkı, ağırlık tablosuna **taban ağırlıkla**
-- girer: `LIKE_FLOOR = 2.0`. Neden 2,0:
--   • Ortalama ağırlık 27,45 — beğeni tek başına ortalamaya yakın bir yer
--     hak etmiyor (kullanıcı çalmamış, sadece işaretlemiş).
--   • Ama 0 da değil: bir "orta (4-15 çalma)" grubunun ölçülen ort. ağırlığı
--     0,50 idi; beğeni onun ~4 katı bir varlık gösterir.
--   • Tür vektörüne girmesine yeter, dominant türü ezmesine yetmez.
--
-- ⚠ 2,0 bir kalibrasyon parametresi. Bugün TEK kullanıcının verisinden
-- türetildi (beğeni verisi olan tek kullanıcı var). Yeniden ölç (§6.1).
--
-- ── NEDEN AYRI FONKSİYON, compute_user_track_weights DEĞİŞTİRİLMEDİ ────────
-- O fonksiyon (0033) taste'in çekirdeği ve dört ayrı yerden çağrılıyor.
-- Beğeni katkısını AYRI ve İSTEĞE BAĞLI bir adım yapmak, bozulursa taste'in
-- tamamını değil yalnız bu katmanı etkiler. Çağrı sırası: önce ağırlıklar,
-- sonra bu.
--
-- ── UYGULAMA SONRASI ÖLÇÜM (2026-08-02) ────────────────────────────────────
--   Ağırlık satırı : 2.583 → 2.895   (+312)
--   Eklenen        : 312 · atlanan 475 (merge_key çakışması — aynı şarkının
--                    remaster/single kopyası zaten tabloda)
--   Beğeni satırlarının ort. ağırlığı : 2,0000 (tam taban, doğru)
--   Yanlışlıkla evergreen             : 0
--   İkinci çalıştırma                 : 0 eklendi → idempotent ✓
--
-- ⚠ DÜRÜST SONUÇ — beklediğim kadar büyük etki YOK:
-- 312 satırın 294'ünün türü biliniyor, 29 farklı tür taşıyorlar ve
-- **29'unun da hepsi zaten tür vektöründe var**. Yani A3 vektöre YENİ TÜR
-- eklemiyor; yalnız mevcut türlerin ağırlık dağılımını inceden kaydırıyor
-- (vektör boyu 50 → 50 kaldı).
--
-- Beklentim "828 şarkı 41 tür getirir" idi; ölçüm 312 şarkı / 0 yeni tür
-- dedi. Fark iki yerden: (a) 475'i merge_key ile zaten vardı, (b) kullanıcı
-- beğendiği türleri zaten dinliyor. Bu bir başarısızlık değil, sinyalin
-- gerçek boyutu — ve tam da bu yüzden ağırlık DÜŞÜK seçildi. Yüksek bir
-- çarpan verseydim var olmayan bir zenginliği taklit etmiş olurdum.
--
-- Geri alınabilirlik: yalnız yeni fonksiyon + INSERT (mevcut satır güncellenmez,
-- `on conflict do nothing`). Veri silinmez.

create or replace function public.apply_liked_songs_weight(p_user_id uuid)
returns table(
  inserted_count bigint,
  skipped_existing bigint
)
language plpgsql
volatile
security definer
set search_path to 'public'
as $$
declare
  -- Beğenilmiş ama az dinlenmiş şarkının taban ağırlığı. Ölçümle seçildi.
  like_floor constant numeric := 2.0;
  v_inserted bigint;
  v_total bigint;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Kullanıcının GÜNCEL beğeni durumu: aynı şarkı like/unlike edilmiş olabilir,
  -- son olay geçerlidir (0176'daki user_liked_track_ids ile aynı mantık).
  with son_durum as (
    select distinct on (l.spotify_uri) l.spotify_uri, l.event_type, l.occurred_at
    from public.liked_songs_events l
    where l.user_id = p_user_id
    order by l.spotify_uri, l.occurred_at desc
  ),
  aktif as (
    select replace(spotify_uri, 'spotify:track:', '') as sid, occurred_at
    from son_durum
    where event_type = 'liked'
  ),
  -- Beğenili VE katalogda VAR ama ağırlık tablosunda YOK olanlar.
  eksik as (
    select distinct on (mk)
           t.id as track_id,
           t.title,
           coalesce(t.artists[1], '') as artist,
           a.occurred_at,
           -- ⚠ merge_key ifadesi 0033 ile BİREBİR aynı olmalı. Farklı
           -- normalize edersem aynı şarkı iki satır olur ve ağırlık bölünür.
           -- (İlk yazımda regexp'i birleşik metne uygulamıştım — yanlıştı.)
           lower(regexp_replace(coalesce(t.title,''), '\s+', ' ', 'g'))
             || '|' || lower(coalesce(t.artists[1],'')) as mk
    from aktif a
    join public.tracks t on t.spotify_id = a.sid
    where not exists (
      select 1 from public.user_track_weights w
      where w.user_id = p_user_id and w.representative_track_id = t.id
    )
    -- Aynı merge_key'e düşen iki farklı beğeni varsa (remaster/single) en
    -- eskisi kalsın: "ne zaman sevdim" sorusunun cevabı ilk olaydır.
    order by mk, a.occurred_at asc
  ),
  eklendi as (
    insert into public.user_track_weights (
      user_id, representative_track_id, merge_key, title, artist,
      play_count, raw_weight, decayed_weight, is_evergreen, final_weight,
      first_played_at, last_played_at
    )
    select
      p_user_id,
      e.track_id,
      e.mk,
      e.title,
      e.artist,
      0,            -- çalınmadı: play_count dürüstçe 0
      like_floor,
      like_floor,
      false,        -- beğeni evergreen yapmaz — o dinleme sürekliliği demek
      like_floor,
      e.occurred_at,
      e.occurred_at
    from eksik e
    on conflict (user_id, merge_key) do nothing
    returning 1
  )
  select (select count(*) from eklendi), (select count(*) from eksik)
  into v_inserted, v_total;

  inserted_count := coalesce(v_inserted, 0);
  skipped_existing := coalesce(v_total, 0) - coalesce(v_inserted, 0);
  return next;
end;
$$;

comment on function public.apply_liked_songs_weight(uuid) is
  'A3 — beğenilmiş ama dinleme eşiğini geçmemiş şarkıları taste ağırlığına '
  'taban değerle (2.0) katar. ÖLÇÜM: 2.662 aktif beğeninin 828''i ağırlık '
  'tablosunda yoktu; taste profili onları hiç görmüyordu. Zaten ağır olana '
  'bonus VERMEZ (beğeni orada ağırlığın tekrarı — 1,21 kat). '
  'play_count=0 dürüstçe kalır. Ağırlık kalibrasyon parametresi — YENİDEN ÖLÇ.';

grant execute on function public.apply_liked_songs_weight(uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Taste yenileme zincirine kat
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠ SIRA ÖNEMLİ: ağırlıklardan SONRA, tür vektöründen ÖNCE.
--   compute_user_track_weights → tabloyu sıfırlayıp yeniden kurar
--   apply_liked_songs_weight   → beğeni satırlarını EKLER  ← burası
--   compute_user_genre_vector  → tabloyu okuyup vektör üretir
-- Yanlış sıraya koyarsam beğeni satırları ya silinir ya da vektöre geç kalır.
--
-- Diğer beş adım 0038'deki hâliyle birebir korundu.
create or replace function public.refresh_user_taste(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  perform compute_user_track_weights(p_user_id);
  -- A3 (0187): beğenilmiş ama eşik altı şarkılar taban ağırlıkla girer.
  -- Beğeni verisi olmayan kullanıcıda 0 satır ekler — zararsız.
  perform apply_liked_songs_weight(p_user_id);
  perform compute_user_behavioral_signals(p_user_id);
  perform compute_user_genre_vector(p_user_id);
  perform compute_user_mainstream(p_user_id);
  perform compute_user_identity(p_user_id);
  perform materialize_user_top_strips(p_user_id, 20);
end;
$$;

comment on function public.refresh_user_taste(uuid) is
  'Taste yenileme orkestratörü. 0187: apply_liked_songs_weight (A3) eklendi — '
  'ağırlıklardan SONRA, tür vektöründen ÖNCE.';

revoke execute on function public.refresh_user_taste(uuid) from public, anon;
grant execute on function public.refresh_user_taste(uuid) to authenticated, service_role;
