import styles from '@/app/(dashboard)/dashboard/dashboard.module.css'

/**
 * KATMAN 3 (2026-07-25): Platform Dağılımı kartı %100 tek platformda (ör. sadece
 * Spotify) "ölü alan"dı — donut tek dilim gösteriyordu. Tek platform durumunda
 * onun yerine kronotip persona kartı: 24 saatlik dinleme ritmi (mini bar şeridi)
 * + zirve saat + persona etiketi. VERİ ZATEN VAR (hourlyPattern InsightsRow'da
 * HourlyBarChart için çekiliyor) → ekstra API maliyeti yok.
 */

interface HourEntry {
  hour: number
  play_count: number
}

function personaLabel(peakHour: number): string {
  if (peakHour >= 22 || peakHour <= 5) return 'Gece Dinleyicisi'
  if (peakHour >= 6 && peakHour <= 11) return 'Sabah Dinleyicisi'
  if (peakHour >= 12 && peakHour <= 16) return 'Öğle Dinleyicisi'
  return 'Akşam Dinleyicisi'
}

function personaDesc(peakHour: number): string {
  if (peakHour >= 22 || peakHour <= 5) return 'Gecenin sessizliğinde ritim buluyorsun.'
  if (peakHour >= 6 && peakHour <= 11) return 'Güne müzikle başlıyorsun.'
  if (peakHour >= 12 && peakHour <= 16) return 'Günün ortasında müzik sana eşlik ediyor.'
  return 'Günü müzikle kapatıyorsun.'
}

export function ChronotypeCard({ hourlyPattern }: { hourlyPattern: HourEntry[] }) {
  // 24 saatlik dolu diziyi kur (eksik saatler 0).
  const byHour = new Map(hourlyPattern.map((h) => [h.hour, h.play_count]))
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: byHour.get(h) ?? 0 }))
  const max = Math.max(...hours.map((h) => h.count), 1)

  const peak = hours.reduce((best, h) => (h.count > best.count ? h : best), hours[0]!)
  const peakLabel = `${String(peak.hour).padStart(2, '0')}:00 – ${String((peak.hour + 1) % 24).padStart(2, '0')}:00`

  return (
    <div className={styles.chronoWrap}>
      <div className={styles.chronoPersona}>
        <span className={styles.chronoPersonaName}>{personaLabel(peak.hour)}</span>
        <span className={styles.chronoPersonaDesc}>{personaDesc(peak.hour)}</span>
      </div>

      {/* 24 saatlik mini ritim şeridi — her saat bir çubuk, zirve accent. */}
      <div className={styles.chronoStrip} aria-hidden>
        {hours.map((h) => (
          <span
            key={h.hour}
            className={`${styles.chronoBar} ${h.hour === peak.hour ? styles.chronoBarPeak : ''}`}
            style={{ height: `${Math.max(8, (h.count / max) * 100)}%` }}
          />
        ))}
      </div>

      <div className={styles.chronoPeakRow}>
        <span className={styles.chronoPeakLabel}>Zirve Saat</span>
        <span className={styles.chronoPeakValue}>{peakLabel}</span>
      </div>
    </div>
  )
}
