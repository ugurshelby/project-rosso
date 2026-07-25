'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Admin kullanıcı yönetim aksiyonları: keşfedilebilirlik toggle + silme akışı.
 *
 * Silme iki aşamalı (Aşama D / D1): önce "silinmiş" işaretle (veri durur, geri
 * alınabilir), 30 gün sonra e-posta yazarak kalıcı sil. Tek tıkla veri kaybı yok.
 */
export function AdminUserActions({
  userId,
  isDiscoverable,
  isTest,
  label,
  email,
  deletedAt,
  purgeAfterDays,
  playEventCount,
}: {
  userId: string
  isDiscoverable: boolean
  isTest: boolean
  label: string
  email: string
  deletedAt: string | null
  purgeAfterDays: number
  playEventCount: number
}) {
  const router = useRouter()
  const [discoverable, setDiscoverable] = useState(isDiscoverable)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [reason, setReason] = useState('')
  const [purgeInput, setPurgeInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [resyncMsg, setResyncMsg] = useState<string | null>(null)

  async function resync() {
    setBusy(true)
    setError(null)
    setResyncMsg(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}/resync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'both' }),
      })
      if (res.ok) {
        setResyncMsg('Senkronizasyon tetiklendi.')
      } else {
        const body = (await res.json().catch(() => null)) as { message?: string } | null
        setError(body?.message ?? 'Senkronizasyon tetiklenemedi.')
      }
    } catch {
      setError('Senkronizasyon tetiklenemedi.')
    } finally {
      setBusy(false)
    }
  }

  const deleted = Boolean(deletedAt)
  // Date.now() render sırasında çağrılamaz (saf olmayan fonksiyon). Bekleme
  // süresini bir kez, ilk render'da hesapla — gün ölçeğinde bir değer için yeterli.
  // Son sözü zaten purge ucu söylüyor; burası yalnızca sunum.
  const [daysLeft] = useState(() => {
    if (!deletedAt) return 0
    const elapsed = (Date.now() - new Date(deletedAt).getTime()) / 86_400_000
    return Math.max(0, Math.ceil(purgeAfterDays - elapsed))
  })
  const canPurge = deleted && daysLeft === 0

  async function toggleDiscoverable() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_discoverable: !discoverable }),
      })
      if (res.ok) {
        setDiscoverable((v) => !v)
        router.refresh()
      } else {
        setError('Keşfedilebilirlik değiştirilemedi.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function softDelete() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      })
      if (res.ok) {
        setConfirming(false)
        setReason('')
        router.refresh()
      } else {
        setError('İşaretleme başarısız.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'POST' })
      if (res.ok) {
        router.refresh()
      } else {
        setError('Geri alma başarısız.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function purge() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}/purge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm_email: purgeInput.trim() }),
      })
      if (res.ok) {
        router.push('/admin/users')
      } else {
        const body = (await res.json().catch(() => null)) as { message?: string } | null
        setError(body?.message ?? 'Kalıcı silme başarısız.')
        setBusy(false)
      }
    } catch {
      setError('Kalıcı silme başarısız.')
      setBusy(false)
    }
  }

  // ── Silinmiş hâli: geri al, ya da (süre dolduysa) kalıcı sil ──
  if (deleted) {
    return (
      <div style={{ display: 'grid', gap: '12px' }}>
        <div style={{ border: '1px solid var(--admin-err)', borderRadius: '4px', padding: '12px', backgroundColor: 'var(--admin-surface)' }}>
          <div style={{ fontSize: '13px', marginBottom: '4px' }}>
            Bu kullanıcı silinmiş olarak işaretli.
          </div>
          <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
            Verisi duruyor, keşifte görünmüyor.{' '}
            {canPurge
              ? 'Bekleme süresi doldu — kalıcı silinebilir.'
              : `Kalıcı silmeye ${daysLeft} gün var.`}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button onClick={restore} disabled={busy} style={btn()}>
            Geri al
          </button>
        </div>

        {canPurge && (
          <div style={{ border: '1px solid var(--admin-err)', borderRadius: '4px', padding: '12px' }}>
            <div style={{ fontSize: '12px', color: 'var(--admin-err)', marginBottom: '8px' }}>
              KALICI SİLME — geri dönüşü yok. {playEventCount.toLocaleString('tr-TR')} dinleme
              olayı ve tüm bağlı veri silinir.
            </div>
            <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '6px' }}>
              Onaylamak için <code>{email}</code> yazın:
            </div>
            <input
              value={purgeInput}
              onChange={(e) => setPurgeInput(e.target.value)}
              placeholder={email}
              style={{
                width: '100%',
                backgroundColor: 'var(--admin-bg)',
                border: '1px solid var(--admin-border)',
                borderRadius: '4px',
                padding: '6px 8px',
                color: 'var(--admin-text)',
                fontSize: '13px',
                fontFamily: 'monospace',
                marginBottom: '8px',
              }}
            />
            <button
              onClick={purge}
              disabled={busy || purgeInput.trim().toLowerCase() !== email.toLowerCase()}
              style={btn(true, purgeInput.trim().toLowerCase() !== email.toLowerCase())}
            >
              Kalıcı olarak sil
            </button>
          </div>
        )}

        {error && <Err>{error}</Err>}
      </div>
    )
  }

  // ── Aktif hâli ──
  return (
    <div style={{ display: 'grid', gap: '12px' }}>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button onClick={toggleDiscoverable} disabled={busy} style={btn()}>
          {discoverable ? 'Keşiften gizle' : 'Keşfe aç'}
        </button>

        {/* FAZ B: manuel re-sync — worker'ın refresh ucunu tetikler. */}
        <button onClick={resync} disabled={busy} style={btn()}>
          Yeniden senkronize et
        </button>

        {!confirming && (
          <button onClick={() => setConfirming(true)} disabled={busy} style={btn(true)}>
            {isTest ? 'Test kullanıcısını sil' : 'Kullanıcıyı sil'}
          </button>
        )}
      </div>

      {resyncMsg && (
        <div style={{ color: 'var(--admin-ok)', fontSize: '12px' }}>{resyncMsg}</div>
      )}

      {confirming && (
        <div style={{ border: '1px solid var(--admin-err)', borderRadius: '4px', padding: '12px' }}>
          <div style={{ fontSize: '13px', marginBottom: '6px' }}>
            @{label} silinmiş olarak işaretlensin mi?
          </div>
          <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginBottom: '10px' }}>
            {isTest
              ? 'Test kullanıcısı. '
              : `Gerçek kullanıcı — ${playEventCount.toLocaleString('tr-TR')} dinleme olayı var. `}
            Veri silinmez, durur. Keşifte görünmez. {purgeAfterDays} gün içinde geri alınabilir.
          </div>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Sebep (opsiyonel)"
            style={{
              width: '100%',
              backgroundColor: 'var(--admin-bg)',
              border: '1px solid var(--admin-border)',
              borderRadius: '4px',
              padding: '6px 8px',
              color: 'var(--admin-text)',
              fontSize: '13px',
              marginBottom: '10px',
            }}
          />
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={softDelete} disabled={busy} style={btn(true)}>
              Evet, işaretle
            </button>
            <button onClick={() => { setConfirming(false); setError(null) }} disabled={busy} style={btn()}>
              Vazgeç
            </button>
          </div>
        </div>
      )}

      {error && <Err>{error}</Err>}
    </div>
  )
}

// ── küçük sunum yardımcıları (mevcut admin deseni: inline style) ──
function btn(danger = false, disabled = false): React.CSSProperties {
  return {
    backgroundColor: 'transparent',
    border: `1px solid ${danger ? 'var(--admin-err)' : 'var(--admin-border)'}`,
    borderRadius: '4px',
    padding: '6px 12px',
    color: danger ? 'var(--admin-err)' : 'var(--admin-text)',
    fontSize: '13px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.4 : 1,
  }
}
function Err({ children }: { children: React.ReactNode }) {
  return <div style={{ color: 'var(--admin-err)', fontSize: '12px' }}>{children}</div>
}
