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
      text: 'Bu bölüm Spotify hesabını bağlayınca açılır.',
      cta: 'Spotify’ı bağla',
      href: '/settings',
    }
  }
  if (required === 3) {
    return {
      text:
        'Bu bölüm dinleme geçmişin işlendikten sonra açılır. Spotify’dan indirdiğin ' +
        '“Streaming History” dosyasını yükleyebilirsin.',
      cta: 'Dosyamı yükle',
      href: '/data',
    }
  }
  return {
    text: partial
      ? 'Neredeyse tamam — bu bölüm için ikinci dosyan da gerekiyor. İki dosya da işlendiğinde açılacak.'
      : 'Bu bölüm “Account Data” ve “Technical Log” dosyalarının ikisi birden işlendiğinde açılır.',
    cta: 'Dosyalarımı yükle',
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
      <p className={styles.eyebrow}>Henüz açılmadı</p>
      <h1 id="phase-locked-title" className={styles.title}>
        {title}
      </h1>
      <p className={styles.text}>{text}</p>

      <div className={styles.actions}>
        <Link href={href} className={styles.cta}>
          {cta}
        </Link>
        <Link href="/dashboard" className={styles.secondary}>
          Ana sayfaya dön
        </Link>
      </div>

      <p className={styles.meta}>
        Şu an {currentPhase}. aşamadasın · bu bölüm {requiredPhase}. aşamada açılıyor
      </p>
    </section>
  )
}
