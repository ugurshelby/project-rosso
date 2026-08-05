import type { ReactNode } from 'react'
import '@/styles/marketing-surfaces.css'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { AUTH_PREVIEW_COVERS } from '@/lib/marketing/auth-preview'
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
    <div className={`${styles.wrapper} marketing-theme`}>
      <MarketingAtmosphere />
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

          {/* FAZ C (2026-07-25, bug raporu): sol panelde statik dev yazı yalnızdı
              → markanın müzikal karakterini hissettiren dekoratif mini recap kartı
              (albüm kolajı + hafif nabız animasyonu). Salt sunum, aria-hidden. */}
          <div className={styles.leftPanelPreview} aria-hidden>
            <div className={styles.previewCollage}>
              {AUTH_PREVIEW_COVERS.map((src) => (
                <span key={src} className={styles.previewTile}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" decoding="async" loading="lazy" draggable={false} />
                </span>
              ))}
            </div>
            <div className={styles.previewMeta}>
              <span className={styles.previewEyebrow}>Mayıs 2026</span>
              <span className={styles.previewTitle}>Uykusuz Indie Ayı</span>
              <span className={styles.previewStat}>2.340 dakika · 39 saat</span>
            </div>
          </div>
        </div>
        <div className={styles.leftPanelFooter}>
          <span className={styles.leftPanelFooterLine} aria-hidden />
          <span>{footer}</span>
        </div>
      </div>

      {/* FAZ 5 — mobil/tablet: sol hikâye bandı (lg altı form-only idi). */}
      <div className={styles.mobileStory} aria-hidden>
        <span className={styles.mobileStoryEyebrow}>{eyebrow}</span>
        <div className={styles.mobileStoryCollage}>
          {AUTH_PREVIEW_COVERS.map((src) => (
            <span key={src} className={styles.mobileStoryTile}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" decoding="async" loading="lazy" draggable={false} />
            </span>
          ))}
        </div>
        <p className={styles.mobileStoryFeature}>{feature}</p>
      </div>

      {/* Sağ panel — form */}
      <div className={styles.rightPanel}>{children}</div>
    </div>
  )
}
