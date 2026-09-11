import React from 'react'
import { Calendar, Disc, Sparkles } from 'lucide-react'
import styles from './archive-preview-backdrop.module.css'

const MOCK_YEARS = [
  {
    year: '2025',
    tag: 'Yılın Şarkısı · Starboy',
    stats: '24,120 dk · 842 şarkı',
    months: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
    coverGradient: 'linear-gradient(135deg, #7c3aed, #1e1b4b)',
  },
  {
    year: '2024',
    tag: 'Yılın Türü · Synthwave',
    stats: '31,450 dk · 1,120 şarkı',
    months: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
    coverGradient: 'linear-gradient(135deg, #db2777, #4c0519)',
  },
  {
    year: '2023',
    tag: 'Yılın Şampiyonu · Daft Punk',
    stats: '19,800 dk · 710 şarkı',
    months: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
    coverGradient: 'linear-gradient(135deg, #ea580c, #451a03)',
  },
]

export function ArchivePreviewBackdrop() {
  return (
    <div className={styles.archiveStage}>
      <div className={styles.stageHeader}>
        <div className={styles.badge}>
          <Calendar size={13} aria-hidden="true" />
          <span>Yıllık & Aylık Arşiv Koleksiyonu</span>
        </div>
        <p className={styles.subtitle}>Tüm geçmiş dinleme dönemlerin, hikaye kartların ve kapakların.</p>
      </div>

      <div className={styles.yearList}>
        {MOCK_YEARS.map((y) => (
          <div key={y.year} className={styles.yearSection}>
            <div className={styles.yearHeader}>
              <div className={styles.yearTitleGroup}>
                <span className={styles.yearNumber}>{y.year}</span>
                <span className={styles.yearTag}>{y.tag}</span>
              </div>
              <span className={styles.yearStats}>{y.stats}</span>
            </div>

            {/* Yıllık Bento Vitrini */}
            <div className={styles.yearBento}>
              <div className={styles.yearlyHeroCard} style={{ background: y.coverGradient }}>
                <Disc size={24} className={styles.discIcon} />
                <div className={styles.heroCardContent}>
                  <span className={styles.heroCardEyebrow}>Yıllık Özet</span>
                  <span className={styles.heroCardTitle}>{y.year} Rosso Story</span>
                </div>
              </div>

              <div className={styles.monthsGrid}>
                {y.months.map((m, idx) => (
                  <div key={idx} className={styles.monthChip}>
                    <span className={styles.monthName}>{m}</span>
                    <Sparkles size={10} className={styles.monthIcon} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
