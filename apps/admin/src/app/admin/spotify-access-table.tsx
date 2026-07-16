'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { AllowlistRow } from '@/lib/admin/spotify-allowlist'

/**
 * FAZ 6 — Spotify kabul kuyruğu.
 *
 * Spotify allowlist'e ekleme ELLE yapılır (API yok — B17). Bu tablo eklemeyi
 * otomatikleştirmez; kör aramayı bitirir: admin hangi e-postayı kopyalayıp
 * Dashboard'a yapıştıracağını görür, sonra "Eklendi" der.
 */

const SPOTIFY_DASHBOARD_URL = 'https://developer.spotify.com/dashboard'

const STATUS_LABEL: Record<AllowlistRow['status'], string> = {
  pending: 'Bekliyor',
  approved: 'Eklendi (doğrulanıyor)',
  active: 'Aktif',
  rejected: 'Reddedildi',
}

const STATUS_COLOR: Record<AllowlistRow['status'], string> = {
  pending: 'var(--admin-accent)',
  approved: 'var(--admin-text-dim)',
  active: '#22c55e',
  rejected: 'var(--admin-text-dim)',
}

export function SpotifyAccessTable({
  rows,
  capacityFull,
}: {
  rows: AllowlistRow[]
  capacityFull: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function setStatus(id: string, status: 'approved' | 'rejected' | 'pending') {
    setBusy(id)
    setError(null)
    try {
      const res = await fetch(`/api/admin/spotify-allowlist/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        setError(
          data.error === 'capacity_full'
            ? 'Spotify kontenjanı dolu (5/5). Önce birini çıkarman gerekiyor.'
            : `İşlem başarısız: ${data.error ?? res.status}`,
        )
        return
      }
      router.refresh()
    } finally {
      setBusy(null)
    }
  }

  async function copy(email: string, id: string) {
    await navigator.clipboard.writeText(email)
    setCopied(id)
    setTimeout(() => setCopied(null), 1600)
  }

  if (rows.length === 0) {
    return (
      <div style={{ fontSize: '13px', color: 'var(--admin-text-dim)' }}>
        Henüz Spotify bağlayan kullanıcı yok.
      </div>
    )
  }

  return (
    <>
      {error && (
        <div
          role="alert"
          style={{
            marginBottom: '10px',
            padding: '8px 12px',
            fontSize: '12px',
            borderRadius: '4px',
            border: '1px solid #ef4444',
            color: '#ef4444',
          }}
        >
          {error}
        </div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ color: 'var(--admin-text-dim)', borderBottom: '1px solid var(--admin-border)' }}>
            <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Spotify e-postası</th>
            <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Rosso e-postası</th>
            <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>Durum</th>
            <th style={{ textAlign: 'left', padding: '6px 8px', fontWeight: 400 }}>İşlem</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            // E-posta boşsa sebebini söylüyoruz. Eskiden hepsine "öğrenilemedi (403)"
            // deniyordu — yanlıştı: canlıdaki iki kayıtta 403 yok, /v1/me hiç
            // çağrılmamıştı (Aşama D / D3).
            const spotifyEmail = r.spotify_email
            return (
              <tr key={r.id} style={{ borderBottom: '1px solid var(--admin-border)' }}>
                <td style={{ padding: '8px', fontFamily: 'monospace' }}>
                  {spotifyEmail ?? (
                    <span
                      style={{ color: 'var(--admin-text-dim)', fontFamily: 'inherit' }}
                      title={
                        r.email_missing_reason === 'erisim_reddedildi'
                          ? 'Spotify /v1/me 403 verdi — kullanıcı allowlist’te değil.'
                          : 'Bağlantı kurulurken user-read-email izni istenmemişti; e-posta hiç alınmadı. Yeniden bağlanınca gelir.'
                      }
                    >
                      {r.email_missing_reason === 'erisim_reddedildi'
                        ? 'erişim reddedildi (403)'
                        : 'izin istenmemişti'}
                    </span>
                  )}
                </td>
                <td style={{ padding: '8px', color: 'var(--admin-text-dim)', fontFamily: 'monospace' }}>
                  {r.rosso_email ?? '—'}
                </td>
                <td style={{ padding: '8px', color: STATUS_COLOR[r.status] }}>
                  {STATUS_LABEL[r.status]}
                </td>
                <td style={{ padding: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {spotifyEmail && (
                    <button
                      type="button"
                      onClick={() => copy(spotifyEmail, r.id)}
                      style={btnStyle}
                    >
                      {copied === r.id ? 'Kopyalandı' : 'Kopyala'}
                    </button>
                  )}
                  {r.status === 'pending' && (
                    <>
                      <a
                        href={SPOTIFY_DASHBOARD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ ...btnStyle, textDecoration: 'none', display: 'inline-block' }}
                      >
                        Dashboard ↗
                      </a>
                      <button
                        type="button"
                        disabled={busy === r.id || capacityFull}
                        onClick={() => setStatus(r.id, 'approved')}
                        title={capacityFull ? 'Kontenjan dolu (5/5)' : undefined}
                        style={{
                          ...btnStyle,
                          borderColor: 'var(--admin-accent)',
                          color: 'var(--admin-accent)',
                          opacity: busy === r.id || capacityFull ? 0.5 : 1,
                          cursor: capacityFull ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Eklendi
                      </button>
                      <button
                        type="button"
                        disabled={busy === r.id}
                        onClick={() => setStatus(r.id, 'rejected')}
                        style={btnStyle}
                      >
                        Reddet
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

const btnStyle: React.CSSProperties = {
  padding: '3px 8px',
  fontSize: '11px',
  borderRadius: '4px',
  border: '1px solid var(--admin-border)',
  background: 'transparent',
  color: 'var(--admin-text-dim)',
  cursor: 'pointer',
}
