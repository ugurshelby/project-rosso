import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'
import { memo } from 'react'
import {
  MOCK_COVERS,
  VIBE_SHOWCASE_CARDS,
  type VibeCardKey,
} from '@/lib/marketing/product-showcase'
import type { Dil } from '@/lib/marketing/dil'
import { SOZLUK } from '@/lib/marketing/sozluk'
import styles from './showcase-mockups.module.css'

type MockImgProps = {
  src: string
  className?: string
  width?: number
  height?: number
  fill?: boolean
  eager?: boolean
  fit?: 'cover' | 'contain'
}

function MockImg({
  src,
  className,
  width,
  height,
  fill,
  eager = false,
  fit = 'contain',
}: MockImgProps) {
  const ortak = {
    src,
    draggable: false,
    className,
    loading: eager ? ('eager' as const) : ('lazy' as const),
    sizes: '(max-width: 768px) 50vw, 360px',
    quality: 78,
  }

  if (fill) {
    return <Image {...ortak} alt="" fill style={{ objectFit: fit }} />
  }

  return (
    <Image
      {...ortak}
      alt=""
      width={width ?? 360}
      height={height ?? 360}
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

function MockChrome({
  label,
  dotColors,
}: {
  label: string
  dotColors: readonly [string, string, string]
}) {
  return (
    <div className={styles.mockChrome}>
      <div className={styles.mockDots} aria-hidden>
        {dotColors.map((color, idx) => (
          <span
            key={idx}
            className={`${styles.mockDot} ${idx === 1 ? styles.mockDotPrimary : ''}`}
            style={{ ['--dot-color' as string]: color } as CSSProperties}
          />
        ))}
      </div>
      <span className={styles.mockLabel}>{label}</span>
    </div>
  )
}

function MockShell({
  label,
  accent,
  dotColors,
  children,
}: {
  label: string
  accent: string
  dotColors: readonly [string, string, string]
  children: ReactNode
}) {
  return (
    <div
      className={styles.mockRoot}
      style={{ ['--mock-accent' as string]: accent } as CSSProperties}
    >
      <MockChrome label={label} dotColors={dotColors} />
      <div className={styles.mockBody}>{children}</div>
    </div>
  )
}

/** Kart → yelpazedeki konum sınıfları ve kapak (sıra: A · B · C). */
const VIBE_YERLESIM: Record<
  VibeCardKey,
  { kart: string; satir: string; kapak: string; eager?: boolean }
> = {
  'neon-drifter': { kart: styles.vibeCardA, satir: styles.vibeCaptionLineA, kapak: MOCK_COVERS.vibeA },
  'synthwave-romantic': {
    kart: styles.vibeCardB,
    satir: styles.vibeCaptionLineB,
    kapak: MOCK_COVERS.vibeB,
    eager: true,
  },
  stormbearer: { kart: styles.vibeCardC, satir: styles.vibeCaptionLineC, kapak: MOCK_COVERS.vibeC },
}

function baslikHarfi(ad: string): string {
  return ad
    .toLowerCase()
    .split(' ')
    .map((k) => k.charAt(0).toUpperCase() + k.slice(1))
    .join(' ')
}

export const VibeMockup = memo(function VibeMockup({
  accent,
  dotColors = ['#38bdf8', '#c084fc', '#fb923c'],
  activeVibeId = 'synthwave-romantic',
  onSelectVibe,
  dil = 'tr',
}: {
  accent: string
  dotColors?: readonly [string, string, string]
  activeVibeId?: string
  onSelectVibe?: (id: string) => void
  dil?: Dil
}) {
  const kartEtiketi = SOZLUK[dil].vibe.kartEtiketi

  return (
    <MockShell label="Vibe" accent={accent} dotColors={dotColors}>
      <div className={styles.vibeStage}>
        <div className={styles.vibeGlow} aria-hidden />
        <div className={styles.vibeFan}>
          {VIBE_SHOWCASE_CARDS.map((kart) => {
            const yer = VIBE_YERLESIM[kart.id]
            const aktif = activeVibeId === kart.id
            return (
              <button
                key={kart.id}
                type="button"
                className={`${styles.vibeCard} ${yer.kart} ${aktif ? styles.vibeCardActive : ''}`}
                style={{ ['--card-accent' as string]: kart.accent } as CSSProperties}
                aria-label={`${baslikHarfi(kart.name)} ${kartEtiketi}`}
                aria-pressed={aktif}
                onClick={() => onSelectVibe?.(kart.id)}
              >
                <ArtFrame src={yer.kapak} eager={yer.eager} />
                <span className={styles.vibeSpecular} aria-hidden />
              </button>
            )
          })}
          <div className={styles.vibeCaption} aria-live="polite">
            <div className={styles.vibeCaptionSet}>
              {VIBE_SHOWCASE_CARDS.map((kart) => (
                <span
                  key={kart.id}
                  className={`${styles.vibeCaptionLine} ${VIBE_YERLESIM[kart.id].satir} ${activeVibeId === kart.id ? styles.vibeCaptionLineActive : ''}`}
                >
                  <span className={styles.vibeLabel}>{baslikHarfi(kart.name)}</span>
                  <span className={styles.vibeSub}>
                    {dil === 'tr' ? kart.subTagsTr : kart.subTagsEn}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </MockShell>
  )
})
