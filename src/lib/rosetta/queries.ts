import 'server-only'

import { createClient } from '@/lib/supabase/server'
import type { Json } from '@rosso/shared-types'
import type {
  GateResult,
  GateVerdict,
  ManifestoPayload,
  PendingSyncRow,
  PlaylistClass,
  RedLine,
  RosettaAnnotation,
  RosettaConstitution,
  RosettaTag,
  SeekingTag,
  SiblingRef,
  SuggestRow,
  TagFacet,
  TrackDecision,
  WorkshopPlaylist,
} from './types'

/**
 * Rosetta veri erişimi — tüm sorgular burada.
 *
 * RLS (0196) kullanıcıyı zaten kendi verisine kilitliyor; buradaki
 * `user_id` filtreleri ikinci savunma hattıdır, tek savunma değil.
 */

/** Playlist kartı + anayasası — Anayasalar sekmesini besler. */
export interface ConstitutionRow extends RosettaConstitution {
  playlist_name: string
  track_count: number | null
}

export async function getConstitutions(userId: string): Promise<ConstitutionRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('rosetta_constitution')
    .select(
      'playlist_id, class, purpose, red_lines, seeking, dna_statement, siblings, updated_at, playlists!inner(name, track_count)',
    )
    .eq('user_id', userId)

  if (error || !data) return []

  // ⚠ `jsonb` kolonları TS'e `Json` olarak gelir; şekilleri DB'de değil bizde
  // tanımlı (0196 sözleşmesi). `unknown` üzerinden daraltmak zorunlu — `any`
  // yasak (project rules §1).
  return data.map((row) => {
    const pl = row.playlists as unknown as { name: string; track_count: number | null }
    return {
      playlist_id: row.playlist_id,
      class: row.class as PlaylistClass,
      purpose: row.purpose,
      red_lines: (row.red_lines ?? []) as unknown as RedLine[],
      seeking: (row.seeking ?? []) as unknown as SeekingTag[],
      dna_statement: row.dna_statement,
      siblings: (row.siblings ?? []) as unknown as SiblingRef[],
      updated_at: row.updated_at,
      playlist_name: pl?.name ?? '—',
      track_count: pl?.track_count ?? null,
    }
  })
}

/** Çip sözlüğü, facet'e göre gruplu. */
export async function getTags(userId: string): Promise<Record<TagFacet, RosettaTag[]>> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('rosetta_tag')
    .select('tag_key, facet, label, is_system, signature, anchor_count, computed_at')
    .eq('user_id', userId)
    .order('label')

  // ⚠ 4 facet (0203). Eski facet'ler ('technical','color','space','season')
  // migration'da taşındı; buraya düşen satır olmamalı. Yine de bilinmeyen bir
  // facet gelirse sessizce ELENİR — çökmek yerine görünmez olmak doğrusu,
  // çünkü kullanıcı SQL ile elle satır eklemiş olabilir.
  const grouped = {
    emotion: [],
    context: [],
    atmosphere: [],
    sound: [],
  } as Record<TagFacet, RosettaTag[]>

  for (const row of data ?? []) {
    const facet = row.facet as TagFacet
    if (grouped[facet]) grouped[facet].push(row as unknown as RosettaTag)
  }
  return grouped
}

/**
 * Kullanıcının kendi çipini ekler.
 *
 * ⚠ `tag_key` normalizasyonu DB tarafında (0203) — burada TEKRAR yapılmaz.
 * İki yerde normalize edilseydi biri değişince diğeri sessizce sapardı ve
 * aynı çip iki anahtarla bölünürdü (imza da bölünür).
 */
export async function addCustomTag(
  userId: string,
  label: string,
  facet: TagFacet,
): Promise<string | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_add_custom_tag', {
    p_user_id: userId,
    p_label: label,
    p_facet: facet,
  })
  if (error || !data) return null
  return data as string
}

export async function getManifesto(userId: string): Promise<ManifestoPayload> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('rosetta_manifesto')
    .select('payload')
    .eq('user_id', userId)
    .maybeSingle()

  return (data?.payload ?? {}) as ManifestoPayload
}

