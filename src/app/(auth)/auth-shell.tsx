import type { ReactNode } from 'react'
import styles from './auth.module.css'

/**
 * KATMAN 2 (2026-07-24): Auth split-screen kabuğu.
 *
 * ÖNCEDEN: login/register split-screen (wrapper+leftPanel+rightPanel) kullanıyordu
 * ama forgot-password/update-password yalnız formu döndürüyordu → "şifremi unuttum"
 * ekranında SOL PANEL KAYBOLUYORDU (bug raporu Katman 2). Artık 4 akış da bu ortak
 * kabuğu kullanır → iki-sütun layout tutarlı. Sol panel metni sayfaya göre değişir.
 */
interface AuthShellProps {
  eyebrow: string
  /** Sol panel ghost başlığı — satır sonları için ReactNode (br dahil). */
  title: ReactNode
  feature: string
  footer?: string
  children: ReactNode
}

export function AuthShell({ eyebrow, title, feature, footer = 'Bağlantı Güvenli', children }: AuthShellProps) {
  return (
    <div className={styles.wrapper}>
      {/* Sol panel — negatif alan (lg+) */}
      <div className={styles.leftPanel}>
        <div className={styles.leftPanelBadge}>
          <div className={styles.leftPanelIcon}>
            <span className={styles.leftPanelDot} aria-hidden />
          </div>
          <span className={styles.leftPanelEyebrow}>{eyebrow}</span>
          <h2 className={styles.leftPanelTitle}>{title}</h2>
          <div className={styles.leftPanelRule} role="presentation" aria-hidden />
          <ul className={styles.leftPanelFeatures} aria-label="Rosso özellikleri">
            <li className={styles.leftPanelFeatureItem}>{feature}</li>
          </ul>
        </div>
        <div className={styles.leftPanelFooter}>
          <span className={styles.leftPanelFooterLine} aria-hidden />
          <span>{footer}</span>
        </div>
      </div>

      {/* Sağ panel — form */}
      <div className={styles.rightPanel}>{children}</div>
    </div>
  )
}
