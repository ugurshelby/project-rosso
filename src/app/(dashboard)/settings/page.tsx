import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { DeleteAccount } from '@/components/settings/delete-account'
import { PalettePicker } from '@/components/settings/palette-picker'
import { AccountSummary } from '@/components/settings/account-summary'
import { resolveAvatarUrl } from '@/components/user-avatar'
import { getMyMainPhotoUrl } from '@/lib/social/my-avatar'
import { PrivacyToggles } from '@/components/settings/privacy-toggles'
import {
  SettingsPlatformConnections,
  type SettingsPlatformStatus,
} from '@/components/settings/settings-platform-connections'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { HelpCircle, Download, ChevronRight } from 'lucide-react'
import styles from './settings.module.css'

/**
 * Platform durumları — aktif bağlantılar + bozuk Apple (is_active=false,
 * apple_reauth_required=true). Bozuk tanımı şimdilik yalnızca Apple reAuth.
 */
async function getSettingsPlatformStatuses(
  userId: string,
): Promise<SettingsPlatformStatus[]> {
  const supabase = await createClient()
  const { data: connections } = await supabase
    .from('platform_connections')
    .select('platform, is_active, last_synced_at, apple_reauth_required, subscription_active')
    .eq('user_id', userId)

  const byPlatform = Object.fromEntries(
    (connections ?? []).map((c) => [c.platform, c]),
  )

  const spotify = byPlatform['spotify']
  const apple = byPlatform['apple_music']
  const yt = byPlatform['yt_music']

  return [
    {
      platform: 'spotify',
      displayName: 'Spotify',
      connected: Boolean(spotify?.is_active),
      lastSyncedAt: spotify?.last_synced_at ?? null,
    },
    {
      platform: 'apple_music',
      displayName: 'Apple Music',
      connected: Boolean(apple?.is_active),
      subscriptionActive: apple?.subscription_active ?? undefined,
      reAuthRequired: apple?.apple_reauth_required ?? false,
      lastSyncedAt: apple?.last_synced_at ?? null,
    },
    {
      platform: 'yt_music',
      displayName: 'YouTube Music',
      connected: Boolean(yt?.is_active),
      lastSyncedAt: yt?.last_synced_at ?? null,
    },
  ]
}

export default async function SettingsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  // KATMAN 6: hesap özeti placeholder gösteriyordu — yalnız OAuth metadata avatar'ı
  // (resolveAvatarUrl), yüklenen gerçek fotoğrafı DEĞİL. Ayrıca username/bio bağlı
  // değildi. Artık gerçek fotoğraf (getMyMainPhotoUrl) + social profil çekilir.
  const [prefsResp, platforms, mainPhotoUrl, socialResp] = await Promise.all([
    supabase
      .from('user_preferences')
      .select('include_incognito, collaborative_sync')
      .eq('user_id', user.id)
      .single(),
    getSettingsPlatformStatuses(user.id),
    getMyMainPhotoUrl(user.id),
    supabase
      .from('social_profiles')
      .select('username, display_name, bio')
      .eq('user_id', user.id)
      .maybeSingle(),
  ])

  const social = socialResp.data
  const displayName =
    social?.display_name ??
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'U'

  const avatarUrl = mainPhotoUrl ?? resolveAvatarUrl(user.user_metadata)

  const preferences = prefsResp.data ?? {
    include_incognito: false,
    collaborative_sync: false,
  }

  return (
    <>
      <PageHeader title="Ayarlar" subtitle="Hesap tercihleri" />

      <div className={styles.bentoGrid}>

        {/* ── Hesap özeti — sol, salt-okunur (fotoğraf/isim düzenleme profilde) ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardHalf}>
          <p className={styles.bentoEyebrow}>Hesap</p>
          <h2 className={styles.bentoTitle}>Profil</h2>
          <div className={styles.bentoContent}>
            <AccountSummary
              avatarUrl={avatarUrl}
              displayName={displayName}
              email={user.email}
              username={social?.username ?? null}
              bio={social?.bio ?? null}
            />
          </div>
        </div>

        {/* ── Gizlilik — sağ ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardHalf}>
          <p className={styles.bentoEyebrow}>Gizlilik</p>
          <h2 className={styles.bentoTitle}>Tercihler</h2>
          <div className={styles.bentoContent}>
            <PrivacyToggles
              includeIncognito={preferences.include_incognito}
              collaborativeSync={preferences.collaborative_sync}
            />
          </div>
        </div>

        {/* ── Görünüm / Palet — tam genişlik (4 palet kartının rahat oturması için) ── */}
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

        {/* ── Kişisel Bilgiler → link kart (geniş) ── */}
        <Link href="/settings/profile-info" className={styles.bentoCardLink + ' ' + styles.bentoCardLinkWide}>
          <p className={styles.bentoEyebrow}>Profil</p>
          <h2 className={styles.bentoTitle}>Kişisel Bilgiler</h2>
          <p className={styles.bentoDesc}>
            Konum, ilgi alanları, üniversite/meslek ve müzik soruların
          </p>
          <div className={styles.bentoArrow} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Link>

        {/* ── Otomasyonlar → link kart ── */}
        <Link href="/settings/automations" className={styles.bentoCardLink}>
          <p className={styles.bentoEyebrow}>Otomasyon</p>
          <h2 className={styles.bentoTitle}>Otomasyonlar</h2>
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
          <h2 className={styles.bentoTitle}>Veri & Bağlantılar</h2>
          <p className={styles.bentoDesc}>
            Platform bağlantıları ve Spotify geçmişi
          </p>
          <div className={styles.bentoArrow} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Link>

        {/* ── Platform bağlantıları (bozuk Apple kaldırma burada) ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardFull}>
          <p className={styles.bentoEyebrow}>Bağlantılar</p>
          <h2 className={styles.bentoTitle}>Platform bağlantıları</h2>
          <p className={styles.bentoDesc}>
            Bağlantı kaldırınca geçmiş korunur; o platforma bağlı özellikler kilitlenir.
          </p>
          <div className={styles.bentoContent}>
            <SettingsPlatformConnections platforms={platforms} />
          </div>
        </div>

      </div>

      {/* ── Aksiyonlar bölümü ── */}
      <div className={styles.actionsSection}>
        <p className={styles.actionsSectionLabel}>Diğer</p>
        <div className={styles.actionsList}>

          <Link href="/help" className={styles.actionItem}>
            <HelpCircle size={16} className={styles.actionIcon} aria-hidden />
            <span className={styles.actionLabel}>Yardım</span>
            <ChevronRight size={13} className={styles.actionExternal} aria-hidden />
          </Link>

          <a
            href="mailto:destek@rosso.app?subject=Verilerimi%20talep%20ediyorum&body=Hesab%C4%B1m%20ile%20ilgili%20t%C3%BCm%20verilerimin%20bir%20kopyas%C4%B1n%C4%B1%20talep%20ediyorum."
            className={styles.actionItem}
          >
            <Download size={16} className={styles.actionIcon} aria-hidden />
            <span className={styles.actionLabel}>Verilerimi talep et</span>
          </a>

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