export async function saveManifesto(userId: string, payload: ManifestoPayload): Promise<boolean> {
  const supabase = await createClient()
  const { error } = await supabase.from('rosetta_manifesto').upsert({
    user_id: userId,
    // ManifestoPayload'ın index imzası yok; `jsonb` kolonu `Json` bekliyor.
    payload: payload as unknown as Json,
    updated_at: new Date().toISOString(),
  })
  return !error
}

/**
 * Etiketleme akışı için aday şarkılar: kullanıcının en çok dinlediği ama
 * HENÜZ etiketlenmemiş parçalar.
 *
 * ⚠ `unknown` reason_start ve 30 sn altı dinlemeler elenir — bunlar gerçek
 * dinleme değil (ölçüldü: 104 kayıt, biri tek günde 35 kez takılı kalmış bir
 * cihaz). Etiketleme akışına gürültü sokmamalı.
 */
export interface AnnotationCandidate {
  track_id: string
  title: string
  artist_name: string | null
  image_url: string | null
  play_count: number
}

export async function getAnnotationCandidates(
  userId: string,
  limit = 30,
): Promise<AnnotationCandidate[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_annotation_candidates', {
    p_user_id: userId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as AnnotationCandidate[]
}

export interface ArtistCandidate {
  artist_id: string
  artist_name: string
  image_url: string | null
  play_count: number
  track_count: number
}

export async function getArtistCandidates(
  userId: string,
  limit = 30,
): Promise<ArtistCandidate[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_artist_candidates', {
    p_user_id: userId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as ArtistCandidate[]
}

export interface PlaylistCandidate {
  playlist_id: string
  name: string
  image_url: string | null
  track_count: number | null
  has_annotation: boolean
}

export async function getPlaylistCandidates(
  userId: string,
  limit = 60,
): Promise<PlaylistCandidate[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_playlist_candidates', {
    p_user_id: userId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as PlaylistCandidate[]
}

export async function getAnnotations(
  userId: string,
  targetType: RosettaAnnotation['target_type'],
): Promise<RosettaAnnotation[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('rosetta_annotation')
    .select(
      'id, target_type, target_id, tags, energy, hour_hint, season, story, is_anchor, is_exception, exception_note',
    )
    .eq('user_id', userId)
    .eq('target_type', targetType)
  return (data ?? []) as RosettaAnnotation[]
}

/* ── ATÖLYE (0205-0207) ───────────────────────────────────────────────────── */

/** Atölye ızgarası: el yapımı playlist'ler (dönemsel Rosso arşivi hariç). */
export async function getWorkshopPlaylists(userId: string): Promise<WorkshopPlaylist[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_workshop_playlists', {
    p_user_id: userId,
  })
  if (error || !data) return []
  return data as WorkshopPlaylist[]
}

export interface PlaylistTrackRaw {
  track_id: string
  title: string
  artist_name: string | null
  image_url: string | null
  duration_ms: number | null
  track_pos: number
  decision: TrackDecision | null
  synced_at: string | null
}

/** Playlist içeriği + kullanıcının kararları. */
export async function getPlaylistTracks(
  userId: string,
  playlistId: string,
): Promise<PlaylistTrackRaw[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_playlist_tracks', {
    p_user_id: userId,
    p_playlist_id: playlistId,
  })
  if (error || !data) return []
  return data as PlaylistTrackRaw[]
}

export interface OffenderRow {
  track_id: string
  title: string
  artist_name: string | null
  image_url: string | null
  score: number | null
  verdict: GateVerdict
  reason: string
}

/**
 * "Bu listenin havasını bozanlar".
 *
 * ⚠ `keep` işaretli şarkılar DB tarafında elenir (0206) — burada tekrar
 * filtrelemeye gerek yok ve gerekmemeli: kural tek yerde yaşar.
 */
export async function getPlaylistOffenders(
  userId: string,
  playlistId: string,
  limit = 25,
): Promise<OffenderRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_playlist_offenders', {
    p_user_id: userId,
    p_playlist_id: playlistId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as OffenderRow[]
}

