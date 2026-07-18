import Link from 'next/link'
import { Users } from 'lucide-react'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface YearlyClosingCardProps {
  periodLabel: string
  totalMinutes: number
  trackCount: number
  artistCount: number
  genreCount: number
  index: number
  total: number
}

const nf = new Intl.NumberFormat('tr-TR')

/**
 * Yıllık Recap Kart 14 — Closing (spec §B.14, Efendim kararı: "istatistik
 * gösterebilir ama YENİ analiz olamaz" — yalnız başka kartlarda zaten
 * gösterilmiş sayıların özeti). Görsel: cloud-spiral-staircase — spiral
 * merdiven "bu yıl bitti, bir sonrakine çıkıyorsun" hissi (Efendim gerekçesi).
 */
export function YearlyClosingCard({
  periodLabel,
  totalMinutes,
  trackCount,
  artistCount,
  genreCount,
  index,
  total,
}: YearlyClosingCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="cloud-spiral-staircase" alt="Closing" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.closingGrid}>
          <span className={styles.tag} style={{ alignSelf: 'center' }}>
            {periodLabel.toUpperCase()} TAMAMLANDI
          </span>

          <p className={yearlyStyles.closingLedeIntro}>{periodLabel} boyunca senin hikâyene eşlik etti:</p>

          {/* 2026-07-18 (Efendim: "bilgi grupları birbirinden görsel olarak
              ayrıştırılmalı, tek satır metin göstermek değil, yılın özetini
              güçlü ve akılda kalıcı biçimde sunmak") — istatistik şeridi. */}
          <dl className={yearlyStyles.closingStatChips}>
            <div className={yearlyStyles.closingStatChip}>
              <dd>{nf.format(totalMinutes)}</dd>
              <dt>dakika</dt>
            </div>
            <div className={yearlyStyles.closingStatChip}>
              <dd>{nf.format(artistCount)}</dd>
              <dt>sanatçı</dt>
            </div>
            <div className={yearlyStyles.closingStatChip}>
              <dd>{nf.format(trackCount)}</dd>
              <dt>şarkı</dt>
            </div>
            <div className={yearlyStyles.closingStatChip}>
              <dd>{nf.format(genreCount)}</dd>
              <dt>tür</dt>
            </div>
          </dl>

          <div className={yearlyStyles.closingCtas}>
            <Link href="/discover" className={styles.closingDiscoverCta}>
              <Users size={14} strokeWidth={1.75} aria-hidden />
              Arkadaşlarını keşfet
            </Link>
            <Link href="/journey" className={yearlyStyles.closingSecondaryCta}>
              Yolculuğunu gör →
            </Link>
          </div>

          <div className={styles.cardFooter} style={{ width: '100%' }}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={`${styles.srcBadge} ${styles.srcBadgeLight}`}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
