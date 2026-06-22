import type { Metadata } from 'next'
import { RegisterForm } from './register-form'
import styles from '../auth.module.css'

export const metadata: Metadata = {
  title: 'Hesap oluştur — Rosso',
}

export default function RegisterPage() {
  return (
    <div className={styles.wrapper}>
      <div className={styles.leftPanel}>
        <div className={styles.leftPanelBadge}>
          <div className={styles.leftPanelIcon}>
            <span className={styles.leftPanelDot} aria-hidden />
          </div>
          <span className={styles.leftPanelEyebrow}>Initiation Protocol</span>
          <h2 className={styles.leftPanelTitle}>
            Arşivini<br />Kur,<br />Başla
          </h2>
        </div>
        <div className={styles.leftPanelFooter}>
          <span className={styles.leftPanelFooterLine} aria-hidden />
          <span>Ücretsiz &middot; Her zaman</span>
        </div>
      </div>

      <div className={styles.rightPanel}>
        <RegisterForm />
      </div>
    </div>
  )
}
