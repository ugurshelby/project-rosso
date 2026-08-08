-- ============================================================================
-- 0212 — Rosetta fonksiyonları kaldırıldı
-- ============================================================================
-- Rosetta üründen tamamen çıkarıldı (2026-08-04, Efendim kararı). Arayüz, API
-- rotaları ve `src/lib/rosetta` silindi; artık bu fonksiyonları çağıran kod
-- YOK. Çağrısı olmayan `security definer` fonksiyon bırakmak gereksiz yüzey
-- demektir — düşürülüyorlar.
--
-- Mobil `rosetta_playlist_tracks`'i kullanıyordu → 0211'de `playlist_tracks_page`
-- ile değiştirildi ve canlıda ÖLÇÜLDÜ (201 şarkılık listede 201 satır, sıralı).
-- Bu migration ondan SONRA gelmeli; sırası korunmalıdır.
--
-- ── TABLOLAR DÜŞÜRÜLMÜYOR ──────────────────────────────────────────────────
-- 9 Rosetta tablosunda 79 satır kullanıcı verisi var (manifesto 1, anayasa 39,
-- etiket 33, not 6). Tablo düşürmek GERİ ALINAMAZ (CLAUDE.md §4.4) ve ayrı bir
-- onay ister. Fonksiyonlar gidince tablolar erişilemez kabuk olarak kalır;
-- kullanıcı hiçbir yerden göremez. Silinmeleri ayrıca kararlaştırılacak.
--
-- ── GERİ ALINABİLİR Mİ ─────────────────────────────────────────────────────
-- Fonksiyon tanımları `supabase/migrations/0196-0210`'da duruyor — gerekirse
-- oradan yeniden kurulabilir. VERİ kaybı YOK. `if exists` ile idempotent.
-- ============================================================================

drop function if exists public.rosetta_add_custom_tag(uuid, text, text);
drop function if exists public.rosetta_annotation_candidates(uuid, integer);
drop function if exists public.rosetta_artist_candidates(uuid, integer);
drop function if exists public.rosetta_build_tag_signature(uuid, text);
drop function if exists public.rosetta_external_suggestions(uuid, uuid, integer);
drop function if exists public.rosetta_pending_sync(uuid, uuid);
drop function if exists public.rosetta_playlist_candidates(uuid, integer);
drop function if exists public.rosetta_playlist_dna(uuid, uuid, integer);
drop function if exists public.rosetta_playlist_offenders(uuid, uuid, integer);
drop function if exists public.rosetta_playlist_tracks(uuid, uuid);
drop function if exists public.rosetta_refresh_draft_classes(uuid);
drop function if exists public.rosetta_seed_constitution(uuid);
drop function if exists public.rosetta_seed_tags(uuid);
drop function if exists public.rosetta_suggest(uuid, uuid, integer);
drop function if exists public.rosetta_track_affinity(uuid, jsonb);
drop function if exists public.rosetta_workshop_playlists(uuid);

-- `rosetta_gate` EN SONA: yukarıdakilerden bazıları (offenders, suggest) onu
-- çağırıyordu. Önce düşürülseydi bağımlılık hatası verirdi.
drop function if exists public.rosetta_gate(uuid, uuid, uuid);