/** Spotify senkronunu bekleyen şarkılar (ekleme + çıkarma). */
export async function getPendingSync(
  userId: string,
  playlistId: string,
): Promise<PendingSyncRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_pending_sync', {
    p_user_id: userId,
    p_playlist_id: playlistId,
  })
  if (error || !data) return []
  return data as PendingSyncRow[]
}

export interface DnaTrack {
  track_id: string
  title: string
  artist_name: string | null
  play_count: number
  dna_score: number
  /** İlk 3 = Core (değişmez omurga, K9). 4-5 = Flexible. */
  is_core: boolean
}

/**
 * Playlist DNA — 5 referans şarkı (K5-K10).
 *
 * ⚠ Kural DB'de (0209/0210), burada tekrar edilmez. Çapraz ölçümle
 * doğrulandı: `%45 dinleme + %35 bağlılık + %20 güncellik`, sanatçı başına
 * tek referans.
 */
export async function getPlaylistDna(
  userId: string,
  playlistId: string,
  limit = 5,
): Promise<DnaTrack[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_playlist_dna', {
    p_user_id: userId,
    p_playlist_id: playlistId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as DnaTrack[]
}

/** DNA'nın sanatçı adları — Last.fm tohumu olarak kullanılır. */
export async function getPlaylistDnaArtists(
  userId: string,
  playlistId: string,
  limit = 5,
): Promise<string[]> {
  const dna = await getPlaylistDna(userId, playlistId, limit)
  // ⚠ Tekilleştirme: aynı sanatçı iki kez tohum olursa Last.fm'e boşuna
  // istek atılır (§4.2 — her istek sayılır).
  return [...new Set(dna.map((d) => d.artist_name).filter((a): a is string => Boolean(a)))]
}

export interface ExternalSuggestion {
  id: string
  title: string
  artist_name: string
  spotify_id: string
  image_url: string | null
  release_year: number | null
  /** Hangi DNA sanatçısına benzediği için önerildi — kullanıcıya gösterilir. */
  reason_artist: string | null
  similarity: number | null
  fetched_at: string
}

/**
 * Kütüphane DIŞI öneriler (0208).
 *
 * ⚠ Reddedilenler, arada dinlenmiş olanlar ve zaten listede olanlar **DB
 * tarafında** elenir — burada tekrar filtrelenmez, kural tek yerde yaşar.
 */
export async function getExternalSuggestions(
  userId: string,
  playlistId: string,
  limit = 20,
): Promise<ExternalSuggestion[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_external_suggestions', {
    p_user_id: userId,
    p_playlist_id: playlistId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as ExternalSuggestion[]
}

/** Playlist başlığı ve Spotify kimliği — detay sayfası kabuğu. */
export interface PlaylistHeader {
  id: string
  name: string
  description: string | null
  image_url: string | null
  track_count: number | null
  spotify_id: string | null
}

export async function getPlaylistHeader(
  userId: string,
  playlistId: string,
): Promise<PlaylistHeader | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('playlists')
    .select('id, name, description, image_url, track_count, platform_id')
    .eq('user_id', userId)
    .eq('id', playlistId)
    .maybeSingle()

  if (!data) return null
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    image_url: data.image_url,
    track_count: data.track_count,
    // ⚠ `playlists.platform_id` Spotify playlist id'sidir (tracks tablosunda
    // aynı bilgi `spotify_id` adıyla durur — iki tablo farklı adlandırmış).
    spotify_id: data.platform_id,
  }
}

/** Bekçi: tek şarkı × tek playlist. */
export async function runGate(
  userId: string,
  playlistId: string,
  trackId: string,
): Promise<GateResult | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_gate', {
    p_user_id: userId,
    p_playlist_id: playlistId,
    p_track_id: trackId,
  })
  if (error || !data) return null
  // `rosetta_gate` jsonb döner; şekli 0197 sözleşmesinde tanımlı.
  return data as unknown as GateResult
}

/** Genişletme: listeye eklenebilecek adaylar. */
export async function runSuggest(
  userId: string,
  playlistId: string,
  limit = 25,
): Promise<SuggestRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('rosetta_suggest', {
    p_user_id: userId,
    p_playlist_id: playlistId,
    p_limit: limit,
  })
  if (error || !data) return []
  return data as SuggestRow[]
}
