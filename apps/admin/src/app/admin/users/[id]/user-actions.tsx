'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Admin kullanıcı yönetim aksiyonları: keşfedilebilirlik toggle + kullanıcı sil.
 * Mevcut admin deseni (fetch → /api/admin/*, inline style).
 */
export function AdminUserActions({
  userId,
  isDiscoverable,
  isTest,
  label,
}: {
  userId: string
  isDiscoverable: boolean
  isTest: boolean
  label: string
}) {
  const router = useRouter()
  const [discoverable, setDiscoverable] = useState(isDiscoverable)
  const [busy, setBusy] = useState(false)
  const [deleted, setDeleted] = useState(false)

  async function toggleDiscoverable() {
    setBusy(true)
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
        alert('İşlem başarısız.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function deleteUser() {
    if (!confirm(`@${label} kullanıcısını KALICI olarak sil? Tüm verileri (profil, foto, taste, mesajlar) geri dönüşsüz silinir.`)) return
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' })
      if (res.ok) {
        setDeleted(true)
        setTimeout(() => router.push('/admin/users'), 800)
      } else {
        alert('Silme başarısız.')
        setBusy(false)
      }
    } catch {
      setBusy(false)
    }
  }

  if (deleted) {
    return <div style={{ color: 'var(--admin-text-dim)', fontSize: '13px' }}>Kullanıcı silindi. Listeye dönülüyor…</div>
  }

  return (
    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
      <button
        onClick={toggleDiscoverable}
        disabled={busy}
        style={{
          backgroundColor: 'transparent',
          border: '1px solid var(--admin-border)',
          borderRadius: '4px',
          padding: '6px 12px',
          color: 'var(--admin-text)',
          fontSize: '13px',
          cursor: 'pointer',
        }}
      >
        {discoverable ? 'Keşiften gizle' : 'Keşfe aç'}
      </button>

      <button
        onClick={deleteUser}
        disabled={busy}
        style={{
          backgroundColor: 'transparent',
          border: '1px solid var(--admin-err)',
          borderRadius: '4px',
          padding: '6px 12px',
          color: 'var(--admin-err)',
          fontSize: '13px',
          cursor: 'pointer',
        }}
      >
        {isTest ? 'Test kullanıcısını sil' : 'Kullanıcıyı sil'}
      </button>
    </div>
  )
}
