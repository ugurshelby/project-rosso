import type { CSSProperties, ImgHTMLAttributes, ReactNode } from 'react'
import { memo } from 'react'
import { MOCK_COVERS } from '@/lib/marketing/product-showcase'
import styles from './showcase-mockups.module.css'

type MockImgProps = {
  src: string
  className?: string
  width?: number
  height?: number
  fill?: boolean
  eager?: boolean
  /** Recap dışında tüm vibe kartları contain ile gösterilir. */
  fit?: 'cover' | 'contain'
}

function MockImg({ src, className, width, height, fill, eager, fit = 'contain' }: MockImgProps) {
  const shared: ImgHTMLAttributes<HTMLImageElement> = {
    src,
    alt: '',
    decoding: 'async',
    loading: eager ? 'eager' : 'lazy',
    draggable: false,
    className,
  }

  if (fill) {
    return (
      <img
        {...shared}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: fit,
        }}
      />
    )
  }

  return (
    <img
      {...shared}
      width={width}
      height={height}
      style={{ objectFit: fit }}
    />
  )
}

/** 1:1 vibe kartı — crop yok, tam görünür. */
function ArtFrame({
  src,
  className,
  eager,
}: {
  src: string
  className?: string
  eager?: boolean
}) {
  return (
    <div className={`${styles.artFrame} ${className ?? ''}`}>
      <MockImg src={src} fill fit="contain" eager={eager} />
    </div>
  )
}

function MockChrome({ route }: { route: string }) {
  return (
    <div className={styles.mockChrome}>
      <div className={styles.mockDots} aria-hidden>
        <span className={styles.mockDot} />
        <span className={`${styles.mockDot} ${styles.mockDotActive}`} />
        <span className={styles.mockDot} />
      </div>
      <span className={styles.mockRoute}>{route}</span>
    </div>
  )
}

function MockShell({
  route,
  accent,
  children,
}: {
  route: string
  accent: string
  children: ReactNode
}) {
  return (
    <div
      className={styles.mockRoot}
      style={{ ['--mock-accent' as string]: accent } as CSSProperties}
    >
      <MockChrome route={route} />
      <div className={styles.mockBody}>{children}</div>
    </div>
  )
}

export const RecapMockup = memo(function RecapMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/recap/mayis-2026" accent={accent}>
      <div className={styles.recapStage}>
        <MockImg src={MOCK_COVERS.recap} fill fit="cover" eager className={styles.recapCover} />
        <div className={styles.recapScrim} aria-hidden />
        <div className={styles.recapTop}>
          <span className={styles.recapPeriod}>Mayıs 2026</span>
          <span className={styles.recapCounter}>02 / 05</span>
        </div>
        <div className={styles.recapBottom}>
          <h4 className={styles.recapTitle}>Uykusuz Indie Ayı</h4>
          <div className={styles.recapStats}>
            <span className={styles.recapStat}>2.340 dk</span>
            <span className={styles.recapStat}>41× tekrar</span>
            <span className={styles.recapStat}>Hip-Hop %48</span>
          </div>
        </div>
      </div>
    </MockShell>
  )
})

export const JourneyMockup = memo(function JourneyMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/journey" accent={accent}>
      <div className={styles.journeyGrid}>
        <div className={styles.journeySpine}>
          <div className={styles.journeyYear}>
            <span className={`${styles.journeyYearNum} ${styles.journeyYearNumMuted}`}>2023</span>
            <span className={styles.journeyYearTag}>Maksimum hacim</span>
          </div>
          <div className={styles.journeyYear}>
            <span className={styles.journeyYearNum}>2025</span>
            <span className={styles.journeyYearTag}>Kırılma yılı</span>
          </div>
        </div>
        <div className={styles.journeyBento}>
          <div className={`${styles.journeyCell} ${styles.journeyCellWide}`}>
            <span className={styles.journeyCellLabel}>Dinlediğin türler</span>
            <span className={styles.journeyCellValue}>Hip-Hop · 43 tür · 6 yıl</span>
          </div>
          <div className={styles.journeyCell}>
            <span className={styles.journeyCellLabel}>O yılın yüzleri</span>
            <div className={styles.journeyCovers}>
              <ArtFrame src={MOCK_COVERS.journeyA} className={styles.journeyCoverFrame} />
              <ArtFrame src={MOCK_COVERS.journeyB} className={styles.journeyCoverFrame} />
              <ArtFrame src={MOCK_COVERS.journeyC} className={styles.journeyCoverFrame} />
            </div>
          </div>
          <div className={styles.journeyCell}>
            <span className={styles.journeyCellLabel}>Keşif oranı</span>
            <span className={styles.journeyCellValue}>%33 → %27</span>
            <span className={styles.journeyCellHint}>Daha derine indin</span>
          </div>
        </div>
      </div>
    </MockShell>
  )
})

