import type { ReactNode } from 'react'
import '@/styles/marketing-surfaces.css'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { AUTH_PREVIEW_COVERS } from '@/lib/marketing/auth-preview'
import styles from './auth.module.css'

const BENTO_ART_CLASS = [
  styles.bentoArt0,
  styles.bentoArt1,
  styles.bentoArt2,
  styles.bentoArt3,
] as const

/**
 * KATMAN 2 (2026-07-24): Auth split-screen kabuğu.
 */
interface AuthShellProps {
  eyebrow: string
  title: ReactNode
  feature: string
  footer?: string
  children: ReactNode
}

export function AuthShell({ eyebrow, title, feature, footer = 'Connection secure', children }: AuthShellProps) {
  return (
    <div className={`${styles.wrapper} marketing-theme`}>
      <MarketingAtmosphere />
      <div className={styles.leftPanel}>
        <div className={styles.leftPanelStage}>
          <div className={styles.leftPanelAtmosphere} aria-hidden />
          <div className={styles.leftPanelSpot} aria-hidden />

          <div className={styles.leftPanelBento}>
            <header className={`${styles.bentoCell} ${styles.bentoIntro}`}>
              <span className={styles.leftPanelEyebrow}>{eyebrow}</span>
              <h2 className={styles.leftPanelTitle}>{title}</h2>
              <p className={styles.leftPanelLead}>{feature}</p>
            </header>

            {AUTH_PREVIEW_COVERS.map((src, index) => (
              <div
                key={src}
                className={`${styles.bentoCell} ${styles.bentoArt} ${BENTO_ART_CLASS[index]}`}
                aria-hidden
              >
                <div className={styles.bentoArtFrame}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" decoding="async" loading="lazy" draggable={false} />
                </div>
              </div>
            ))}

            <div className={`${styles.bentoCell} ${styles.bentoRecap}`} aria-hidden>
              <span className={styles.previewEyebrow}>May 2026</span>
              <span className={styles.previewTitle}>Sleepless indie month</span>
            </div>

            <div className={`${styles.bentoCell} ${styles.bentoStats}`} aria-hidden>
              <span className={styles.previewStat}>2,340 minutes</span>
              <span className={styles.previewStatSep} aria-hidden>·</span>
              <span className={styles.previewStat}>39 hours</span>
            </div>

            <footer className={`${styles.bentoCell} ${styles.bentoTrust}`}>
              <span className={styles.leftPanelFooterLine} aria-hidden />
              <span>{footer}</span>
            </footer>
          </div>
        </div>
      </div>

      <div className={styles.mobileStory} aria-hidden>
        <div className={styles.mobileBento}>
          <span className={styles.mobileStoryEyebrow}>{eyebrow}</span>
          <div className={styles.mobileBentoGrid}>
            {AUTH_PREVIEW_COVERS.map((src) => (
              <div key={src} className={`${styles.bentoCell} ${styles.bentoArt} ${styles.mobileBentoArt}`}>
                <div className={styles.bentoArtFrame}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" decoding="async" loading="lazy" draggable={false} />
                </div>
              </div>
            ))}
            <div className={`${styles.bentoCell} ${styles.bentoRecap} ${styles.mobileBentoRecap}`}>
              <span className={styles.previewEyebrow}>May 2026</span>
              <span className={styles.previewTitle}>Sleepless indie month</span>
            </div>
          </div>
          <p className={styles.mobileStoryFeature}>{feature}</p>
        </div>
      </div>

      {/* 🔴 `<main>` — `<div>` DEĞİL (ölçüldü 2026-08-08).
          Lighthouse `landmark-one-main` üç auth rotasında da başarısızdı:
          kabuk baştan sona `<div>`di. Kodda `<main>` 10 yerde vardı
          (dashboard kabuğu, recap, social, 6 marketing sayfası) — yalnız
          burası atlanmış.

          Etki: ekran okuyucu kullanıcısı "ana içeriğe atla" yapamıyor,
          giriş formuna ulaşmak için soldaki dekoratif bento panelini
          baştan sona geçmek zorunda kalıyordu. */}
      <main className={styles.rightPanel}>{children}</main>
    </div>
  )
}
