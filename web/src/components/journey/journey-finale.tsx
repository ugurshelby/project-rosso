'use client'

import Link from 'next/link'
import { useT } from '@/lib/i18n/provider'
import styles from './journey-finale.module.css'

interface JourneyFinaleProps {
  startYear?: number
  endYear?: number
  onRestart: () => void
}

/**
 * Journey kapanış sahnesi — "Yolculuk devam ediyor".
 *
 * Yıl aralığı (iki farklı yıl varsa), iki satırlık sabit kapanış ve iki eylem:
 * başa dön, arşive git. Metin sözlükten gelir; kişiye özel üretilmiş metin yok.
 */
export function JourneyFinale({ startYear, endYear, onRestart }: JourneyFinaleProps) {
  const { t } = useT()

  return (
    <section className={styles.finale} aria-label={t('journey.finale.ariaLabel')}>
      <div className={styles.horizon} aria-hidden />
      <div className={styles.body} data-j-reveal>
        <span className={styles.eyebrow}>{t('journey.finale.eyebrow')}</span>
        {startYear && endYear && startYear !== endYear ? (
          <span className={styles.span} aria-label={t('journey.finale.spanAriaLabel', { from: startYear, to: endYear })}>
            {startYear} <span aria-hidden>—</span> {endYear}
          </span>
        ) : null}

        <p className={styles.fallbackLine}>
          {t('journey.finale.fallbackLine1')}
          <br />
          {t('journey.finale.fallbackLine2')}
        </p>

        <div className={styles.actions}>
          <button type="button" className={styles.restart} onClick={onRestart} aria-label={t('journey.finale.restartAriaLabel')}>
            <span aria-hidden>↑</span>
            <span>{t('journey.finale.restartLabel')}</span>
          </button>
          <Link href="/recap" className={styles.cta}>
            {t('journey.finale.backToArchive')}
          </Link>
        </div>
      </div>
    </section>
  )
}