export const VibeMockup = memo(function VibeMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/taste" accent={accent}>
      <div className={styles.vibeFan}>
        <div className={`${styles.vibeCard} ${styles.vibeCardA}`}>
          <ArtFrame src={MOCK_COVERS.vibeA} />
        </div>
        <div className={`${styles.vibeCard} ${styles.vibeCardB}`}>
          <ArtFrame src={MOCK_COVERS.vibeB} eager />
        </div>
        <div className={`${styles.vibeCard} ${styles.vibeCardC}`}>
          <ArtFrame src={MOCK_COVERS.vibeC} />
        </div>
        <span className={styles.vibeLabel}>Neon Drifter</span>
        <span className={styles.vibeSub}>Gece · synth · tekrar</span>
      </div>
    </MockShell>
  )
})

export const TasteMockup = memo(function TasteMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/taste" accent={accent}>
      <div className={styles.tasteLayout}>
        <div className={styles.tasteHero}>
          <h4 className={styles.tasteIdentity}>Gece Kurdu</h4>
          <p className={styles.tasteBlurb}>
            Çekirdeğin rock ve hip-hop; bugün ambient ve geç saat synth&apos;leriyle açılıyor.
          </p>
        </div>
        <div className={styles.tasteStrips}>
          <div className={styles.tasteStrip}>
            <span className={styles.tasteStripLabel}>Şu an</span>
            <ArtFrame src={MOCK_COVERS.tasteNow} className={styles.tasteStripFrame} />
            <p className={styles.tasteStripTrack}>Midnight City</p>
            <p className={styles.tasteStripArtist}>M83 · 03:42</p>
          </div>
          <div className={styles.tasteStrip}>
            <span className={styles.tasteStripLabel}>Değişmeyenler</span>
            <ArtFrame src={MOCK_COVERS.tasteCore} className={styles.tasteStripFrame} />
            <div className={styles.tasteBars}>
              <div className={styles.tasteBarRow}>
                <span>Hip-Hop</span>
                <span className={styles.tasteBarTrack}>
                  <span className={styles.tasteBarFill} style={{ width: '72%' }} />
                </span>
              </div>
              <div className={styles.tasteBarRow}>
                <span>Indie</span>
                <span className={styles.tasteBarTrack}>
                  <span className={styles.tasteBarFill} style={{ width: '48%' }} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MockShell>
  )
})

export const DiscoverMockup = memo(function DiscoverMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/discover" accent={accent}>
      <div className={styles.discoverList}>
        <div className={styles.matchRow}>
          <ArtFrame src={MOCK_COVERS.discoverA} className={styles.matchAvatarFrame} />
          <div className={styles.matchInfo}>
            <p className={styles.matchName}>selin.k</p>
            <p className={styles.matchShared}>Khruangbin · Mac DeMarco · gece seansları</p>
          </div>
          <span className={styles.matchScore}>%87</span>
        </div>
        <div className={styles.matchRow}>
          <ArtFrame src={MOCK_COVERS.discoverB} className={styles.matchAvatarFrame} />
          <div className={styles.matchInfo}>
            <p className={styles.matchName}>emre.v</p>
            <p className={styles.matchShared}>Tame Impala · Aspova · indie keşif</p>
          </div>
          <span className={styles.matchScore}>%79</span>
        </div>
        <div className={styles.matchRow}>
          <ArtFrame src={MOCK_COVERS.vibeC} className={styles.matchAvatarFrame} />
          <div className={styles.matchInfo}>
            <p className={styles.matchName}>deniz.m</p>
            <p className={styles.matchShared}>Radiohead · Daft Punk · odak modu</p>
          </div>
          <span className={styles.matchScore}>%74</span>
        </div>
      </div>
    </MockShell>
  )
})

