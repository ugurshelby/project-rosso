import Link from 'next/link'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { PrivacyToggles } from '@/components/settings/privacy-toggles'
import { DeleteAccount } from '@/components/settings/delete-account'
import { PalettePicker } from '@/components/settings/palette-picker'
import { AvatarUpload } from '@/components/settings/avatar-upload'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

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
      <div className="space-y-6 max-w-2xl">

        {/* ── Görünüm ─────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Görünüm
          </h2>
          <Card>
            <p className="text-sm text-(--color-text-secondary) mb-4">
              Renk paleti seç. Seçim kaydedilir ve her oturumda korunur.
            </p>
            <PalettePicker />
          </Card>
        </section>

        {/* ── Hesap ───────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Hesap
          </h2>
          <Card>
            <div className="space-y-4">
              {/* Profil fotoğrafı */}
              <AvatarUpload currentUrl={avatarUrl} displayName={displayName} />
              <hr className="border-(--color-border)" />
              <p className="text-sm text-(--color-text-primary)">
                {user.email}
              </p>
              <hr className="border-(--color-border)" />
              <DeleteAccount />
            </div>
          </Card>
        </section>

        {/* ── Gizlilik ────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3 text-(--color-text-primary)">
            Gizlilik
          </h2>
          <PrivacyToggles
            includeIncognito={preferences.include_incognito}
            collaborativeSync={preferences.collaborative_sync}
          />
        </section>

        {/* ── Otomasyonlar → ──────────────────────────────────────────────── */}
        <Card interactive>
          <Link href="/settings/automations" className="block no-underline text-inherit">
            <h2 className="text-lg font-semibold text-(--color-text-primary)">
              Otomasyonlar →
            </h2>
            <p className="text-sm text-(--color-text-secondary) mt-1">
              Aylık Top 50 listesi ve senkronizasyon kuralları
            </p>
          </Link>
        </Card>

        {/* ── Veri & Bağlantılar → ────────────────────────────────────────── */}
        <Card interactive>
          <Link href="/data" className="block no-underline text-inherit">
            <h2 className="text-lg font-semibold text-(--color-text-primary)">
              Veri & Bağlantılar →
            </h2>
            <p className="text-sm text-(--color-text-secondary) mt-1">
              Platform bağlantıları ve Spotify export
            </p>
          </Link>
        </Card>
      </div>
    </>
  )
}
