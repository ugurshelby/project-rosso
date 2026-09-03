import Link from 'next/link'
import type { Phase } from '@/lib/phase/read'
import styles from './phase-locked.module.css'

/**
 * P0.3 — Kilitli sayfa ekranı.
 *
 * Kilitli rotaya doğrudan URL ile gelinirse boş/bozuk ekran DEĞİL, ne yapması
 * gerektiğini söyleyen bir durum gösterilir (plan §P0.3, "boş kart yasak").
 */

interface PhaseLockedProps {
  title: string
  /** Bu sayfanın açılması için gereken faz (2/3/4). */
  requiredPhase: Phase
  /** Kullanıcının bulunduğu faz — mesajı ona göre seçeriz. */
  currentPhase: Phase
  /** Faz 4'e bir dosya kaldıysa mesaj değişir. */
  partialPhase4?: boolean
}

function describe(required: Phase, partial: boolean): { text: string; cta: string; href: string } {
  if (required <= 2) {
    return {
      text: 'This section opens when you connect Spotify.',
      cta: 'Connect Spotify',
      href: '/settings',
    }
  }
  if (required === 3) {
    return {
      text:
        'This section opens after your listening history is processed. You can upload the Streaming History file you downloaded from Spotify.',
      cta: 'Upload my file',
      href: '/data',
    }
  }
  return {
    text: partial
      ? 'Almost there — this section also needs your second file. It opens when both have been processed.'
      : 'This section opens when both the “Account Data” and “Technical Log” files have been processed.',
    cta: 'Upload my files',
    href: '/data',
  }
}

export function PhaseLocked({
  title,
  requiredPhase,
  currentPhase,
  partialPhase4 = false,
}: PhaseLockedProps) {
  const { text, cta, href } = describe(requiredPhase, partialPhase4)

  return (
    <section className={styles.wrap} aria-labelledby="phase-locked-title">
      <p className={styles.eyebrow}>Not open yet</p>
      <h1 id="phase-locked-title" className={styles.title}>
        {title}
      </h1>
      <p className={styles.text}>{text}</p>

      <div className={styles.actions}>
        <Link href={href} className={styles.cta}>
          {cta}
        </Link>
        <Link href="/dashboard" className={styles.secondary}>
          Back to home
        </Link>
      </div>

      <p className={styles.meta}>
        You’re on stage {currentPhase} · this section opens at stage {requiredPhase}
      </p>
    </section>
  )
}
