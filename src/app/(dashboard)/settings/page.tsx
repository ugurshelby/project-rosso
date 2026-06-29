import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { DeleteAccount } from '@/components/settings/delete-account'
import { PalettePicker } from '@/components/settings/palette-picker'
import { AvatarUpload } from '@/components/settings/avatar-upload'
import { PrivacyToggles } from '@/components/settings/privacy-toggles'
import { SignOutButton } from '@/components/settings/sign-out-button'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { HelpCircle, Download, ExternalLink } from 'lucide-react'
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

        {/* ── Profil — sağ kart (fotoğraf + kullanıcı adı) ── */}
        <div className={styles.bentoCard}>
          <p className={styles.bentoEyebrow}>Hesap</p>
          <h2 className={styles.bentoTitle}>Profil</h2>
          <div className={styles.accountContent}>
            <AvatarUpload currentUrl={avatarUrl} displayName={displayName} />
            <div className={styles.accountDivider} />
            <p className={styles.accountEmail}>{user.email}</p>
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

      {/* ── Aksiyonlar bölümü ── */}
      <div className={styles.actionsSection}>
        <p className={styles.actionsSectionLabel}>Hesap</p>
        <div className={styles.actionsList}>

          <a href="mailto:destek@rosso.app" className={styles.actionItem}>
            <HelpCircle size={16} className={styles.actionIcon} aria-hidden />
            <span className={styles.actionLabel}>Yardım</span>
            <ExternalLink size={13} className={styles.actionExternal} aria-hidden />
          </a>

          <button type="button" className={styles.actionItem} onClick={() => {
            // Veri talep e-postası
            window.location.href = 'mailto:destek@rosso.app?subject=Verilerimi%20talep%20ediyorum&body=Hesab%C4%B1m%20ile%20ilgili%20t%C3%BCm%20verilerimin%20bir%20kopyas%C4%B1n%C4%B1%20talep%20ediyorum.'
          }}>
            <Download size={16} className={styles.actionIcon} aria-hidden />
            <span className={styles.actionLabel}>Verilerimi talep et</span>
          </button>

          <SignOutButton />

        </div>
      </div>

      {/* ── Tehlike bölgesi — en alt ── */}
      <div className={styles.dangerSection}>
        <p className={styles.dangerSectionLabel}>Tehlike Bölgesi</p>
        <div className={styles.dangerCard}>
          <div className={styles.dangerCardHeader}>
            <p className={styles.dangerCardTitle}>Hesabı sil</p>
            <p className={styles.dangerCardDesc}>
              Hesabın ve tüm verin kalıcı olarak silinir. Bu işlem geri alınamaz.
            </p>
          </div>
          <DeleteAccount />
        </div>
      </div>
    </>
  )
}
