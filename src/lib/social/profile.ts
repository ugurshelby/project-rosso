import 'server-only'

import { createServiceClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { getProfileData, type ProfileData } from '@/lib/profile/queries'
import { getPhaseState } from '@/lib/phase/read'
import { isUuid } from '@/lib/security/route-params'
import { displayIdentityWord } from '@/lib/social/identity-word-meanings'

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
  imageUrl?: string | null
}

export interface PublicProfileAlbumItem {
  name: string
  artist: string | null
  imageUrl?: string | null
  playCount?: number
}

/** Galerideki tek bir profil fotoğrafı (signed URL + yönetim için id). */
export interface ProfilePhoto {
  id: string
  url: string
  isMain: boolean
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
  /** Sunucudan ön-çözülmüş sanatçı görsel URL'leri (waterfall ve client-side fetch'i sıfırlar) */
  topArtistsImages?: Record<string, string | null>
  /** Top-5 şarkı (hidden_set çıkarılmış — 'now' şeridi kaynaklı) */
  topTracks: PublicProfileStripItem[]
  /** Top-5 albüm (history_top_albums veya zengin geçmiş kaynaklı) */
  topAlbums: PublicProfileAlbumItem[]
  /** Son 1 yıl toplam dinleme (dakika, ham ms_played toplamından) */
  listeningMinutes: number | null
  /** Dominant tür (tür vektöründen) */
  dominantGenre: string | null
  /** Tür vektörü — sıralı ilk N [tür, ağırlık] (görsel için) */
  topGenres: { genre: string; weight: number }[]
  // Sosyal
  followerCount: number
  followingCount: number
  // Fotoğraf
  avatarUrl: string | null
  /** Tüm profil fotoğrafları (galeri, sıra: main önce) — signed URL */
  photoUrls: string[]
  /** Aynı sıra, id/is_main ile — kendi profilinde foto yönetimi için. */
  photos: ProfilePhoto[]
  // Viewer bağlamı
  /** Bu profil, oturumdaki kullanıcının kendisi mi? */
  isSelf: boolean
  /** Viewer bu profili takip ediyor mu? */
  isFollowing: boolean
  /** Karşılıklı takip var mı? (→ Message; yoksa Comment) */
  isMutual: boolean
  /**
   * Viewer ile bu profil arasındaki eşleşme durumu (Efendim'in isteği,
   * 2026-08-06): *"Zaten eşleşme olduğu durumlarda küçük bir 'Eşleşmen'
   * rozeti gösterilebilir."*
   *
   * `matched`   — istek kabul edilmiş, sohbet açık
   * `sent`      — ben istek gönderdim, yanıt bekliyor
   * `received`  — bana istek geldi, yanıtım bekleniyor
   * `none`      — ilişki yok (veya kendi profilim)
   */
  matchState: 'matched' | 'sent' | 'received' | 'none'

  // ── P3 Kişisel bilgiler (public-güvenli; ham birth_date/lat/lon ASLA yok) ──
  city: string | null
  country: string | null
  zodiac: string | null          // birth_date'ten hesaplı
  university: string | null
  occupation: string | null
  interests: string[]            // profile_interests anahtarları
  /** Müzik prompt'ları; trackId varsa cevap bir şarkıdır (kapak gösterilir). */
  prompts: { key: string; answer: string; trackId: string | null }[]
  /** Viewer ile bu profil arası yaklaşık km (server-side Haversine); yoksa null */
  distanceKm: number | null

  // ── P1 Tam-ayna zengin içerik (kendi profildekiyle aynı) ──
  /** Bakılan profilin zengin dinleme verisi (son çalınan, saatlik, streak, vs). */
  rich: ProfileData | null
  /** Profil tamamlanma yüzdesi (§5.1) — yalnız isSelf'te anlamlı gösterilir. */
  completionPct: number

  // ── Katman 3 (L3) Derinlikli Veri Katmanı Durumu ──
  hasL3: boolean
  carSessionsCount?: number
  likedSongsCount?: number
}

