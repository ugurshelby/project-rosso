'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import {
  Music2, Users, MessageCircle, MessageSquare, UserPlus, UserCheck,
  Send, ChevronLeft, ChevronRight, EyeOff, MapPin, GraduationCap, Briefcase,
  Sparkles, Flame, Pencil,
} from 'lucide-react'
import { useCountUp } from '@/lib/hooks/use-count-up'
import type { PublicProfile, PublicProfileStripItem, ProfilePhoto } from '@/lib/social/profile'
import { PhotoManagerModal } from '@/components/social/photo-manager-modal'
import { CoverArt } from '@/components/media/cover-art'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { ReportBlockMenu } from '@/components/social/report-block-menu'
import { ShareButton } from '@/components/social/share-button'
import { LastPlayedCard } from '@/components/profile/LastPlayedCard'
import { PinnedPlaylist } from '@/components/profile/PinnedPlaylist'
import { TopArtistCard } from '@/components/profile/TopArtistCard'
import { L3FeatureCardsGrid } from '@/components/profile/l3-feature-cards'
import { springFor, SPRING_UI } from '@/lib/motion/apple-spring'

/**
 * 🔴 2026-08-11 (LCP/TBT turu) — `/profile` en kötü skoru taşıyordu (0.46,
 * TBT 1.730ms). `bootup-time`: sayfa script'i **9.129ms self-time**.
 * Bu üç kart `usePrefersReducedMotion` + animasyon hesabı taşıyor ve hepsi
 * "TAM AYNA" bölümünde (§262 yorumu) — galeriden SONRA, çoğu zaman fold
 * altında. `next/dynamic(ssr:false)`: ilk hydration bunları beklemez,
 * ayrı chunk'ta idle'da gelirler. `PublicProfileView` zaten `'use client'`
 * olduğu için bu saf bir client-taraflı chunk bölünmesi — SSR kaybı yok.
 */
const ListeningIntensityCard = dynamic(
  () => import('@/components/profile/ListeningIntensityCard').then((m) => m.ListeningIntensityCard),
  { ssr: false },
)
const StreakGenreCard = dynamic(
  () => import('@/components/profile/StreakGenreCard').then((m) => m.StreakGenreCard),
  { ssr: false },
)
const DiscoveryScoreCard = dynamic(
  () => import('@/components/profile/DiscoveryScoreCard').then((m) => m.DiscoveryScoreCard),
  { ssr: false },
)
import { FollowListModal } from '@/components/social/follow-list-modal'
import {
  cinsiyetEtiketi,
  interestLabel,
  zodiacLabel,
} from '@/lib/social/profile-constants'
import {
  followUser, unfollowUser, sendComment, openConversation,
} from '@/lib/social/profile-actions'
import { hideProfileItem } from '@/lib/social/profile-edit-actions'
import styles from './public-profile-view.module.css'

/**
 * Zengin public profil sayfası (/u/[username]) — flip kart yerine tam sayfa.
 * Kaydırılabilir foto galerisi + kimlik + top şarkı/sanatçı + dinleme + tür.
 * Aksiyon butonları YALNIZ başkasının profilinde (isSelf değilse) görünür.
 */
/** FAZ PROFİL-REDESIGN §1 "Tab / Segmented Control Yapısı" — mobilde
 *  (<720px) kartlar üç mantıksal gruba ayrılır. ≥720px'te CSS bu değişkeni
 *  yok sayar (tüm gruplar görünür, Bento akışı), state yalnız mobil deneyimi
 *  etkiler. */
type ProfileTab = 'ozet' | 'muzik' | 'istatistik'
const PROFILE_TABS: { key: ProfileTab; label: string }[] = [
  { key: 'ozet', label: 'Overview' },
  { key: 'muzik', label: 'Music' },
  { key: 'istatistik', label: 'Stats' },
]

