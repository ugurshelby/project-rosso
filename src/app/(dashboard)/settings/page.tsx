import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { DeleteAccount } from '@/components/settings/delete-account'
import { AccountSummary } from '@/components/settings/account-summary'
import { DataExportButton } from '@/components/settings/data-export-button'
import { resolveAvatarUrl } from '@/components/user-avatar'
import { getMyMainPhotoUrl } from '@/lib/social/my-avatar'
import { PrivacyToggles } from '@/components/settings/privacy-toggles'
import {
  SettingsPlatformConnections,
  type SettingsPlatformStatus,
} from '@/components/settings/settings-platform-connections'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { HelpCircle, ChevronRight } from 'lucide-react'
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

  // 2026-07-28 (plan 07): Rosso saf Spotify.
  const spotify = byPlatform['spotify']

  return [
    {
      platform: 'spotify' as const,
      displayName: 'Spotify',
      connected: Boolean(spotify?.is_active),
      lastSyncedAt: spotify?.last_synced_at ?? null,
    },
  ]
}

export default async function SettingsPage() {
  const user = await requireAuth()
  const supabase = await createClient()

  // KATMAN 6: hesap özeti placeholder gösteriyordu — yalnız OAuth metadata avatar'ı
  // (resolveAvatarUrl), yüklenen gerçek fotoğrafı DEĞİL. Ayrıca username bağlı
  // değildi. Artık gerçek fotoğraf (getMyMainPhotoUrl) + social profil çekilir.
  // (2026-08-02 D-FAZ 1: `bio` çekimi kaldırıldı — profil sayfasının işi.)
  //
  // 2026-07-30: sidebar'ın 128px transform'ı burada da kullanılıyordu ama hesap
  // kartı avatarı daha büyük (progressive-blur hero + 80px sharp daire) çiziyor —
  // 128px kaynak bu boyutta upscale edilip bulanıklaşıyordu. Kart kendi boyutuna
  // göre 256px ister.
  const [prefsResp, platforms, mainPhotoUrl, socialResp] = await Promise.all([
    supabase
      .from('user_preferences')
      .select('include_incognito, collaborative_sync')
      .eq('user_id', user.id)
      .single(),
    getSettingsPlatformStatuses(user.id),
    getMyMainPhotoUrl(user.id, 256),
    supabase
      .from('social_profiles')
      .select('username, display_name')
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
      <PageHeader title="Settings" subtitle="Account preferences" />

      <div className={styles.bentoGrid}>

        {/* ── Hesap kartı — sol: görünen ad · şifre · çıkış (D-FAZ 1) ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardHalf}>
          <p className={styles.bentoEyebrow}>Account</p>
          <h2 className={styles.bentoTitle}>Profile</h2>
          <div className={styles.bentoContent}>
            <AccountSummary
              avatarUrl={avatarUrl}
              displayName={displayName}
              email={user.email}
              username={social?.username ?? null}
            />
          </div>
        </div>

        {/* ── Gizlilik — sağ ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardHalf}>
          <p className={styles.bentoEyebrow}>Privacy</p>
          <h2 className={styles.bentoTitle}>Preferences</h2>
          <div className={styles.bentoContent}>
            <PrivacyToggles
              includeIncognito={preferences.include_incognito}
              collaborativeSync={preferences.collaborative_sync}
            />
          </div>
        </div>

        {/* ── Kişisel Bilgiler → link kart (geniş) ── */}
        <Link href="/settings/profile-info" className={styles.bentoCardLink + ' ' + styles.bentoCardLinkWide}>
          <p className={styles.bentoEyebrow}>Profile</p>
          <h2 className={styles.bentoTitle}>Personal info</h2>
          <p className={styles.bentoDesc}>
            Location, interests, occupation, and music questions
          </p>
          <div className={styles.bentoArrow} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Link>

        {/* Otomasyonlar kartı kaldırıldı (Efendim kararı, 2026-08-07):
            artık Playlists hero'sundaki Create kartından açılıyor. İki
            yerden aynı sayfaya girmek, eski iki düğmenin de aynı yere
            gitmesi hatasının tekrarı olurdu. */}

        {/* ── Veri & Bağlantılar → link kart ── */}
        <Link href="/data" className={styles.bentoCardLink}>
          <p className={styles.bentoEyebrow}>Data</p>
          <h2 className={styles.bentoTitle}>Data & connections</h2>
          <p className={styles.bentoDesc}>
            Platform connections and Spotify history
          </p>
          <div className={styles.bentoArrow} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 10h12M12 6l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Link>

        {/* ── Platform bağlantıları (bozuk Apple kaldırma burada) ── */}
        <div className={styles.bentoCard + ' ' + styles.bentoCardFull}>
          <p className={styles.bentoEyebrow}>Connections</p>
          <h2 className={styles.bentoTitle}>Platform connections</h2>
          <p className={styles.bentoDesc}>
            Removing a connection keeps your past listening data; only updates from that platform stop.
          </p>
          <div className={styles.bentoContent}>
            <SettingsPlatformConnections platforms={platforms} />
          </div>
        </div>

      </div>

      {/* ── Aksiyonlar bölümü ── */}
      <div className={styles.actionsSection}>
        <p className={styles.actionsSectionLabel}>Other</p>
        <div className={styles.actionsList}>

          <Link href="/help" className={styles.actionItem}>
            <HelpCircle size={16} className={styles.actionIcon} aria-hidden />
            <span className={styles.actionLabel}>Help</span>
            <ChevronRight size={13} className={styles.actionExternal} aria-hidden />
          </Link>

          <DataExportButton
            className={styles.actionItem}
            iconClassName={styles.actionIcon}
            labelClassName={styles.actionLabel}
          />

        </div>
      </div>

      {/* ── Tehlike bölgesi — en alt ── */}
      <div className={styles.dangerSection}>
        <p className={styles.dangerSectionLabel}>Danger zone</p>
        <div className={styles.dangerCard}>
          <div className={styles.dangerCardHeader}>
            <p className={styles.dangerCardTitle}>Delete account</p>
            <p className={styles.dangerCardDesc}>
              Your account and all of your data are permanently deleted. This can’t be undone.
            </p>
          </div>
          <DeleteAccount />
        </div>
      </div>
    </>
  )
}
