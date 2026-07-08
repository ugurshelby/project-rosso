import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S3 — Public profil okuma katmanı (server-only).
// social_profiles_public VIEW (block-filtreli, gender_pref/birth_date YOK) +
// taste özeti + top strips + follow sayıları + viewer'ın follow durumu.
// Tasarım: docs/vision/rosso-social-media.md EK A (profil kartı, iki yüz).
// Desen: taste-profile.ts — available:boolean.
// ---------------------------------------------------------------------------

export interface PublicProfileStripItem {
  rank: number
  trackId: string | null
  title: string | null
  artist: string | null
}

export interface PublicProfile {
  available: boolean
  /** Bakılan profilin user_id'si (view'dan; block filtresi geçmişse gelir) */
  userId: string
  username: string
  displayName: string | null
  bio: string | null
  gender: string | null
  age: number | null
  // Müzik kimliği (ön yüz)
  identityWords: string[]
  /** Top-5 sanatçı (isim listesi, hidden_set çıkarılmış — 'now' şeridi kaynaklı) */
  topArtists: string[]
  /** Top-5 şarkı (hidden_set çıkarılmış — 'now' şeridi kaynaklı) */
  topTracks: PublicProfileStripItem[]
  /** Son 1 yıl toplam dinleme (dakika, ham ms_played toplamından) */
  listeningMinutes: number | null
  // Sosyal (arka yüz)
  followerCount: number
  followingCount: number
  // Fotoğraf
  avatarUrl: string | null
  // Viewer bağlamı
  /** Bu profil, oturumdaki kullanıcının kendisi mi? */
  isSelf: boolean
  /** Viewer bu profili takip ediyor mu? */
  isFollowing: boolean
  /** Karşılıklı takip var mı? (→ Message; yoksa Comment) */
  isMutual: boolean
}

const SIGNED_URL_TTL = 60 * 60 // 1 saat

function emptyProfile(): PublicProfile {
  return {
    available: false,
    userId: '',
    username: '',
    displayName: null,
    bio: null,
    gender: null,
    age: null,
    identityWords: [],
    topArtists: [],
    topTracks: [],
    listeningMinutes: null,
    followerCount: 0,
    followingCount: 0,
    avatarUrl: null,
    isSelf: false,
    isFollowing: false,
    isMutual: false,
  }
}

/**
 * Username ile public profil çeker. Bulunamazsa (yoksa / block filtresine
 * takılırsa / veri hatası) available=false döner → çağıran taraf 404 verir.
 *
 * Not: social_profiles_public VIEW zaten `are_blocked` filtresini uygular —
 * viewer'ın engellediği/engellendiği profiller view'dan hiç gelmez.
 */
export async function getPublicProfile(username: string): Promise<PublicProfile> {
  const normalized = username.trim().toLowerCase()
  if (!normalized) return emptyProfile()

  try {
    const supabase = await createClient()
    const viewer = await getCurrentUser()

    const { data: prof } = await supabase
      .from('social_profiles_public')
      .select('user_id, username, display_name, bio, gender, age, is_discoverable')
      .ilike('username', normalized)
      .maybeSingle()

    if (!prof || !prof.user_id) return emptyProfile()

    const profileUserId = prof.user_id
    const isSelf = viewer?.id === profileUserId

    // Paralel: taste kimliği + top strips + follow sayıları + follow durumu +
    // dinleme özeti + main foto.
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString()

    const [
      tasteRes,
      stripsRes,
      followerRes,
      followingRes,
      viewerFollowsRes,
      followsViewerRes,
      listeningRes,
      photoRes,
    ] = await Promise.all([
      supabase
        .from('user_taste_profile')
        .select('identity_words')
        .eq('user_id', profileUserId)
        .maybeSingle(),
      supabase
        .from('user_top_strips')
        .select('rank, track_id, title, artist, strip, is_hidden')
        .eq('user_id', profileUserId)
        .eq('strip', 'now')
        .eq('is_hidden', false)
        .order('rank', { ascending: true }),
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('followee_id', profileUserId),
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', profileUserId),
      // Viewer → profil takip ediyor mu?
      viewer && !isSelf
        ? supabase
            .from('follows')
            .select('follower_id')
            .eq('follower_id', viewer.id)
            .eq('followee_id', profileUserId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      // Profil → viewer takip ediyor mu? (mutual tespiti)
      viewer && !isSelf
        ? supabase
            .from('follows')
            .select('follower_id')
            .eq('follower_id', profileUserId)
            .eq('followee_id', viewer.id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase.rpc('recap_listening_summary', {
        p_user_id: profileUserId,
        p_from: oneYearAgo,
      }),
      supabase
        .from('profile_photos')
        .select('storage_path')
        .eq('user_id', profileUserId)
        .eq('is_main', true)
        .order('position', { ascending: true })
        .limit(1)
        .maybeSingle(),
    ])

    // Top-5 sanatçı: 'now' şeridinden benzersiz sanatçı isimleri (sırayla).
    const stripRows = stripsRes.data ?? []
    const topArtists: string[] = []
    for (const row of stripRows) {
      const name = row.artist?.trim()
      if (name && !topArtists.includes(name)) topArtists.push(name)
      if (topArtists.length >= 5) break
    }

    const topTracks: PublicProfileStripItem[] = stripRows.slice(0, 5).map((r) => ({
      rank: r.rank,
      trackId: r.track_id,
      title: r.title,
      artist: r.artist,
    }))

    // Dinleme dakikası: recap_listening_summary total_ms → dakika.
    const totalMs = listeningRes.data?.[0]?.total_ms ?? null
    const listeningMinutes =
      typeof totalMs === 'number' ? Math.round(totalMs / 60000) : null

    // Ana foto → private bucket 'profile-photos' signed URL.
    let avatarUrl: string | null = null
    const storagePath = photoRes.data?.storage_path
    if (storagePath) {
      const { data: signed } = await supabase.storage
        .from('profile-photos')
        .createSignedUrl(storagePath, SIGNED_URL_TTL)
      avatarUrl = signed?.signedUrl ?? null
    }

    const isFollowing = !isSelf && viewerFollowsRes.data != null
    const profileFollowsViewer = !isSelf && followsViewerRes.data != null
    const isMutual = isFollowing && profileFollowsViewer

    return {
      available: true,
      userId: profileUserId,
      username: prof.username ?? normalized,
      displayName: prof.display_name,
      bio: prof.bio,
      gender: prof.gender,
      age: prof.age,
      identityWords: tasteRes.data?.identity_words ?? [],
      topArtists,
      topTracks,
      listeningMinutes,
      followerCount: followerRes.count ?? 0,
      followingCount: followingRes.count ?? 0,
      avatarUrl,
      isSelf,
      isFollowing,
      isMutual,
    }
  } catch {
    return emptyProfile()
  }
}
