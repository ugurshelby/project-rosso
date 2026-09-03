import { PageHeader } from '@/components/ui/page-header'
import { requireAuth } from '@/lib/auth'
import { getBlockedUsers, getPrivacySettings } from '@/lib/social/privacy'
import { PrivacyClient } from './privacy-client'

// FAZ SOCIAL S6 — /settings/privacy: engellenenler + keşfedilebilirlik + rıza.
// Server component: verileri okur, client'a geçer. Karar client'ta değil,
// aksiyonlar server action üzerinden RPC/RLS'e gider.
export default async function PrivacySettingsPage() {
  await requireAuth()

  const [blocked, settings] = await Promise.all([
    getBlockedUsers(),
    getPrivacySettings(),
  ])

  return (
    <>
      <PageHeader
        title="Privacy & security"
        subtitle="Discoverability, data consents, and people you’ve blocked"
      />
      <PrivacyClient
        initialBlocked={blocked}
        initialDiscoverable={settings.isDiscoverable}
        initialConsents={settings.consents}
      />
    </>
  )
}
