'use client'

import { useState, useTransition } from 'react'
import { useT } from '@/lib/i18n/provider'
import { ToggleSwitch } from '@/components/ui/toggle-switch'

interface Props {
  includeIncognito: boolean
  collaborativeSync: boolean
}

export function PrivacyToggles({ includeIncognito, collaborativeSync }: Props) {
  const { t } = useT()
  const [prefs, setPrefs] = useState({ includeIncognito, collaborativeSync })
  const [, startTransition] = useTransition()

  function toggle(key: 'includeIncognito' | 'collaborativeSync', checked: boolean) {
    const next = { ...prefs, [key]: checked }
    setPrefs(next)
    startTransition(async () => {
      try {
        await fetch('/api/settings/preferences', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            include_incognito: next.includeIncognito,
            collaborative_sync: next.collaborativeSync,
          }),
        })
      } catch (err) {
        console.error('[privacy-toggles] preference update failed:', err)
      }
    })
  }

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--text)]">
            {t('settings.privacyToggles.incognito.title')}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
            {t('settings.privacyToggles.incognito.desc')}
          </p>
        </div>
        <ToggleSwitch
          name="includeIncognito"
          checked={prefs.includeIncognito}
          ariaLabel={t('settings.privacyToggles.incognito.title')}
          onChange={(checked) => toggle('includeIncognito', checked)}
        />
      </div>

      <div className="h-px bg-[var(--edge-1)]" aria-hidden="true" />

      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--text)]">
            {t('settings.privacyToggles.collaborative.title')}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
            {t('settings.privacyToggles.collaborative.desc')}
          </p>
        </div>
        <ToggleSwitch
          name="collaborativeSync"
          checked={prefs.collaborativeSync}
          ariaLabel={t('settings.privacyToggles.collaborative.title')}
          onChange={(checked) => toggle('collaborativeSync', checked)}
        />
      </div>

      <p className="pt-1 text-xs text-[var(--faint)]">
        {t('settings.privacyToggles.dataPolicy')}{' '}
        <a
          href="/privacy"
          className="inline-block py-1 text-[var(--muted)] underline underline-offset-4 transition-colors hover:text-[var(--text)]"
        >
          {t('settings.privacyToggles.privacyPageLink')}
        </a>
      </p>
    </div>
  )
}
