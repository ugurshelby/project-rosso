-- ============================================================================
-- 0172 — `playlists.last_viewed_at`: paket #7'nin ÖN KOŞULU
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4-C ③
--
-- Efendim'in kararı (2026-07-31): *"Playlist önerisi: yalnız son 30 günde
-- açılanlar."* Bu alan olmadan o karar uygulanamaz — bugün YOKTU.
--
-- ── ⚠ NEDEN GEREKLİ: ölçüldü (2026-08-01) ──────────────────────────────────
--   get_playlist_recommendations  →  5979 ms · tekrar 6163 ms
--   (soğuk başlangıç DEĞİL — iki koşumda da aynı; gerçek ve kalıcı maliyet)
--
--   Gerçek kullanıcıların playlist sayısı: 113
--   Hepsi paketlenirse gece yükü: 113 × ~6 sn ≈ **11 dakika**
--   Son 30 günde açılanlar süzülürse: ~15 × 6 sn ≈ **90 saniye**
--
-- ⚠ Dağılım çok dengesiz: 112 · 1 · 0. Yani tek kullanıcı gece yükünün
-- %99'unu üretiyor. Süzgeç olmadan bu paket ölçekte kırılır.
--
-- ── TASARIM ───────────────────────────────────────────────────────────────
-- `null` = hiç açılmamış. Cron bunları ATLAR; kullanıcı playlist'e girince
-- damga yazılır ve bir sonraki gece paketi üretilir. O ana kadar sayfa
-- "hazırlanıyor" gösterir (§12.4-A) — ilk ziyarette 6 sn ödemekten iyidir.
--
-- ⚠ Damgayı YAZMAK ayrı bir iş: `touch_playlist_viewed()` RPC'si aşağıda.
-- Sayfa açılışında fire-and-forget çağrılır; yazma başarısız olsa bile sayfa
-- açılmalı (öneriler süs, §recommendations.ts).
--
-- GERİ ALINABİLİR: yalnız ADD COLUMN (nullable) + CREATE FUNCTION/INDEX.
-- Veri kaybı YOK, mevcut satırlar `null` alır.
-- ============================================================================

alter table public.playlists
  add column if not exists last_viewed_at timestamptz;

comment on column public.playlists.last_viewed_at is
  'Kullanicinin playlist detayini son acma zamani. NULL = hic acilmamis. playlist_reco_pkg cron u yalniz son 30 gunde acilanlara paket uretir (Efendim karari 2026-07-31): 113 playlist x 6 sn = 11 dk yerine ~15 x 6 sn = 90 sn.';

-- Cron aday seçimi bu indeksten faydalanır (son 30 gün süzgeci).
create index if not exists idx_playlists_last_viewed_at
  on public.playlists (last_viewed_at desc nulls last);

-- ── Damga yazıcı ───────────────────────────────────────────────────────────
-- ⚠ Sahiplik kontrolü ZORUNLU: kullanıcı başkasının playlist'inin damgasını
-- güncelleyememeli (IDOR). RLS zaten var ama bu fonksiyon SECURITY DEFINER,
-- yani RLS'i atlar — kontrolü elle yapıyoruz.
create or replace function public.touch_playlist_viewed(p_playlist_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  update public.playlists
     set last_viewed_at = now()
   where id = p_playlist_id
     and user_id = auth.uid();   -- ⚠ IDOR koruması: yalnız kendi playlist'i
end;
$function$;

comment on function public.touch_playlist_viewed(uuid) is
  'Playlist detay sayfasi acilisinda son-goruntulenme damgasi yazar. IDOR korumali (yalniz auth.uid() in kendi playlist i). playlist_reco_pkg cron aday secimi bunu kullanir.';

-- ── İzinler (§4.5) ─────────────────────────────────────────────────────────
-- ⚠ service_role'e GEREKMEZ: bu fonksiyon `auth.uid()` ile çalışıyor, cron
-- onu çağırmaz (cron okur, kullanıcı yazar).
grant execute on function public.touch_playlist_viewed(uuid) to authenticated;