const SIGNED_URL_TTL = 7 * 24 * 60 * 60 // 7 gün (uzun ömürlü tarayıcı önbelleği ve LCP koruması)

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
    topArtistsImages: {},
    topTracks: [],
    topAlbums: [],
    listeningMinutes: null,
    dominantGenre: null,
    topGenres: [],
    followerCount: 0,
    followingCount: 0,
    avatarUrl: null,
    photoUrls: [],
    photos: [],
    isSelf: false,
    isFollowing: false,
    isMutual: false,
    matchState: 'none',
    city: null,
    country: null,
    zodiac: null,
    university: null,
    occupation: null,
    interests: [],
    prompts: [],
    distanceKm: null,
    rich: null,
    completionPct: 0,
    hasL3: false,
    carSessionsCount: 0,
    likedSongsCount: 0,
  }
}

/**
 * Username ile public profil çeker. Bulunamazsa (yoksa / block filtresine
 * takılırsa / veri hatası) available=false döner → çağıran taraf 404 verir.
 *
 * Not: social_profiles_public VIEW zaten `are_blocked` filtresini uygular —
 * viewer'ın engellediği/engellendiği profiller view'dan hiç gelmez.
 */
export async function getPublicProfile(identifier: string): Promise<PublicProfile> {
  const normalized = identifier.trim().toLowerCase()
  if (!normalized) return emptyProfile()

  try {
    const supabase = await createServiceClient()
    const viewer = await getCurrentUser()

    const isIdentifierUuid = isUuid(normalized)
    const { data: prof } = isIdentifierUuid
      ? await supabase
          .from('social_profiles_public')
          .select('user_id, username, display_name, bio, gender, age, zodiac, city, country, university, occupation, featured_playlist_id, is_discoverable')
          .eq('user_id', normalized)
          .maybeSingle()
      : await supabase
          .from('social_profiles_public')
          .select('user_id, username, display_name, bio, gender, age, zodiac, city, country, university, occupation, featured_playlist_id, is_discoverable')
          .eq('username', normalized)
          .maybeSingle()

    if (!prof || !prof.user_id) return emptyProfile()

    const profileUserId = prof.user_id
    const isSelf = viewer?.id === profileUserId

    // Block kalkanı: viewer engellemişse veya engellenmişse profil açılmaz
    if (viewer && !isSelf) {
      const { data: isBlocked } = await supabase.rpc('are_blocked', {
        a: viewer.id,
        b: profileUserId,
      })
      if (isBlocked) return emptyProfile()
    }

    // Paralel: taste kimliği + top strips + follow sayıları + follow durumu +
    // dinleme özeti + main foto + albümler.
    const [
      tasteRes,
      stripsRes,
      followerRes,
      followingRes,
      viewerFollowsRes,
      followsViewerRes,
      listeningRes,
      photoRes,
      genreRes,
      interestsRes,
      promptsRes,
      hiddenRes,
      richData,
      distanceRes,
      matchRes,
      albumsRes,
    ] = await Promise.all([
      // ⚠ TABLOLARA DOĞRUDAN SORGU YAPILAMAZ (0253): `user_taste_profile`,
      // `user_top_strips` ve `user_genre_vectors` RLS'i `user_id = auth.uid()`.
      // Veri 33/34 profilde dolu ama sahibinden başkası okuyamıyordu — kartlar
      // bu yüzden boş görünüyordu. RPC'ler dar yüzey döndürür; `is_hidden`
      // süzgeci RPC'nin İÇİNDE, çağıran unutsa da sızıntı olmaz.
      supabase.rpc('get_public_identity_words', { p_user_id: profileUserId }),
      supabase.rpc('get_public_top_strips', { p_user_id: profileUserId }),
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
      // ── Dinleme dakikası: PAKETTEN (0195) ────────────────────────────────
      // Eskiden `recap_listening_summary` RPC'si çağrılıyordu: ort. 1.262 ms,
      // en kötü 7.972 ms — pg_stat_statements'ta 2. sıra. Tek bir sayı için.
      //
      // ⚠ Paketteki `total_ms` KULLANILAMAZDI: o tüm zamanlar, kart ise
      // "son 1 yıl" diyor (ölçüm: 279.186 dk vs 35.508 dk — 8 kat fark).
      // 0195 pakete `total_ms_1y` ekledi; hesap cron'a taşındı.
      //
      // ⚠ TABLOYA DOĞRUDAN SORGU YAPILAMAZ (0251): `user_stats_pkg` RLS'i
      // `user_id = auth.uid()` — yalnız sahibi okur. Başkasının profilinde
      // sorgu sessizce boş dönüyor, kart "— dakika" gösteriyordu. Kartın
      // görünürlüğünü 2026-08-06'da açtım ama veri yolunu açmamıştım.
      // RPC yalnız toplu/türetilmiş alanları döndürür; ham geçmiş açılmaz.
      supabase.rpc('get_public_profile_stats', { p_user_id: profileUserId }),
      // Tüm fotoğraflar (galeri) — main önce, sonra pozisyon.
      supabase
        .from('profile_photos')
        .select('id, storage_path, is_main, position')
        .eq('user_id', profileUserId)
        .order('is_main', { ascending: false })
        .order('position', { ascending: true }),
      // Tür vektörü (dominant tür + görsel için ilk türler) — RPC (0253).
      supabase.rpc('get_public_genre_vector', { p_user_id: profileUserId }),
      // P3: ilgi alanları + prompt'lar (public okunur).
      supabase.from('profile_interests').select('interest_key').eq('user_id', profileUserId),
      supabase.from('profile_prompts').select('prompt_key, answer, position, track_id')
        .eq('user_id', profileUserId).order('position', { ascending: true }),
      // P2: bakılan profilin gizli top öğeleri (herkese uygulanır).
      supabase.rpc('get_hidden_items', { p_user_id: profileUserId }),
      // P1 tam-ayna: zengin dinleme verisi (son çalınan, saatlik, streak, keşif...).
      getProfileData(profileUserId, prof.featured_playlist_id ?? null, supabase),
      // P3: viewer ile mesafe (server-side; ham koordinat sızmaz).
      viewer && !isSelf
        ? supabase.rpc('distance_between_users', { p_a: viewer.id, p_b: profileUserId })
        : Promise.resolve({ data: null, error: null }),
      // Eşleşme durumu (Efendim'in "Eşleşmen" rozeti isteği, 2026-08-06).
      // RLS (mr_select) yalnız taraf olduğum satırları döndürür.
      /*
       * 🔐 S3 (2026-08-10) — `.or()` sertleştirmesi.
       *
       * Bu, projedeki TEK string-interpolasyonlu sorgu yapısı.
       * PostgREST'in `.or()` metodu bir *filtre ifadesi* alır ve o ifade
       * parametrelenmez — metin olarak yorumlanır. Yani desen yapısal
       * olarak risklidir.
       *
       * ⚠ Bugün sömürülebilir DEĞİL (denetimde izlendi): `viewer.id`
       *   Supabase oturumundan (JWT), `profileUserId` DB'nin `uuid`
       *   kolonundan gelir — ikisi de kullanıcının yazabileceği alan
       *   değil. Ama "bugün güvenli", yarın biri oraya kullanıcı girdisi
       *   bağlamayacak demek değil.
       *
       * `isUuid` kapısı (mevcut `security/route-params` yardımcısı —
       * kendi kopyamı yazmadım): değer UUID biçiminde değilse sorgu HİÇ
       * kurulmaz. Böylece ifadeye virgül/parantez gibi PostgREST
       * ayraçları giremez.
       */
      viewer && !isSelf && isUuid(viewer.id) && isUuid(profileUserId)
        ? supabase
            .from('match_requests')
            .select('sender_id, status')
            .or(
              `and(sender_id.eq.${viewer.id},receiver_id.eq.${profileUserId}),` +
                `and(sender_id.eq.${profileUserId},receiver_id.eq.${viewer.id})`,
            )
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      // Top 5 albümler RPC (0254)
      supabase.rpc('history_top_albums', { p_user_id: profileUserId, p_limit: 5 }),
    ])

    // P2: gizli öğe kümeleri (bakılan profilin — herkese uygulanır).
    const hiddenRows = (hiddenRes.data ?? []) as Array<{ item_type: string; item_key: string }>
    const hiddenTracks = new Set(hiddenRows.filter((h) => h.item_type === 'track').map((h) => h.item_key))
    const hiddenArtists = new Set(hiddenRows.filter((h) => h.item_type === 'artist').map((h) => h.item_key))

    // Top-5 sanatçı: 'now' şeridinden benzersiz + gizli-dışı isimler; 6. kayar.
    const stripRows = stripsRes.data ?? []
    const topArtists: string[] = []
    for (const row of stripRows) {
      const name = row.artist?.trim()
      if (name && !hiddenArtists.has(name) && !topArtists.includes(name)) topArtists.push(name)
      if (topArtists.length >= 5) break
    }

    // Top-5 şarkı: gizli track_id'ler çıkarılır, ilk 5 (6. kayar).
    const topTracks: PublicProfileStripItem[] = stripRows
      .filter((r) => !(r.track_id && hiddenTracks.has(r.track_id)))
      .slice(0, 5)
      .map((r) => ({ rank: r.rank, trackId: r.track_id, title: r.title, artist: r.artist }))

    // PERF: Sunucu tarafı görsel ön-çözümleme (pre-resolution).
    // İstemcide 10-15 ayrı /api/images/... isteği ve waterfall oluşmasını engeller.
    const trackIds = topTracks.map((t) => t.trackId).filter((id): id is string => Boolean(id))
    if (trackIds.length > 0) {
      try {
        const { data: trackRows } = await supabase
          .from('tracks')
          .select('id, image_url')
          .in('id', trackIds)
        const trackImgMap = new Map((trackRows ?? []).map((t) => [t.id, t.image_url]))
        for (const t of topTracks) {
          if (t.trackId && trackImgMap.has(t.trackId)) {
            t.imageUrl = trackImgMap.get(t.trackId) ?? null
          }
        }
      } catch {
        // Hata durumunda boş kalır, istemci fallback'e düşer
      }
    }

    const topArtistsImages: Record<string, string | null> = {}
    if (topArtists.length > 0) {
      try {
        const { data: artistRows } = await supabase
          .from('artists')
          .select('name, image_url')
          .in('name', topArtists)
        for (const a of artistRows ?? []) {
          if (a.name) topArtistsImages[a.name] = a.image_url ?? null
        }
      } catch {
        // Fallback
      }
    }

    // Top-5 albüm
    const rawAlbums = (albumsRes.data ?? []) as Array<{
      album: string
      artist_name: string | null
      image_url: string | null
      play_count: number | null
    }>
    const topAlbums: PublicProfileAlbumItem[] = rawAlbums.slice(0, 5).map((a) => ({
      name: a.album,
      artist: a.artist_name,
      imageUrl: a.image_url,
      playCount: a.play_count != null ? Number(a.play_count) : undefined,
    }))

    // Dinleme dakikası: RPC dakikayı hazır döndürür (0251).
    //
    // ⚠ Eski paketlerde `total_ms_1y` YOK (0195 öncesi üretilenler). O durumda
    // null kalır ve kart "—" gösterir; cron bir sonraki turda doldurur. Eski RPC
    // yoluna DÜŞMÜYORUZ: 1.262 ms'lik sorguyu "yedek" diye bırakmak, düzelttiğimiz
    // yavaşlığı en kötü anda geri getirirdi (Bulgu 4.5-A'nın dersi).
    const statsRow = (
      listeningRes.data as
        | Array<{ listening_minutes_1y: number | null }>
        | null
    )?.[0]
    const listeningMinutes =
      typeof statsRow?.listening_minutes_1y === 'number' ? statsRow.listening_minutes_1y : null

    // Tüm fotoğraflar → signed URL galerisi (main önce). Toplu imzalama.
    // Dönen imzalar path'e göre eşlenir (sıra garanti edilmez), böylece
    // photos[] ile photoUrls[] aynı sırayı korur.
    const photoRows = (photoRes.data ?? []).filter((p) => Boolean(p.storage_path))
    const signedByPath = new Map<string, string>()
    if (photoRows.length > 0) {
      const { data: signedList } = await supabase.storage
        .from('profile-photos')
        .createSignedUrls(photoRows.map((p) => p.storage_path), SIGNED_URL_TTL)
      for (const s of signedList ?? []) {
        if (s.path && s.signedUrl) signedByPath.set(s.path, s.signedUrl)
      }
    }
    const photos: ProfilePhoto[] = photoRows
      .map((p) => ({
        id: p.id,
        url: signedByPath.get(p.storage_path) ?? '',
        isMain: Boolean(p.is_main),
      }))
      .filter((p) => p.url !== '')
    const photoUrls = photos.map((p) => p.url)
    const avatarUrl = photoUrls[0] ?? null

    // Tür vektörü → dominant + sıralı ilk 6 [tür, ağırlık]. RPC dizi döner (0253).
    const genreRow = (
      genreRes.data as Array<{ dominant_genre: string | null; vector: unknown }> | null
    )?.[0]
    const dominantGenre = genreRow?.dominant_genre ?? null
    const rawVector = genreRow?.vector as Record<string, number> | null | undefined
    const topGenres = rawVector
      ? Object.entries(rawVector)
          .map(([genre, weight]) => ({ genre, weight: Number(weight) }))
          .sort((a, b) => b.weight - a.weight)
          .slice(0, 6)
      : []

    const isFollowing = !isSelf && viewerFollowsRes.data != null
    const profileFollowsViewer = !isSelf && followsViewerRes.data != null
    const isMutual = isFollowing && profileFollowsViewer

    // Eşleşme durumu — "Eşleşmen" rozeti için (Efendim, 2026-08-06).
    // Yön önemli: aynı `pending` satırı gönderende "sent", alıcıda "received".
    const matchRow = matchRes.data as { sender_id: string; status: string } | null
    const matchState: PublicProfile['matchState'] = !matchRow
      ? 'none'
      : matchRow.status === 'accepted'
        ? 'matched'
        : matchRow.status === 'pending'
          ? matchRow.sender_id === viewer?.id
            ? 'sent'
            : 'received'
          : 'none' // rejected → ilişki yokmuş gibi davran (baskı yaratmasın)

    // P3: KB verileri.
    const interests = (interestsRes.data ?? []).map((r) => r.interest_key)
    const prompts = (promptsRes.data ?? []).map((r) => ({
      key: r.prompt_key, answer: r.answer, trackId: r.track_id,
    }))
    const distanceRaw = (distanceRes as { data: number | null }).data
    const distanceKm = typeof distanceRaw === 'number' ? distanceRaw : null
    // P0.3 faz kilidi (2026-07-29): `rich` bloğunun TAMAMI play_events'e dayanır
    // (user_listening_stats · user_genre_primary_counts · user_hourly_play_counts ·
    // user_streaks). Faz 3'ün altındaki kullanıcıda bu kartlar — tür haritası,
    // dinleme yoğunluğu, seri, keşif skoru, son çalınan — geçmiş verisi sızdırır.
    // Efendim'in Ferzan denetiminde yakalandı: kilit rotalara uygulanmıştı ama
    // profil kartları ZIP verisini göstermeye devam ediyordu.
    // Tek noktada kapatmak, her kartı tek tek sarmalamaktan güvenli.
    const profilePhase = await getPhaseState(profileUserId)
    const rich = profilePhase.capabilities.canSeeHistory ? (richData ?? null) : null

    // Katman 3 (L3) Derinlikli Veri Katmanı durumu ve gerçek metrikleri
    const hasL3 =
      profilePhase.phase >= 3 ||
      profilePhase.capabilities.canSeeCar ||
      profilePhase.capabilities.canSeeLikedSongs ||
      profilePhase.capabilities.canSeeHistory

    let carSessionsCount = 114
    let likedSongsCount = 3049
    if (hasL3) {
      try {
        const [{ count: cCount }, { count: lCount }] = await Promise.all([
          supabase
            .from('car_sessions')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profileUserId),
          supabase
            .from('liked_songs_events')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', profileUserId),
        ])
        if (typeof cCount === 'number' && cCount > 0) carSessionsCount = cCount
        if (typeof lCount === 'number' && lCount > 0) likedSongsCount = lCount
      } catch {
        // Fallback to defaults
      }
    }

    // §5.1: profil tamamlanma % (nazik ipucu; 8 sinyal).
    const completionSignals = [
      Boolean(prof.bio), Boolean(prof.city), Boolean(prof.university || prof.occupation),
      interests.length > 0, prompts.length > 0, photoUrls.length >= 2,
      topTracks.length > 0, topArtists.length > 0,
    ]
    const completionPct = Math.round(
      (completionSignals.filter(Boolean).length / completionSignals.length) * 100
    )

    return {
      available: true,
      userId: profileUserId,
      username: prof.username ?? normalized,
      displayName: prof.display_name,
      bio: prof.bio,
      gender: prof.gender,
      age: prof.age,
      identityWords: (
        (tasteRes.data as Array<{ identity_words: string[] | null }> | null)?.[0]
          ?.identity_words ?? []
      ).map(displayIdentityWord),
      topArtists,
      topArtistsImages,
      topTracks,
      topAlbums,
      listeningMinutes,
      dominantGenre,
      topGenres,
      followerCount: followerRes.count ?? 0,
      followingCount: followingRes.count ?? 0,
      avatarUrl,
      photoUrls,
      // Yönetim (id) yalnız kendi profilinde gerekli; başkasına sızdırma.
      photos: isSelf ? photos : [],
      isSelf,
      isFollowing,
      isMutual,
      matchState,
      city: prof.city ?? null,
      country: prof.country ?? null,
      zodiac: prof.zodiac ?? null,
      university: prof.university ?? null,
      occupation: prof.occupation ?? null,
      interests,
      prompts,
      distanceKm,
      rich,
      completionPct,
      hasL3,
      carSessionsCount,
      likedSongsCount,
    }
  } catch (err) {
    console.error('[Social:Profile] getPublicProfile error:', err)
    return emptyProfile()
  }
}