export const MessagesMockup = memo(function MessagesMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/messages" accent={accent}>
      <div className={styles.msgLayout}>
        <div className={styles.msgSidebar}>
          <div className={`${styles.msgThread} ${styles.msgThreadActive}`}>
            <ArtFrame src={MOCK_COVERS.discoverA} className={styles.msgThreadAvatarFrame} />
            <span className={styles.msgThreadName}>selin.k</span>
          </div>
          <div className={styles.msgThread}>
            <ArtFrame src={MOCK_COVERS.discoverB} className={styles.msgThreadAvatarFrame} />
            <span className={styles.msgThreadName}>emre.v</span>
          </div>
        </div>
        <div className={styles.msgPane}>
          <div className={`${styles.msgBubble} ${styles.msgBubbleThem}`}>
            Mayıs recap&apos;indeki Khruangbin parçası çok iyiymiş — aynı frekanstayız galiba.
            <span className={styles.msgTrackChip}>
              <ArtFrame src={MOCK_COVERS.journeyB} className={styles.msgTrackArt} />
              Time (You and I)
            </span>
          </div>
          <div className={`${styles.msgBubble} ${styles.msgBubbleMe}`}>
            Dinledim, playlist&apos;ine de baktım. Gece sürüşü listesi tam benlik.
          </div>
        </div>
      </div>
    </MockShell>
  )
})

export const ProfileMockup = memo(function ProfileMockup({ accent }: { accent: string }) {
  return (
    <MockShell route="/u/emre-v" accent={accent}>
      <div className={styles.profileLayout}>
        <div className={styles.profileHeader}>
          <ArtFrame src={MOCK_COVERS.discoverB} className={styles.profileAvatarFrame} />
          <div>
            <h4 className={styles.profileName}>Emre V.</h4>
            <span className={styles.profileHandle}>@emre.v · İstanbul</span>
            <span className={styles.profileVibeTag}>Gece Kurdu</span>
          </div>
        </div>
        <div className={styles.profileBody}>
          <ArtFrame src={MOCK_COVERS.profileVibe} className={styles.profileVibeFrame} />
          <div className={styles.profileFeatured}>
            <span className={styles.profileFeaturedLabel}>Öne çıkan liste</span>
            <div className={styles.profilePlaylist}>
              <ArtFrame src={MOCK_COVERS.profilePlaylist} className={styles.profilePlaylistArt} />
              <div>
                <p className={styles.profilePlaylistTitle}>Gece sürüşü</p>
                <p className={styles.profilePlaylistMeta}>42 parça · Spotify · her Cuma</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MockShell>
  )
})

export const PlaylistsMockup = memo(function PlaylistsMockup({ accent }: { accent: string }) {
  const items = [
    { cover: MOCK_COVERS.playlistA, title: 'Sabah ritüeli', meta: '28 parça · Spotify' },
    { cover: MOCK_COVERS.playlistB, title: 'Yaz günlüğü', meta: '64 parça · YouTube' },
    { cover: MOCK_COVERS.playlistC, title: 'Odak modu', meta: '19 parça · Apple' },
    { cover: MOCK_COVERS.playlistD, title: 'Taşıma kuyruğu', meta: '12 parça · bekliyor' },
  ] as const

  return (
    <MockShell route="/playlists" accent={accent}>
      <div className={styles.playlistGrid}>
        {items.map((item) => (
          <div key={item.title} className={styles.playlistCard}>
            <ArtFrame src={item.cover} className={styles.playlistArtFrame} />
            <p className={styles.playlistTitle}>{item.title}</p>
            <span className={styles.playlistMeta}>{item.meta}</span>
          </div>
        ))}
      </div>
    </MockShell>
  )
})

const MOCKUP_BY_KEY = {
  recap: RecapMockup,
  journey: JourneyMockup,
  vibe: VibeMockup,
  taste: TasteMockup,
  discover: DiscoverMockup,
  messages: MessagesMockup,
  profile: ProfileMockup,
  playlists: PlaylistsMockup,
} as const

export const ShowcaseMockup = memo(function ShowcaseMockup({
  sceneKey,
  accent,
}: {
  sceneKey: string
  accent: string
}) {
  const Mock = MOCKUP_BY_KEY[sceneKey as keyof typeof MOCKUP_BY_KEY]
  if (!Mock) return null
  return <Mock accent={accent} />
})