export function PublicProfileView({ profile }: { profile: PublicProfile }) {
  const displayName = profile.displayName ?? profile.username
  const [followModalTab, setFollowModalTab] = useState<'followers' | 'following' | null>(null)
  const [activeTab, setActiveTab] = useState<ProfileTab>('ozet')
  // Own/Public ayrımı (görev talimatı §9 responsive): "Stats" grubu (derin
  // analitik — Listening popularity, Streak & genre spectrum, Discovery
  // score, L3) artık yalnız isSelf'te render ediliyor. Public'te o sekmeyi
  // hâlâ göstermek boş bir sekmeye götürürdü — mobil tab şeridinden çıkar.
  const visibleTabs = profile.isSelf
    ? PROFILE_TABS
    : PROFILE_TABS.filter((t) => t.key !== 'istatistik')
  const reducedMotion = useReducedMotion()
  const followerCount = useCountUp(profile.followerCount)
  const followingCount = useCountUp(profile.followingCount)

  /** FAZ PROFİL-REDESIGN §1 "Sticky Compact Header": mobilde hero (galeri +
   *  isim) ilk açılışta çok viewport alanı kaplıyor. Kullanıcı aşağı
   *  kaydırdıkça küçülüp üst şeride entegre olan kompakt bir header belirir.
   *  IntersectionObserver ile hero'nun altındaki görünmez sentinel izlenir —
   *  scroll event listener + rAF'tan daha ucuz (proje deseni:
   *  `cover-art.tsx`, `lazy-visible-chart.tsx`). Yalnız <720px'te CSS ile
   *  görünür; ≥720px'te state hesaplanır ama header hiç render edilmez. */
  const [heroVisible, setHeroVisible] = useState(true)
  const heroSentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = heroSentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setHeroVisible(entry?.isIntersecting ?? true),
      { rootMargin: '-56px 0px 0px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={styles.page}>
      {/* <720px, hero görünürlükten çıkınca belirir. */}
      <div
        className={styles.compactHeader}
        data-visible={!heroVisible ? 'true' : undefined}
        aria-hidden={heroVisible}
      >
        <span className={styles.compactAvatar} aria-hidden>
          {profile.photoUrls[0] ? (
            <Image
              src={profile.photoUrls[0]}
              alt=""
              width={32}
              height={32}
              priority={false}
            />
          ) : (
            displayName.charAt(0).toUpperCase()
          )}
        </span>
        <span className={styles.compactName}>{displayName}</span>
      </div>

      <div className={styles.hero}>
        <Gallery
          photos={profile.photoUrls}
          name={displayName}
          editable={profile.isSelf}
          managed={profile.photos}
        />

        <div className={styles.heroBody}>
          <div className={styles.heroHead}>
            <h1 className={styles.name}>{displayName}</h1>
            <p className={styles.handle}>@{profile.username}</p>
            <div className={styles.metaRow}>
              {profile.age != null && <span className={styles.metaChip}>{profile.age}</span>}
              {/* Ham DB değeri ('male') değil ekran etiketi ('Erkek') — DB
                  İngilizce kalır (eşleşme filtresi ona bakıyor), bkz. Ş-23. */}
              {profile.gender && (
                <span className={styles.metaChip}>{cinsiyetEtiketi(profile.gender)}</span>
              )}
              {profile.city && (
                <span className={styles.metaChip}><MapPin size={12} strokeWidth={1.5} />{profile.city}</span>
              )}
              {(() => {
                const z = zodiacLabel(profile.zodiac)
                return z ? <span className={styles.metaChip}>{z.emoji} {z.label}</span> : null
              })()}
              {profile.distanceKm != null && (
                <span className={styles.metaChip}>~{profile.distanceKm.toLocaleString('en-US')} km</span>
              )}
              {profile.dominantGenre && (
                <span className={`${styles.metaChip} ${styles.metaChipAccent}`}>{profile.dominantGenre}</span>
              )}
            </div>
            {(profile.university || profile.occupation) && (
              <div className={styles.metaRow}>
                {profile.university && (
                  <span className={styles.metaChip}><GraduationCap size={12} strokeWidth={1.5} />{profile.university}</span>
                )}
                {profile.occupation && (
                  <span className={styles.metaChip}><Briefcase size={12} strokeWidth={1.5} />{profile.occupation}</span>
                )}
              </div>
            )}
            {profile.isSelf && profile.completionPct < 100 && (
              <div className={styles.completion} aria-label={`Profile ${profile.completionPct}% complete`}>
                <span className={styles.completionTrack}>
                  <span className={styles.completionFill} style={{ width: `${profile.completionPct}%` }} />
                </span>
                <span className={styles.completionLabel}>Profile {profile.completionPct}% complete</span>
              </div>
            )}
          </div>

          {/* İlişki rozeti (Efendim'in isteği, 2026-08-06): profil tasarımını
              bozmadan mevcut durumu tek bakışta anlatır. `none`da hiç basılmaz. */}
          {profile.matchState !== 'none' && (
            <p
              className={`${styles.matchBadge} ${
                profile.matchState === 'matched' ? styles.matchBadgeActive : ''
              }`}
            >
              {profile.matchState === 'matched' && (
                <>
                  <Sparkles size={13} strokeWidth={1.5} aria-hidden /> Your match
                </>
              )}
              {profile.matchState === 'sent' && 'Request sent'}
              {profile.matchState === 'received' && 'Sent you a request'}
            </p>
          )}

          {profile.bio && <p className={styles.bio}>{profile.bio}</p>}

          <div className={styles.counts}>
            <button
              type="button"
              className={styles.countBtn}
              onClick={() => setFollowModalTab('followers')}
            >
              <strong>{followerCount.toLocaleString('en-US')}</strong> Followers
            </button>
            <span className={styles.countDot} aria-hidden>·</span>
            <button
              type="button"
              className={styles.countBtn}
              onClick={() => setFollowModalTab('following')}
            >
              <strong>{followingCount.toLocaleString('en-US')}</strong> Following
            </button>
          </div>

          {/* Aksiyonlar — takip/mesaj yalnız başkasının profilinde; paylaş her zaman */}
          {profile.isSelf ? (
            <div className={styles.actions}>
              <ShareButton username={profile.username} displayName={displayName} />
            </div>
          ) : (
            <ProfileActions profile={profile} displayName={displayName} />
          )}
        </div>
        {/* Sticky Compact Header sentinel — bu nokta viewport'tan çıkınca
            kompakt header belirir (yalnız <720px, IntersectionObserver). */}
        <div ref={heroSentinelRef} aria-hidden className={styles.heroSentinel} />
      </div>

      {/* ── Mobil Tab Composition (<720px) — FAZ PROFİL-REDESIGN §1.
          ≥720px'te CSS bu şeridi gizler, tüm gruplar Bento akışında görünür. */}
      <div className={styles.tabStrip} role="tablist" aria-label="Profile section">
        {visibleTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={`${styles.tab} ${activeTab === t.key ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {activeTab === t.key && (
              <motion.span
                layoutId="profile-tab-indicator"
                className={styles.tabIndicator}
                /* Apple'ın segment geçişi: KRİTİK SÖNÜMLÜ, overshoot yok
                   (apple-design §4 — "damping 1.0, response 0.3–0.4";
                   bounce yalnız gesture momentum taşıdığında). Bir sekmeye
                   dokunmak momentum taşımaz — pill hedefe varıp durur,
                   zıplamaz. `bounce: 0` + `duration: 0.35` bu eşleşmenin
                   Motion API'sindeki karşılığı. */
                transition={springFor(!!reducedMotion, SPRING_UI)}
                aria-hidden
              />
            )}
            <span className={styles.tabLabel}>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ── İçerik kartları — Asimetrik Bento (Desktop) / Tab Filter (Mobil) ── */}
      <div className={styles.grid} data-tab={activeTab}>
        {/* ═══ 1. SIRA: Last Played + Interests (Özet / Desktop Row 1) ═══ */}
        <div className={styles.rowEquip} data-group="overview">
          {profile.rich?.lastPlayed && (
            <section
              className={`${styles.card} ${
                profile.interests.length > 0 ? styles.cardHalf : styles.cardHero
              } ${styles.cardCalm}`}
            >
              <h2 className={styles.cardTitle}>Last played</h2>
              <LastPlayedCard track={profile.rich.lastPlayed} />
            </section>
          )}

          {profile.interests.length > 0 && (
            <section
              className={`${styles.card} ${
                profile.rich?.lastPlayed ? styles.cardHalf : styles.cardHero
              }`}
            >
              <h2 className={styles.cardTitle}>Interests</h2>
              <ul className={styles.interests}>
                {profile.interests.map((key) => {
                  const it = interestLabel(key)
                  return (
                    <li key={key} className={styles.interestChip}>
                      {it.emoji} {it.label}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>

        {/* ═══ 2. SIRA: Most Played Artists + Tracks (Müzik / Desktop Row 2) ═══ */}
        <div className={styles.rowEquip} data-group="music">
          <TopArtistsCard
            artists={profile.topArtists}
            artistsImages={profile.topArtistsImages}
            canHide={profile.isSelf}
          />
          <TopTracksCard tracks={profile.topTracks} canHide={profile.isSelf} />
        </div>

        {/* ═══ 3. SIRA: Pinned Playlist (Özet + Müzik / Desktop Row 3) ═══
            Own + Public ortak — kullanıcının kendi seçtiği içerik (post
            karşılığı), "derin analytics" değil. */}
        {profile.rich?.featuredPlaylist && (
          <section
            className={`${styles.card} ${styles.cardHero} ${styles.cardCalm}`}
            data-group="pinned"
          >
            <h2 className={styles.cardTitle}>Pinned playlist</h2>
            <PinnedPlaylist playlist={profile.rich.featuredPlaylist} />
          </section>
        )}

        {/* ═══ 4. SIRA: Highlights (Müzik Kimliği / Own + Public) ═══
            Görev talimatı §2/§5: Public "post feed" karşılığı Last Played +
            Highlights + Top 5 Artists + Top 5 Tracks'ten oluşur. Highlights
            eskiden yalnız Streak & Genre Spectrum ile eşlenip "stats"
            grubuna hapsolmuştu — public'te hiç görünmüyordu. Artık bağımsız,
            her iki modda da müzik kimliğinin parçası. */}
        {profile.rich && (
          <section className={`${styles.card} ${styles.cardNarrow}`} data-group="music">
            <h2 className={styles.cardTitle}>
              <Sparkles size={15} strokeWidth={1.5} /> Highlights
            </h2>
            <TopArtistCard
              topArtist={profile.rich.favorites.topArtist}
              topSong={profile.rich.favorites.topSong}
            />
          </section>
        )}

        {/* ═══ 5–8. SIRA: Derin Analitik (SADECE Own Profile) ═══
            Görev talimatı §4/§12: "Own Profile = complete musical identity"
            — Listening popularity, Streak & genre spectrum, Discovery score
            ve L3 Derinlikli Veri Katmanı burada. Public Profile bunları
            GÖSTERMEZ ("gereksiz private/deep analytics YOK", §12) — sosyal
            keşif deneyimi, kişisel dashboard değil. */}
        {profile.isSelf && (
          <>
            {profile.rich && profile.rich.hourlyBuckets.length > 0 && (
              <section
                className={`${styles.card} ${styles.cardHero} ${styles.cardCalm}`}
                data-group="stats"
              >
                <h2 className={styles.cardTitle}>Listening popularity</h2>
                <ListeningIntensityCard
                  buckets={profile.rich.hourlyBuckets}
                  peakHour={profile.rich.peakHour?.hour ?? null}
                />
              </section>
            )}

            {profile.rich && (
              <section className={`${styles.card} ${styles.cardWide}`} data-group="stats">
                <h2 className={styles.cardTitle}>
                  <Flame size={15} strokeWidth={1.5} /> Streak & genre spectrum
                </h2>
                <StreakGenreCard
                  streak={profile.rich.streak}
                  genreSpectrum={profile.rich.genreSpectrum}
                />
              </section>
            )}

            {profile.rich && (
              <section
                className={`${styles.card} ${styles.cardHero} ${styles.cardCalm}`}
                data-group="stats"
              >
                <h2 className={styles.cardTitle}>Discovery score</h2>
                <DiscoveryScoreCard
                  score={profile.rich.discoveryScore}
                  genreCount={profile.rich.genreSpectrum.length}
                  vaultTracks={profile.rich.stats.vaultTracks}
                />
              </section>
            )}

            <section
              className={`${styles.card} ${styles.cardHero}`}
              data-group="stats"
              style={{ marginTop: 8 }}
            >
              <h2 className={styles.cardTitle}>
                <Sparkles size={15} strokeWidth={1.5} />
                Derinlikli Veri Katmanı
              </h2>
              <L3FeatureCardsGrid
                isUnlocked={profile.hasL3}
                carSessionsCount={profile.carSessionsCount}
                likedSongsCount={profile.likedSongsCount}
              />
            </section>
          </>
        )}
      </div>

      <FollowListModal
        key={followModalTab ?? 'followers'}
        open={followModalTab !== null}
        onClose={() => setFollowModalTab(null)}
        userId={profile.userId}
        followerCount={profile.followerCount}
        followingCount={profile.followingCount}
        initialTab={followModalTab ?? 'followers'}
      />
    </div>
  )
}

/* ── Top sanatçılar (gizle butonlu, yalnız isSelf) ── */
function TopArtistsCard({
  artists,
  artistsImages,
  canHide,
}: {
  artists: string[]
  artistsImages?: Record<string, string | null>
  canHide: boolean
}) {
  const { toast } = useToast()
  const [items, setItems] = useState(artists)
  const [pending, startTransition] = useTransition()
  if (items.length === 0) return null

  function onHide(name: string) {
    startTransition(async () => {
      const res = await hideProfileItem('artist', name)
      if (!res.ok) { toast('error', res.error); return }
      setItems((prev) => prev.filter((a) => a !== name))
      toast('success', `${name} gizlendi.`)
    })
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Most played artists</h2>
      {/* ≥720px: dikey liste (mevcut davranış). Mobilde CSS bunu gizler. */}
      <ol className={styles.list}>
        {items.map((artist, i) => (
          <li key={artist} className={styles.listRow}>
            <span className={styles.rank}>{String(i + 1).padStart(2, '0')}</span>
            <CoverArt
              kind="artist"
              id={artist}
              src={artistsImages?.[artist]}
              size={36}
              rounded
              alt=""
              fallback={<Music2 size={15} strokeWidth={1.5} />}
            />
            <Link
              href={`/artist/${encodeURIComponent(artist)}`}
              prefetch={false}
              className={`${styles.listName} entity-link`}
            >
              {artist}
            </Link>
            {canHide && (
              <button type="button" className={styles.hideBtn} onClick={() => onHide(artist)}
                disabled={pending} aria-label={`Hide ${artist}`} title="Hide">
                <EyeOff size={15} strokeWidth={1.5} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {/* <720px: horizontal carousel (FAZ PROFİL-REDESIGN §1). CSS ≥720px'te
          gizler — SSR'de iki ağaç da render edilir, hydration mismatch yok. */}
      <ol className={styles.listCarousel}>
        {items.map((artist, i) => (
          <li key={artist}>
            <Link href={`/artist/${encodeURIComponent(artist)}`} prefetch={false} className={styles.carouselCard}>
              <CoverArt
                kind="artist"
                id={artist}
                src={artistsImages?.[artist]}
                size={88}
                rounded
                alt=""
                className={styles.carouselCover}
                fallback={<Music2 size={20} strokeWidth={1.5} />}
              />
              <span className={styles.carouselRank}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.carouselName}>{artist}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ── Top şarkılar (gizle butonlu, yalnız isSelf) ── */
function TopTracksCard({ tracks, canHide }: { tracks: PublicProfileStripItem[]; canHide: boolean }) {
  const { toast } = useToast()
  const [items, setItems] = useState(tracks)
  const [pending, startTransition] = useTransition()
  if (items.length === 0) return null

  function onHide(t: PublicProfileStripItem) {
    if (!t.trackId) return
    const trackId = t.trackId
    startTransition(async () => {
      const res = await hideProfileItem('track', trackId)
      if (!res.ok) { toast('error', res.error); return }
      setItems((prev) => prev.filter((x) => x.trackId !== trackId))
      toast('success', 'Track hidden.')
    })
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>Most played tracks</h2>
      <ol className={styles.list}>
        {items.map((track) => (
          <li key={`${track.rank}-${track.title}`} className={styles.listRow}>
            <span className={styles.rank}>{String(track.rank).padStart(2, '0')}</span>
            <CoverArt
              kind="track"
              id={track.trackId ?? track.title ?? ''}
              src={track.imageUrl}
              size={36}
              rounded
              alt=""
              fallback={<Music2 size={15} strokeWidth={1.5} />}
            />
            <span className={styles.listInfo}>
              {track.trackId ? (
                <Link href={`/track/${track.trackId}`} prefetch={false} className={`${styles.listName} entity-link`}>
                  {track.title ?? '—'}
                </Link>
              ) : (
                <span className={styles.listName}>{track.title ?? '—'}</span>
              )}
              {track.artist ? (
                <Link
                  href={`/artist/${encodeURIComponent(track.artist)}`}
                  prefetch={false}
                  className={`${styles.listSub} entity-link`}
                >
                  {track.artist}
                </Link>
              ) : (
                <span className={styles.listSub}>—</span>
              )}
            </span>
            {canHide && track.trackId && (
              <button type="button" className={styles.hideBtn} onClick={() => onHide(track)}
                disabled={pending} aria-label={`${track.title ?? 'tracks'} gizle`} title="Hide">
                <EyeOff size={15} strokeWidth={1.5} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {/* <720px: horizontal carousel (FAZ PROFİL-REDESIGN §1). */}
      <ol className={styles.listCarousel}>
        {items.map((track) => (
          <li key={`${track.rank}-${track.title}`}>
            {track.trackId ? (
              <Link href={`/track/${track.trackId}`} prefetch={false} className={styles.carouselCard}>
                <CoverArt
                  kind="track"
                  id={track.trackId}
                  src={track.imageUrl}
                  size={88}
                  rounded
                  alt=""
                  className={styles.carouselCover}
                  fallback={<Music2 size={20} strokeWidth={1.5} />}
                />
                <span className={styles.carouselRank}>{String(track.rank).padStart(2, '0')}</span>
                <span className={styles.carouselName}>{track.title ?? '—'}</span>
                {track.artist && <span className={styles.carouselSub}>{track.artist}</span>}
              </Link>
            ) : (
              <div className={styles.carouselCard}>
                <CoverArt
                  kind="track"
                  id={track.title ?? ''}
                  src={track.imageUrl}
                  size={88}
                  rounded
                  alt=""
                  className={styles.carouselCover}
                  fallback={<Music2 size={20} strokeWidth={1.5} />}
                />
                <span className={styles.carouselRank}>{String(track.rank).padStart(2, '0')}</span>
                <span className={styles.carouselName}>{track.title ?? '—'}</span>
                {track.artist && <span className={styles.carouselSub}>{track.artist}</span>}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ── Kaydırılabilir foto galerisi (kendi profilinde ✏ ile yönetilir) ── */
function Gallery({ photos, name, editable, managed }: {
  photos: string[]
  name: string
  editable: boolean
  managed: ProfilePhoto[]
}) {
  const [idx, setIdx] = useState(0)
  const [managing, setManaging] = useState(false)
  const startX = useRef<number | null>(null)
  const has = photos.length > 0
  const count = photos.length

  function go(next: number) {
    setIdx(((next % count) + count) % count)
  }
  function onTouchStart(e: React.TouchEvent) { startX.current = e.touches[0]?.clientX ?? null }
  function onTouchEnd(e: React.TouchEvent) {
    if (startX.current == null) return
    const dx = (e.changedTouches[0]?.clientX ?? 0) - startX.current
    if (Math.abs(dx) > 40) go(dx < 0 ? idx + 1 : idx - 1)
    startX.current = null
  }

  return (
    <div className={styles.gallery}>
      <div
        className={styles.galleryFrame}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {has ? (
          <Image
            src={photos[idx]}
            alt={`${name} photo ${idx + 1}`}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 300px, 450px"
            priority={idx === 0}
            fetchPriority={idx === 0 ? 'high' : 'auto'}
            loading={idx === 0 ? 'eager' : 'lazy'}
            quality={80}
            className={styles.galleryImg}
            draggable={false}
          />
        ) : (
          <span className={styles.galleryFallback} aria-hidden>{name.charAt(0).toUpperCase()}</span>
        )}

        {/* Kendi profilinde: sağ üstte kalem → foto yönetimi */}
        {editable && (
          <button type="button" className={styles.editPhotos}
            onClick={() => setManaging(true)} aria-label="Edit photos">
            <Pencil size={16} strokeWidth={1.75} />
          </button>
        )}

        {count > 1 && (
          <>
            <div className={styles.dotsScrim} aria-hidden />
            <button type="button" className={`${styles.navBtn} ${styles.navPrev}`} onClick={() => go(idx - 1)} aria-label="Previous photo">
              <ChevronLeft size={20} />
            </button>
            <button type="button" className={`${styles.navBtn} ${styles.navNext}`} onClick={() => go(idx + 1)} aria-label="Next photo">
              <ChevronRight size={20} />
            </button>
            <div className={styles.dots} role="tablist" aria-label="Photos">
              {photos.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === idx}
                  aria-label={`Photo ${i + 1}`}
                  className={`${styles.dot} ${i === idx ? styles.dotActive : ''}`}
                  onClick={() => setIdx(i)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {editable && (
        <PhotoManagerModal
          open={managing}
          photos={managed}
          onClose={() => setManaging(false)}
        />
      )}
    </div>
  )
}

/* ── Aksiyonlar (takip/tanış/mesaj/engelle-bildir) ── */
function ProfileActions({ profile, displayName }: { profile: PublicProfile; displayName: string }) {
  const router = useRouter()
  const { toast } = useToast()
  const [pending, startTransition] = useTransition()
  const [following, setFollowing] = useState(profile.isFollowing)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentBody, setCommentBody] = useState('')

  const messageIsUnlocked = profile.isMutual

  function onToggleFollow() {
    startTransition(async () => {
      const res = following ? await unfollowUser(profile.userId) : await followUser(profile.userId)
      if (!res.ok) { toast('error', res.error); return }
      setFollowing(!following)
      router.refresh()
    })
  }
  function onMessage() {
    startTransition(async () => {
      const res = await openConversation(profile.userId)
      if (!res.ok) { toast('error', res.error); return }
      router.push(`/messages/${res.data.conversationId}`)
    })
  }
  function onSendComment() {
    const body = commentBody.trim()
    if (!body) return
    startTransition(async () => {
      const res = await sendComment(profile.userId, body)
      if (!res.ok) { toast('error', res.error); return }
      setCommentOpen(false); setCommentBody('')
      toast('success', 'Your meet message was sent.')
    })
  }

  return (
    <>
      <div className={styles.actions}>
        <button type="button" className={`${styles.action} ${styles.actionPrimary}`}
          onClick={onToggleFollow} disabled={pending}
          aria-label={following ? 'Unfollow' : 'Follow'}>
          {following ? <><UserCheck size={16} strokeWidth={1.5} />Following</>
                     : <><UserPlus size={16} strokeWidth={1.5} />Follow</>}
        </button>
        <button type="button" className={`${styles.action} ${styles.actionSecondary}`}
          onClick={messageIsUnlocked ? onMessage : () => setCommentOpen(true)} disabled={pending}
          aria-label={messageIsUnlocked ? 'Send message' : 'Send a meet message'}>
          {messageIsUnlocked ? <><MessageCircle size={16} strokeWidth={1.5} />Message</>
                             : <><MessageSquare size={16} strokeWidth={1.5} />Meet</>}
        </button>
        <ShareButton username={profile.username} displayName={displayName} variant="ghost" />
        <ReportBlockMenu
          targetUserId={profile.userId}
          targetType="profile"
          targetName={displayName}
          onBlocked={() => router.push('/discover')}
        />
      </div>

      {!messageIsUnlocked && (
        <p className={styles.hint}><Users size={12} strokeWidth={1.5} />Mutual follow opens messages.</p>
      )}

      <Modal open={commentOpen} onClose={() => setCommentOpen(false)} title={`Meet ${displayName}`}>
        <p className={styles.commentHint}>Write a short, respectful hello. If they accept, a chat opens.</p>
        <textarea className={styles.commentInput} value={commentBody}
          onChange={(e) => setCommentBody(e.target.value.slice(0, 500))}
          rows={4} maxLength={500} placeholder="Mention an artist you both listen to…"
          aria-label="Meet message" />
        <div className={styles.commentActions}>
          <span className={styles.commentCount}>{commentBody.length}/500</span>
          <Button variant="primary" onClick={onSendComment} loading={pending}
            disabled={commentBody.trim().length === 0 || pending}>
            <Send size={15} strokeWidth={1.5} />Send
          </Button>
        </div>
      </Modal>
    </>
  )
}
