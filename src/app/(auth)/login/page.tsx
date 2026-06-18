import { Suspense } from 'react'
import type { Metadata } from 'next'
import { LoginForm } from './login-form'
import styles from '../auth.module.css'

export const metadata: Metadata = {
  title: 'Giriş yap — Rosso',
}

export default function LoginPage() {
  return (
    <div className={styles.wrapper}>
      {/* Sol panel — negatif alan (lg+) */}
      <div className={styles.leftPanel}>
        <div className={styles.leftPanelBadge}>
          <div className={styles.leftPanelIcon}>
            <span className={styles.leftPanelDot} aria-hidden />
          </div>
          <span className={styles.leftPanelEyebrow}>Vault Access Module</span>
          <h2 className={styles.leftPanelTitle}>
            Müzik<br />Arşivine<br />Giriş
          </h2>
          <div className={styles.leftPanelRule} role="presentation" aria-hidden />
          <ul className={styles.leftPanelFeatures} aria-label="Rosso özellikleri">
            <li className={styles.leftPanelFeatureItem}>Üç platform arası taşıma</li>
            <li className={styles.leftPanelFeatureItem}>Dinleme istatistikleri</li>
            <li className={styles.leftPanelFeatureItem}>Aylık otomatik playlist</li>
          </ul>
        </div>
        <div className={styles.leftPanelFooter}>
          <span className={styles.leftPanelFooterLine} aria-hidden />
          <span>Bağlantı Güvenli</span>
        </div>
      </div>

      {/* Sağ panel — form */}
      <div className={styles.rightPanel}>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  )
}
