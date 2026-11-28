import Link from 'next/link'
import { Plus, Sparkle, Heart } from 'lucide-react'
import { getT } from '@/lib/i18n/server'
import { formatNumber } from '@/lib/i18n'
import { sizedUrl } from '@/lib/images/sized-url'
import styles from './playlist-hero.module.css'

interface PlaylistHeroProps {
  playlistCount: number
  /** Geriye dönük imza uyumu için korunur. */
  platformCount?: number
  trackCount: number
  /** Aksiyon şeridi — yalnız bağlı platform varsa anlamlı. */
  showCreate?: boolean
  showMood?: boolean
  showLiked?: boolean
  /** Aylık otomatik playlist kuralı açık mı? (Create kartında nokta göstergesi) */
  autoPlaylistEnabled?: boolean
  /** Kütüphanedeki öne çıkan playlist kapakları — büyük ölçekli ambient blur kaynağını besler. */
  coverUrls?: string[]
  /** Kapak yoksa veya ikincil renk sızıntısı için 1:1 vibe-card sanat eseri (`/vibe-cards/{id}.webp`). */
  vibeCardSrc?: string | null
}

/**
 * Playlist sayfası Hero bölümü — Atmosferik Ambient Blur & Koyu Optik Glassmorphism.
 *
 * - Eski 5'li kapak stack'i kaldırıldı; yerine seçili kapaklardan (yoksa vibe-cards'tan)
 *   beslenen, 1:1 kırpılmamış kaynaklı geniş yumuşak ambient color bleed arka planı kuruldu.
 * - Create, Mood ve Liked kartları koyu cam derinliği, ince kenar ışığı ve seçici renk
 *   kırılmasıyla yeniden tasarlandı.
 * - Tipografi, arama kutusu, sıralama/görünüm toggle'ları ve alt ızgaraya dokunulmadı.
 */
export async function PlaylistHero({
  playlistCount,
  trackCount,
  showCreate = false,
  showMood = false,
  showLiked = false,
  autoPlaylistEnabled = false,
  coverUrls = [],
  vibeCardSrc = null,
}: PlaylistHeroProps) {
  const { t, locale } = await getT()

  const ozet =
    playlistCount > 0
      ? t('playlists.hero.summaryWithCounts', {
          count: formatNumber(playlistCount, locale),
          tracks: formatNumber(trackCount, locale),
        })
      : t('playlists.hero.summaryEmpty')

  const validCovers = coverUrls.filter(Boolean)
  const primaryAmbientSrc = validCovers[0] ?? vibeCardSrc ?? null
  const secondaryAmbientSrc = validCovers[1] ?? vibeCardSrc ?? validCovers[0] ?? null

  return (
    <header className={styles.hero}>
      {/* Büyük ölçekli, kesintisiz ambient blur & color bleed arka planı (1:1 kırpılmamış kaynaklar) */}
      <div className={styles.ambientCanvas} aria-hidden>
        {primaryAmbientSrc && (
          <div className={styles.ambientOrbPrimary}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 1:1 atmosferik blur kaynağı */}
            <img
              src={sizedUrl(primaryAmbientSrc, 64)}
              alt=""
              className={styles.ambientImg}
              loading="lazy"
              fetchPriority="low"
              decoding="async"
            />
          </div>
        )}
        {secondaryAmbientSrc && (
          <div className={styles.ambientOrbSecondary}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 1:1 atmosferik renk sızıntısı kaynağı */}
            <img
              src={sizedUrl(secondaryAmbientSrc, 64)}
              alt=""
              className={styles.ambientImg}
              loading="lazy"
              fetchPriority="low"
              decoding="async"
            />
          </div>
        )}
        <div className={styles.ambientVioletWash} />
        <div className={styles.heroScrim} />
      </div>

      <div className={styles.headRow}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{t('playlists.hero.title')}</h1>
          <p className={styles.subtitle}>{ozet}</p>
        </div>
      </div>

      {(showCreate || showMood || showLiked) && (
        <div className={styles.heroCards}>
          {showCreate && (
            <Link href="/playlists/create" className={`${styles.heroCard} ${styles.heroCardCreate}`}>
              <div className={styles.heroCardTop}>
                <span className={styles.heroCardIcon}>
                  <Plus size={18} strokeWidth={1.85} aria-hidden />
                </span>
                {autoPlaylistEnabled && (
                  <span
                    className={styles.actionDot}
                    role="img"
                    aria-label="on"
                    title={t('playlists.hero.autoPlaylistOn')}
                  />
                )}
              </div>
              <span className={styles.heroCardTitle}>{t('playlists.hero.cards.create.title')}</span>
              <span className={styles.heroCardDesc}>{t('playlists.hero.cards.create.desc')}</span>
            </Link>
          )}

          {/* "Mood" marka terimi — çevrilmez, dilden bağımsız aynı yazılır. */}
          {showMood && (
            <Link href="/playlists/mood" className={`${styles.heroCard} ${styles.heroCardMood}`}>
              <div className={styles.heroCardTop}>
                <span className={styles.heroCardIcon}>
                  <Sparkle size={18} strokeWidth={1.85} aria-hidden />
                </span>
              </div>
              <span className={styles.heroCardTitle}>Mood</span>
              <span className={styles.heroCardDesc}>{t('playlists.hero.cards.mood.desc')}</span>
            </Link>
          )}

          {showLiked && (
            <Link href="/playlists/liked" className={`${styles.heroCard} ${styles.heroCardLiked}`}>
              <div className={styles.heroCardTop}>
                <span className={styles.heroCardIcon}>
                  <Heart size={18} strokeWidth={1.85} aria-hidden />
                </span>
              </div>
              <span className={styles.heroCardTitle}>{t('playlists.hero.cards.liked.title')}</span>
              <span className={styles.heroCardDesc}>{t('playlists.hero.cards.liked.desc')}</span>
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
