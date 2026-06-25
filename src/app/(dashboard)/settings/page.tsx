import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { DeleteAccount } from '@/components/settings/delete-account'
import { PalettePicker } from '@/components/settings/palette-picker'
import { AvatarUpload } from '@/components/settings/avatar-upload'
import { PrivacyToggles } from '@/components/settings/privacy-toggles'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import styles from './settings.module.css'

export default async function SettingsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'U'

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined) ??
    null

  const prefsResp = await supabase
    .from('user_preferences')
    .select('include_incognito, collaborative_sync')
    .eq('user_id', user.id)
    .single()

  const preferences = prefsResp.data ?? {
    include_incognito: false,
    collaborative_sync: false,
  }

  return (
    <>
      <PageHeader title="Ayarlar" subtitle="Hesap tercihleri" />

      <div className={styles.bentoGrid}>

        {/* ── Görünüm / Palet — büyük kart (col-span 2) ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardWide}>
          <p className={styles.bentoEyebrow}>Görünüm</p>
          <h2 className={styles.bentoTitle}>Renk Paleti</h2>
          <p className={styles.bentoDesc}>
            Seçim kaydedilir ve her oturumda korunur.
          </p>
          <div className={styles.bentoContent}>
            <PalettePicker />
          </div>
        </div>

        {/* ── Hesap — sağ kart ── */}
        <div className={styles.bentoCard}>
          <p className={styles.bentoEyebrow}>Hesap</p>
          <h2 className={styles.bentoTitle}>Profil</h2>

          <div className={styles.accountContent}>
            <AvatarUpload currentUrl={avatarUrl} displayName={displayName} />
            <div className={styles.accountDivider} />
            <p className={styles.accountEmail}>{user.email}</p>
            <div className={styles.accountDivider} />
            <DeleteAccount />
          </div>
        </div>

        {/* ── Gizlilik ── */}
        <div className={styles.bentoCard}>
          <p className={styles.bentoEyebrow}>Gizlilik</p>
          <h2 className={styles.bentoTitle}>Tercihler</h2>
          <div className={styles.bentoContent}>
            <PrivacyToggles
              includeIncognito={preferences.include_incognito}
              collaborativeSync={preferences.collaborative_sync}
            />
          </div>
        </div>

        {/* ── Otomasyonlar → link kart ── */}
        <Link href="/settings/automations" className={styles.bentoCardLink}>
          <p className={styles.bentoEyebrow}>Otomasyon</p>
          <h2 className={styles.bentoTitle}>Otomasyonlar →</h2>
          <p className={styles.bentoDesc}>
            Aylık Top 50 listesi ve senkronizasyon kuralları
          </p>
          <div className={styles.bentoArrow} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Link>

        {/* ── Veri & Bağlantılar → link kart ── */}
        <Link href="/data" className={styles.bentoCardLink}>
          <p className={styles.bentoEyebrow}>Veri</p>
          <h2 className={styles.bentoTitle}>Veri & Bağlantılar →</h2>
          <p className={styles.bentoDesc}>
            Platform bağlantıları ve Spotify export
          </p>
          <div className={styles.bentoArrow} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Link>

      </div>
    </>
  )
}
