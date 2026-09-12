'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { motion, useReducedMotion } from 'motion/react'
import {
  Music2, Users, MessageCircle, MessageSquare, UserPlus, UserCheck,
  Send, ChevronLeft, ChevronRight, Clock, EyeOff, MapPin, GraduationCap, Briefcase,
  Sparkles, Flame, Pencil,
} from 'lucide-react'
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
import { getIdentityWordMeaning, displayIdentityWord } from '@/lib/social/identity-word-meanings'
import {
  cinsiyetEtiketi,
  interestLabel,
  promptQuestion,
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
  const [openWord, setOpenWord] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ProfileTab>('ozet')
  const reducedMotion = useReducedMotion()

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
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.photoUrls[0]} alt="" />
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
              <strong>{profile.followerCount.toLocaleString('en-US')}</strong> Followers
            </button>
            <span className={styles.countDot} aria-hidden>·</span>
            <button
              type="button"
              className={styles.countBtn}
              onClick={() => setFollowModalTab('following')}
            >
              <strong>{profile.followingCount.toLocaleString('en-US')}</strong> Following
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
        {PROFILE_TABS.map((t) => (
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

      {/* ── İçerik kartları — Bento (≥720px) / Tab panel (mobil) ──
          Her grup `.tabPanel` (her zaman display:contents) + koşullu
          `.tabPanelHidden` alır — CSS kaynak sırası ikincisini kazandırır
          (bkz. public-profile-view.module.css yorumu). */}
      <div className={styles.grid}>
        {/* ═══ ÖZET ═══ */}
        <div
          className={[styles.tabPanel, activeTab !== 'ozet' ? styles.tabPanelHidden : '']
            .filter(Boolean)
            .join(' ')}
        >
        {/* HERO KART — bu insanı en çok anlatan şey: kendi seçtiği kimlik
            kelimeleri. Tam genişlik + accent yıkaması (bkz. .cardHero). */}
        {profile.identityWords.length > 0 && (
          <section className={`${styles.card} ${styles.cardHero}`}>
            <h2 className={styles.cardTitle}>Musical identity</h2>
            <p className={styles.identityHint}>Every word has a meaning — tap to open.</p>
            <ul className={styles.identityWords}>
              {profile.identityWords.slice(0, 5).map((w) => (
                <li key={w}>
                  <button
                    type="button"
                    className={styles.identityWord}
                    onClick={() => setOpenWord(w)}
                  >
                    {displayIdentityWord(w)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Müzik prompt'ları (§5.2) — kendi cümleleri, geniş kart ── */}
        {profile.prompts.length > 0 && (
          <section className={`${styles.card} ${styles.cardWide}`}>
            <h2 className={styles.cardTitle}>Words</h2>
            <ul className={styles.prompts}>
              {profile.prompts.map((p) => (
                <li key={p.key} className={styles.promptRow}>
                  <span className={styles.promptQ}>{promptQuestion(p.key)}</span>
                  {p.trackId ? (
                    <span className={styles.promptTrack}>
                      <CoverArt kind="track" id={p.trackId} alt="" size={40}
                        className={styles.promptArt}
                        fallback={<Music2 size={16} strokeWidth={1.5} aria-hidden />} />
                      <span className={styles.promptA}>{p.answer}</span>
                    </span>
                  ) : (
                    <span className={styles.promptA}>{p.answer}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── İlgi alanları (§P3) ──
            SATIR EŞİ: yukarıdaki "Words" (4) ile birlikte 4+2=6 eder.
            Bu ikisi daima ardışık kalmalı — arasına kart girerse satır
            bozulur (bkz. .grid yorumu, "satır kompozisyonu"). */}
        {profile.interests.length > 0 && (
          <section className={`${styles.card} ${styles.cardNarrow}`}>
            <h2 className={styles.cardTitle}>Interests</h2>
            <ul className={styles.interests}>
              {profile.interests.map((key) => {
                const it = interestLabel(key)
                return <li key={key} className={styles.interestChip}>{it.emoji} {it.label}</li>
              })}
            </ul>
          </section>
        )}

        {/* Son Çalınan — canlı nabız. Kendi satırında tam genişlik:
            tek başına kaldığı için `cardNarrow` (2) bırakılsaydı satırda
            4 birimlik delik açardı. Geniş yüzeyde kapak+başlık yatay
            yayılır, kart boş görünmez. */}
        {profile.rich?.lastPlayed && (
          <section className={`${styles.card} ${styles.cardHero} ${styles.cardCalm}`}>
            <h2 className={styles.cardTitle}>Last played</h2>
            <LastPlayedCard track={profile.rich.lastPlayed} />
          </section>
        )}
        </div>

        {/* ═══ MÜZİK ═══ */}
        <div
          className={[styles.tabPanel, activeTab !== 'muzik' ? styles.tabPanelHidden : '']
            .filter(Boolean)
            .join(' ')}
        >
        <TopArtistsCard artists={profile.topArtists} canHide={profile.isSelf} />
        <TopTracksCard tracks={profile.topTracks} canHide={profile.isSelf} />

        {/* SATIR: Sabitlenmiş Liste (4) + Tür Haritası (2) = 6.
            İkisi ardışık — arasına kart girmemeli. */}
        {profile.rich?.featuredPlaylist && (
          <section className={`${styles.card} ${styles.cardWide}`}>
            <h2 className={styles.cardTitle}>Pinned list</h2>
            <PinnedPlaylist playlist={profile.rich.featuredPlaylist} />
          </section>
        )}

        {/* Tür haritası — bar listesi, dar kolonda dikey akar. */}
        {profile.topGenres.length > 0 && (
          <section className={`${styles.card} ${styles.cardNarrow}`}>
            <h2 className={styles.cardTitle}>Genre map</h2>
            <div className={styles.genreBars}>
              {profile.topGenres.map(({ genre, weight }, i) => {
                const max = profile.topGenres[0]?.weight || 1
                const pct = Math.round((weight / max) * 100)
                return (
                  <div key={genre} className={styles.genreRow}>
                    <span className={styles.genreLabel}>{genre}</span>
                    <span className={styles.genreTrack} aria-hidden>
                      <span
                        className={styles.genreFill}
                        data-rank={i === 0 ? 'top' : undefined}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        )}
        </div>

        {/* ═══ İSTATİSTİK ═══
            TAM AYNA (Efendim kararı 2026-08-06) — bu kartlar eskiden
            `profile.isSelf` ile kilitliydi; başkasının profili kendi
            profilimize göre çorak görünüyordu.

            Efendim: "Profil sayfası şablon olur — kendi profilime bakarken
            ekstra düzenleme yapabilirim, başkasınınkinde yapamam ama
            section'ları ve verileri aynı zenginlikte görürüm."

            ⚠ Gizlilik engeli YOK: `rich` sunucuda zaten `isSelf`'e göre değil
            FAZ YETKİSİNE göre dolduruluyor (profile.ts §P0.3) — veri
            görüntüleyene zaten gönderiliyordu, yalnız UI gizliyordu.
            Sahiplik farkı **düzenleme** yetkisinde kalır (canHide vb.). */}
        <div
          className={[styles.tabPanel, activeTab !== 'istatistik' ? styles.tabPanelHidden : '']
            .filter(Boolean)
            .join(' ')}
        >
        {/* SATIR 1: Dinleme Yoğunluğu (4) + Dinleme dakikası (2) = 6.
            🔴 Sıra DEĞİŞTİ (2026-08-13, Efendim'in ekran görüntüsü):
            eskiden dizilim 2,4,4,2,2 idi — hiçbir satır 6'ya tamamlanmıyor,
            her satır sonunda delik kalıyordu. Grafik önce geliyor çünkü
            satırın "ağır" öğesi solda olmalı (okuma yönü). */}
        {profile.rich && profile.rich.hourlyBuckets.length > 0 && (
          <section className={`${styles.card} ${styles.cardWide}`}>
            <h2 className={styles.cardTitle}>Listening intensity</h2>
            <ListeningIntensityCard
              buckets={profile.rich.hourlyBuckets}
              peakHour={profile.rich.peakHour?.hour ?? null}
            />
          </section>
        )}

        <section className={`${styles.card} ${styles.cardNarrow}`}>
          <h2 className={styles.cardTitle}>Listening</h2>
          <div className={styles.metric}>
            <Clock size={18} strokeWidth={1.5} className={styles.metricIcon} />
            <span className={styles.metricValue}>
              {profile.listeningMinutes != null
                ? profile.listeningMinutes.toLocaleString('en-US')
                : '—'}
            </span>
            <span className={styles.metricLabel}>minutes · last year</span>
          </div>
        </section>

        {profile.rich && (
          <>
            {/* SATIR 2: Seri & Tür Spektrumu (4) + Öne Çıkanlar (2) = 6 */}
            <section className={`${styles.card} ${styles.cardWide}`}>
              <h2 className={styles.cardTitle}><Flame size={15} strokeWidth={1.5} /> Streak & genre spectrum</h2>
              <StreakGenreCard streak={profile.rich.streak} genreSpectrum={profile.rich.genreSpectrum} />
            </section>
            <section className={`${styles.card} ${styles.cardNarrow}`}>
              <h2 className={styles.cardTitle}><Sparkles size={15} strokeWidth={1.5} /> Highlights</h2>
              <TopArtistCard
                topArtist={profile.rich.favorites.topArtist}
                topSong={profile.rich.favorites.topSong}
              />
            </section>
            {/* SATIR 3: Keşif Skoru tek başına — tam satır (`cardCalm`:
                genişliği alır, accent almaz). 2 birim bırakılsaydı yanında
                4 birimlik delik kalırdı. */}
            <section className={`${styles.card} ${styles.cardHero} ${styles.cardCalm}`}>
              <h2 className={styles.cardTitle}>Discovery score</h2>
              <DiscoveryScoreCard
                score={profile.rich.discoveryScore}
                genreCount={profile.rich.genreSpectrum.length}
                vaultTracks={profile.rich.stats.vaultTracks}
              />
            </section>
          </>
        )}

        {/* KATMAN 3 (L3) ATIL VE DERİNLİKLİ KİMLİK KARTLARI (Araba, Beğeni, Inferences, Sessiz Küratör) */}
        <section className={`${styles.card} ${styles.cardHero}`} style={{ marginTop: 12 }}>
          <h2 className={styles.cardTitle}>
            <Sparkles size={15} strokeWidth={1.5} />
            Derinlikli Veri Katmanı
          </h2>
          <L3FeatureCardsGrid isUnlocked={false} />
        </section>
        </div>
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

      <Modal open={openWord !== null} onClose={() => setOpenWord(null)} title={openWord ?? ''}>
        {openWord && (() => {
          const meaning = getIdentityWordMeaning(openWord)
          return (
            <div className={styles.identityPanel}>
              {meaning && <span className={styles.identityAxis}>{meaning.axis}</span>}
              <p className={styles.identityMeaning}>
                {meaning?.meaning ?? 'This word’s meaning hasn’t been added yet.'}
              </p>
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}

/* ── Top sanatçılar (gizle butonlu, yalnız isSelf) ── */
function TopArtistsCard({ artists, canHide }: { artists: string[]; canHide: boolean }) {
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
            <CoverArt kind="artist" id={artist} size={36} rounded alt=""
              fallback={<Music2 size={15} strokeWidth={1.5} />} />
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
              <CoverArt kind="artist" id={artist} size={88} rounded alt=""
                className={styles.carouselCover}
                fallback={<Music2 size={20} strokeWidth={1.5} />} />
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
            <CoverArt kind="track" id={track.trackId ?? track.title ?? ''} size={36} rounded alt=""
              fallback={<Music2 size={15} strokeWidth={1.5} />} />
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
                <CoverArt kind="track" id={track.trackId} size={88} rounded alt=""
                  className={styles.carouselCover}
                  fallback={<Music2 size={20} strokeWidth={1.5} />} />
                <span className={styles.carouselRank}>{String(track.rank).padStart(2, '0')}</span>
                <span className={styles.carouselName}>{track.title ?? '—'}</span>
                {track.artist && <span className={styles.carouselSub}>{track.artist}</span>}
              </Link>
            ) : (
              <div className={styles.carouselCard}>
                <CoverArt kind="track" id={track.title ?? ''} size={88} rounded alt=""
                  className={styles.carouselCover}
                  fallback={<Music2 size={20} strokeWidth={1.5} />} />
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
          // 🔴 2026-08-11 (LCP turu) — bu görsel /profile'ın LCP elemanı.
          // Kimlikli ölçüm: resourceLoadDelay 3.536ms, LCP'nin %62'si.
          // `PublicProfileView` tamamen 'use client' olduğu için görsel
          // isteği ancak hydration bitip state kurulunca atılıyordu.
          // `next/image`'a TAŞINMADI: proje `CoverArt` ile IntersectionObserver
          // tabanlı özel bir lazy-proxy kullanıyor (bkz. cover-art.tsx) — bu
          // sayfada `photos[idx]` zaten çözülmüş Storage URL'i, next/image
          // remotePatterns eklemeden tek satırlık düzeltme yeterli:
          // `fetchPriority="high"` tarayıcıya bu isteği ERKEN önceliklendirmesini
          // söyler, hydration'ı beklemez.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photos[idx]}
            alt={`${name} photo ${idx + 1}`}
            className={styles.galleryImg}
            draggable={false}
            fetchPriority="high"
            decoding="async"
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
