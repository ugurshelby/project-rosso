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
    title: 'Müzik verisi işleme',
    desc: 'Dinleme geçmişini analiz ederek zevk profilini ve eşleşmeleri oluştururuz.',
    critical: true,
    warning:
      'Bunu kapatırsan müzik verin işlenmez; zevk profili, öneriler ve eşleşme çalışmaz.',
  },
  taste_profile: {
    title: 'Zevk profili',
    desc: 'Müzikal kimliğini (öne çıkan sanatçı/tür/kelimeler) profilinde gösteririz.',
    critical: true,
    warning:
      'Bunu kapatırsan zevk profilin oluşturulmaz ve müzik temelli eşleşme devre dışı kalır.',
  },
  gender_pref_matching: {
    title: 'Tercihe dayalı eşleşme',
    desc: 'Cinsiyet tercihini eşleşme önerilerinde kullanırız.',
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
        toast('success', next ? 'Artık keşfedilebilirsin.' : 'Keşiften gizlendin.')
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
        toast('success', 'Rıza tercihi güncellendi.')
      }
    })
  }

  function handleUnblock(u: BlockedUser) {
    const ok = window.confirm(
      `${u.displayName ?? u.username} kişisinin engelini kaldırmak istediğine emin misin? Eski takipler geri gelmez.`,
    )
    if (!ok) return
    setPendingKey(`unblock:${u.userId}`)
    startTransition(async () => {
      const res = await unblockUser(u.userId)
      setPendingKey(null)
      if (res.ok) {
        setBlocked((list) => list.filter((b) => b.userId !== u.userId))
        toast('success', 'Engel kaldırıldı.')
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
            <h2 className={styles.cardTitle}>Keşfedilebilirlik</h2>
            <p className={styles.cardDesc}>
              Açıkken profilin eşleşme ve keşif akışında görünebilir. Kapalıyken
              yalnız doğrudan bağlantı kurduğun kişilere görünürsün.
            </p>
          </div>
          <Toggle
            id={discoverableId}
            label="Keşfedilebilir ol"
            checked={discoverable}
            disabled={pendingKey === 'discoverable'}
            onChange={(e) => handleDiscoverable(e.target.checked)}
          />
        </div>
      </section>

      {/* ── Rıza yönetimi ── */}
      <section className={styles.card}>
        <div className={styles.rowText}>
          <h2 className={styles.cardTitle}>Veri rızaları</h2>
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
                  Engeli kaldır
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
