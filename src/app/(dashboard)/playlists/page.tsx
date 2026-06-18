import type { Metadata } from 'next'
import Link from 'next/link'
import { Music } from 'lucide-react'
import styles from './playlists.module.css'

export const metadata: Metadata = {
  title: "Playlist'ler -- Rosso",
}

export default function PlaylistsPage() {
  return (
    <div className={styles.page}>
      {/* Page header */}
      <div className={styles.header}>
        <p className={styles.eyebrow}>Kutuphane</p>
        <h1 className={styles.title}>Playlist&apos;ler</h1>
      </div>

      {/* Stat bar */}
      <div className={styles.statBar}>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Playlist</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Platform</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>Sarki</span>
        </div>
      </div>

      {/* Platform status strip */}
      <div className={styles.platformStrip}>
        <p className={styles.sectionEyebrow}>Platform Durumu</p>
        <ul className={styles.platformList} aria-label="Platform baglanti durumu">
          <li className={styles.platformItem}>
            <span
              className={styles.platformDot}
              style={{ background: '#1DB954' }}
              aria-hidden
            />
            <span className={styles.platformName}>Spotify</span>
            <span className={styles.platformStatus}>Bagli degil</span>
            <Link href="/settings/platforms" className={styles.platformConnect}>
              Baglan
            </Link>
          </li>
          <li className={styles.platformItem}>
            <span
              className={styles.platformDot}
              style={{ background: '#FC3C44' }}
              aria-hidden
            />
            <span className={styles.platformName}>Apple Music</span>
            <span className={styles.platformStatus}>Bagli degil</span>
            <Link href="/settings/platforms" className={styles.platformConnect}>
              Baglan
            </Link>
          </li>
          <li className={styles.platformItem}>
            <span
              className={styles.platformDot}
              style={{ background: '#FF0000' }}
              aria-hidden
            />
            <span className={styles.platformName}>YouTube Music</span>
            <span className={styles.platformStatus}>Bagli degil</span>
            <Link href="/settings/platforms" className={styles.platformConnect}>
              Baglan
            </Link>
          </li>
        </ul>
      </div>

      {/* Playlist grid section */}
      <div className={styles.playlistSection}>
        <p className={styles.sectionEyebrow}>Playlist&apos;ler</p>
        <div className={styles.playlistGrid} aria-label="Playlist yer tutucular">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={styles.placeholderCard} aria-hidden>
              <div className={styles.placeholderIcon}>
                <Music size={16} />
              </div>
              <span className={styles.placeholderTitle}>---</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom note */}
      <p className={styles.bottomNote}>
        Platform baglandiginda playlist&apos;lerin burada gorunur
      </p>
    </div>
  )
}