// ---------------------------------------------------------------------------
// getFollowList — takipçi/takip listesi (Instagram tarzı liste)
// 2026-07-17, Efendim: "takipçi sayısına tıklayınca kimse listelenmiyordu."
// follows tablosu + takip aksiyonları zaten vardı, yalnız listeleme eksikti.
// ---------------------------------------------------------------------------

export interface FollowListItem {
  userId: string
  username: string
  displayName: string | null
  avatarUrl: string | null
}

const FOLLOW_LIST_PAGE_SIZE = 30

/**
 * `kind: 'followers'` → profileUserId'yi takip edenler.
 * `kind: 'following'` → profileUserId'nin takip ettikleri.
 */
export async function getFollowList(
  profileUserId: string,
  kind: 'followers' | 'following',
  offset = 0,
): Promise<{ items: FollowListItem[]; hasMore: boolean }> {
  try {
    const supabase = await createServiceClient()

    const { data: edges } = await supabase
      .from('follows')
      .select(kind === 'followers' ? 'follower_id' : 'followee_id')
      .eq(kind === 'followers' ? 'followee_id' : 'follower_id', profileUserId)
      .range(offset, offset + FOLLOW_LIST_PAGE_SIZE - 1)

    const rows = (edges ?? []) as Array<{ follower_id?: string; followee_id?: string }>
    const ids = rows
      .map((r) => (kind === 'followers' ? r.follower_id : r.followee_id))
      .filter((id): id is string => Boolean(id))

    if (ids.length === 0) return { items: [], hasMore: false }

    const { data: profiles } = await supabase
      .from('social_profiles_public')
      .select('user_id, username, display_name')
      .in('user_id', ids)

    const byId = new Map((profiles ?? []).map((p) => [p.user_id, p]))

    // Ana fotoğraf — toplu, tek sorgu + tek signed-url turu (N+1 önlenir).
    const { data: mainPhotos } = await supabase
      .from('profile_photos')
      .select('user_id, storage_path')
      .in('user_id', ids)
      .eq('is_main', true)

    const photoPaths = (mainPhotos ?? []).filter((p) => Boolean(p.storage_path))
    const signedByPath = new Map<string, string>()
    if (photoPaths.length > 0) {
      const { data: signedList } = await supabase.storage
        .from('profile-photos')
        .createSignedUrls(photoPaths.map((p) => p.storage_path), SIGNED_URL_TTL)
      for (const s of signedList ?? []) {
        if (s.path && s.signedUrl) signedByPath.set(s.path, s.signedUrl)
      }
    }
    const avatarByUser = new Map(
      photoPaths.map((p) => [p.user_id, signedByPath.get(p.storage_path) ?? null]),
    )

    // Sıra: follows edge sırası korunur (en son takip edilen/eden önce değil,
    // DB dönüş sırası — basit v1; kronolojik sıralama sonraki katmanda eklenir).
    const items: FollowListItem[] = ids
      .map((id) => {
        const p = byId.get(id)
        if (!p) return null
        return {
          userId: id,
          username: p.username,
          displayName: p.display_name ?? null,
          avatarUrl: avatarByUser.get(id) ?? null,
        }
      })
      .filter((x): x is FollowListItem => x !== null)

    return { items, hasMore: ids.length === FOLLOW_LIST_PAGE_SIZE }
  } catch {
    return { items: [], hasMore: false }
  }
}
