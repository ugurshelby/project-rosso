import { getCarSessionsSummary } from '@/lib/journey/car-sessions'
import { LockedPreview } from '@/components/ui/locked-preview'
import styles from '@/components/journey/journey-view.module.css'

export async function CarSessionsBento({
  userId,
  hasL3,
}: {
  userId: string
  hasL3: boolean
}) {
  if (!hasL3) {
    return (
      <LockedPreview
        badgeLabel="Katman 3 · Teknik Log ZIP’i Gerekir"
        title="Sürüş Hafızası"
        description="Rosso, araç içi Bluetooth/CarPlay seanslarını inceleyerek direksiyon başındaki en uzun yoldaşlarını ve sürüş karakterini ortaya çıkarır."
        ctaText="ZIP Yükle"
        href="/data"
      >
        <div
          className={styles.carBentoCard}
          style={{ opacity: 0.45, pointerEvents: 'none' }}
          aria-hidden
        >
          <div className={styles.carBentoHeader}>
            <h3 className={styles.carBentoTitle}>Sürüş Hafızası</h3>
            <span className={styles.carBentoStat}>42.8 saat / 86 seans</span>
          </div>
          <div className={styles.carBentoTracks}>
            <div className={styles.carBentoTrackItem}>
              <div className={styles.carBentoTrackInfo}>
                <span className={styles.carBentoTrackTitle}>Nightcall</span>
                <span className={styles.carBentoTrackArtist}>Kavinsky</span>
              </div>
              <span className={styles.carBentoTrackPlays}>34 çalma</span>
            </div>
          </div>
        </div>
      </LockedPreview>
    )
  }

  const carSessions = await getCarSessionsSummary(userId)
  if (!carSessions) return null

  const nf = new Intl.NumberFormat('en-US')

  return (
    <div className={styles.carBentoCard}>
      <div className={styles.carBentoHeader}>
        <h3 className={styles.carBentoTitle}>Sürüş Hafızası</h3>
        <span className={styles.carBentoStat}>
          {nf.format(carSessions.hours)} saat / {carSessions.sessions} seans
        </span>
      </div>
      <div className={styles.carBentoTracks}>
        {carSessions.topTracks.length > 0 ? (
          carSessions.topTracks.map((t, idx) => (
            <div key={idx} className={styles.carBentoTrackItem}>
              <div className={styles.carBentoTrackInfo}>
                <span className={styles.carBentoTrackTitle}>{t.title}</span>
                <span className={styles.carBentoTrackArtist}>{t.artist}</span>
              </div>
              <span className={styles.carBentoTrackPlays}>{t.plays} çalma</span>
            </div>
          ))
        ) : (
          <div className={styles.carBentoEmpty}>Kayıtlı şarkı bulunamadı</div>
        )}
      </div>
    </div>
  )
}
