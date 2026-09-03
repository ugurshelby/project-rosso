'use client'

import { useId, useState, useTransition } from 'react'
import { AlertTriangle, UserX } from 'lucide-react'
import { Toggle } from '@/components/ui/toggle'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { ConsentType } from '@/lib/social/validation'
import type { BlockedUser } from '@/lib/social/privacy'
import {
  setDiscoverable,
  updateConsent,
  unblockUser,
} from '@/lib/social/moderation-actions'
import styles from './privacy.module.css'

interface PrivacyClientProps {
  initialBlocked: BlockedUser[]
  initialDiscoverable: boolean
  initialConsents: Record<ConsentType, boolean>
}

// Rıza metinleri. music_processing + taste_profile kritik: kapatınca uyar.
const CONSENT_META: Record<
  ConsentType,
  { title: string; desc: string; critical: boolean; warning?: string }
> = {
  music_processing: {
    title: 'Music data processing',
    desc: 'We analyze listening history to build your Taste profile and matches.',
    critical: true,
    warning:
      'If you turn this off, your music data isn’t processed; Taste, suggestions, and matching won’t work.',
  },
  taste_profile: {
    title: 'Zevk profili',
    desc: 'We show your musical identity (featured artist/genre/words) on your profile.',
    critical: true,
    warning:
      'If you turn this off, your Taste profile isn’t built and music-based matching turns off.',
  },
  gender_pref_matching: {
    title: 'Preference-based matching',
    desc: 'We use your gender preference in match suggestions.',
    critical: false,
  },
}

const CONSENT_ORDER: ConsentType[] = [
  'music_processing',
  'taste_profile',
  'gender_pref_matching',
]

export function PrivacyClient({
  initialBlocked,
  initialDiscoverable,
  initialConsents,
}: PrivacyClientProps) {
  const { toast } = useToast()
  const discoverableId = useId()

  const [discoverable, setDiscoverableState] = useState(initialDiscoverable)
  const [consents, setConsents] = useState(initialConsents)
  const [blocked, setBlocked] = useState(initialBlocked)
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function handleDiscoverable(next: boolean) {
    const prev = discoverable
    setDiscoverableState(next) // optimistik
    setPendingKey('discoverable')
    startTransition(async () => {
      const res = await setDiscoverable(next)
      setPendingKey(null)
      if (!res.ok) {
        setDiscoverableState(prev)
        toast('error', res.error)
      } else {
        toast('success', next ? 'You’re discoverable now.' : 'You’re hidden from Discover.')
      }
    })
  }

  function handleConsent(type: ConsentType, next: boolean) {
    const meta = CONSENT_META[type]
    if (meta.critical && !next) {
      const ok = window.confirm(
        `${meta.warning}\n\nYine de kapatmak istiyor musun?`,
      )
      if (!ok) return
    }
    const prev = consents[type]
    setConsents((c) => ({ ...c, [type]: next })) // optimistik
    setPendingKey(`consent:${type}`)
    startTransition(async () => {
      const res = await updateConsent(type, next)
      setPendingKey(null)
      if (!res.ok) {
        setConsents((c) => ({ ...c, [type]: prev }))
        toast('error', res.error)
      } else {
        toast('success', 'Consent preference updated.')
      }
    })
  }

  function handleUnblock(u: BlockedUser) {
    const ok = window.confirm(
      `${u.displayName ?? u.username} — unblock? Previous follows will not come back.`,
    )
    if (!ok) return
    setPendingKey(`unblock:${u.userId}`)
    startTransition(async () => {
      const res = await unblockUser(u.userId)
      setPendingKey(null)
      if (res.ok) {
        setBlocked((list) => list.filter((b) => b.userId !== u.userId))
        toast('success', 'Unblocked.')
      } else {
        toast('error', res.error)
      }
    })
  }

  return (
    <div className={styles.sections}>
      {/* ── Keşfedilebilirlik ── */}
      <section className={styles.card}>
        <div className={styles.rowBetween}>
          <div className={styles.rowText}>
            <h2 className={styles.cardTitle}>Discoverability</h2>
            <p className={styles.cardDesc}>
              When this is on, your profile can appear in matching and discovery.
              When it’s off, only people you connect with directly can see you.
            </p>
          </div>
          <Toggle
            id={discoverableId}
            label="Be discoverable"
            checked={discoverable}
            disabled={pendingKey === 'discoverable'}
            onChange={(e) => handleDiscoverable(e.target.checked)}
          />
        </div>
      </section>

      {/* ── Rıza yönetimi ── */}
      <section className={styles.card}>
        <div className={styles.rowText}>
          <h2 className={styles.cardTitle}>Data consents</h2>
          <p className={styles.cardDesc}>
            Verilerin nasıl işlendiğini istediğin zaman değiştirebilirsin.
          </p>
        </div>

        <ul className={styles.consentList}>
          {CONSENT_ORDER.map((type) => {
            const meta = CONSENT_META[type]
            const value = consents[type]
            return (
              <li key={type} className={styles.consentItem}>
                <div className={styles.rowBetween}>
                  <div className={styles.rowText}>
                    <span className={styles.consentTitle}>
                      {meta.title}
                      {meta.critical && (
                        <span className={styles.criticalTag}>kritik</span>
                      )}
                    </span>
                    <span className={styles.consentDesc}>{meta.desc}</span>
                  </div>
                  <Toggle
                    label={meta.title}
                    checked={value}
                    disabled={pendingKey === `consent:${type}`}
                    onChange={(e) => handleConsent(type, e.target.checked)}
                  />
                </div>
                {meta.critical && !value && meta.warning && (
                  <p className={styles.warning} role="alert">
                    <AlertTriangle size={14} strokeWidth={1.75} aria-hidden />
                    {meta.warning}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* ── Engellenenler ── */}
      <section className={styles.card}>
        <div className={styles.rowText}>
          <h2 className={styles.cardTitle}>Engellediklerin</h2>
          <p className={styles.cardDesc}>
            Engeli kaldırmak eski takipleri geri getirmez.
          </p>
        </div>

        {blocked.length === 0 ? (
          <div className={styles.empty}>
            <UserX size={20} strokeWidth={1.5} aria-hidden />
            <span>Kimseyi engellemedin.</span>
          </div>
        ) : (
          <ul className={styles.blockedList}>
            {blocked.map((u) => (
              <li key={u.userId} className={styles.blockedItem}>
                <span className={styles.blockedInfo}>
                  <span className={styles.blockedName}>
                    {u.displayName ?? u.username}
                  </span>
                  <span className={styles.blockedHandle}>@{u.username}</span>
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={pendingKey === `unblock:${u.userId}`}
                  onClick={() => handleUnblock(u)}
                >
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
