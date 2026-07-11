import type { CSSProperties } from 'react'
import type { JourneyArc } from '@/lib/journey/read'
import { GenreGeometryField } from '@/components/story-deck/genre-geometry-field'
import { getGenreGeometry } from '@/lib/story-deck/genre-geometry'
import styles from './journey-view.module.css'

function formatPlayedAt(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('tr-TR', {
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function formatEraYears(start: number, end: number): string {
  if (start === end) return String(start)
  return `${start}–${end}`
}

interface JourneyViewProps {
  arc: JourneyArc
  narrative: string | null
}

export function JourneyView({ arc, narrative }: JourneyViewProps) {
  const dominantGenre = arc.eras[arc.eras.length - 1]?.label ?? arc.eras[0]?.label ?? null
  const geo = getGenreGeometry(dominantGenre)

  return (
    <div
      className={styles.page}
      style={
        {
          '--journey-grad-from': geo.gradientFrom,
          '--journey-grad-to': geo.gradientTo,
        } as CSSProperties
      }
    >
      <div className={styles.mobileShell}>
        <div className={styles.geoWrap} aria-hidden>
          <GenreGeometryField genre={dominantGenre} />
        </div>

        <div className={styles.grid}>
          <header className={styles.header}>
            <span className={styles.eyebrow}>Müzikal Yolculuk</span>
            <h1 className={styles.title}>Senin hikâyen</h1>
          </header>

          <section className={`${styles.trackBlock} ${styles.trackStart}`} aria-label="İlk şarkı">
            <span className={styles.trackLabel}>Başlangıç</span>
            <p className={styles.trackTitle}>{arc.firstTrack.title}</p>
            <p className={styles.trackMeta}>
              {arc.firstTrack.artist}
              {arc.firstTrack.playedAt ? ` · ${formatPlayedAt(arc.firstTrack.playedAt)}` : ''}
            </p>
          </section>

          <section className={styles.timeline} aria-label="Dönemler">
            <ol className={styles.eraList}>
              {arc.eras.map((era) => (
                <li key={`${era.startYear}-${era.label}`} className={styles.eraItem}>
                  <span className={styles.eraYear}>{formatEraYears(era.startYear, era.endYear)}</span>
                  <div className={styles.eraBody}>
                    <span className={styles.eraTitle}>{era.title}</span>
                    {era.obsession && (
                      <span className={styles.eraObsession}>
                        {era.obsession.artist} — {era.obsession.title} ×{era.obsession.plays.toLocaleString('tr-TR')}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {arc.biggestShift && (
            <section className={styles.shiftBlock} aria-label="En büyük kayma">
              <span className={styles.shiftLabel}>En büyük kayma</span>
              <p className={styles.shiftText}>
                {arc.biggestShift.from} → {arc.biggestShift.to}
                {arc.biggestShift.year ? ` (${arc.biggestShift.year})` : ''}
              </p>
            </section>
          )}

          <section className={`${styles.trackBlock} ${styles.trackEnd}`} aria-label="Son şarkı">
            <span className={styles.trackLabel}>Bugün</span>
            <p className={styles.trackTitle}>{arc.lastTrack.title}</p>
            <p className={styles.trackMeta}>
              {arc.lastTrack.artist}
              {arc.lastTrack.playedAt ? ` · ${formatPlayedAt(arc.lastTrack.playedAt)}` : ''}
            </p>
          </section>

          {narrative && (
            <section className={styles.narrativeBlock} aria-label="Anlatı">
              <p className={styles.narrative}>{narrative}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
