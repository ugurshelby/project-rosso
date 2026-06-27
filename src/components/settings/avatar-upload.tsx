'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Camera, Loader2 } from 'lucide-react'

interface AvatarUploadProps {
  currentUrl: string | null
  displayName: string
}

export function AvatarUpload({ currentUrl, displayName }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const initial = displayName.charAt(0).toUpperCase()
  const avatarSrc = preview ?? currentUrl

  async function handleFile(file: File) {
    setError(null)
    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)

    const fd = new FormData()
    fd.append('avatar', file)

    startTransition(async () => {
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd })
      const json = (await res.json()) as { avatarUrl?: string; error?: string }

      if (!res.ok || json.error) {
        setError(json.error ?? 'Yükleme başarısız')
        setPreview(null)
        URL.revokeObjectURL(objectUrl)
        return
      }

      // Refresh server component to pick up new avatar_url from metadata
      router.refresh()
    })
  }

  return (
    <div className="avatar-wrapper" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)', flexWrap: 'wrap' }}>
      {/* Avatar circle */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isPending}
        aria-label="Profil fotoğrafını değiştir"
        style={{
          position: 'relative',
          width: 64,
          height: 64,
          borderRadius: '50%',
          border: '1.5px solid var(--color-border)',
          background: 'var(--color-bg-elevated)',
          cursor: isPending ? 'wait' : 'pointer',
          overflow: 'hidden',
          flexShrink: 0,
          padding: 0,
        }}
      >
        {avatarSrc ? (
          <Image
            src={avatarSrc}
            alt={displayName}
            fill
            style={{ objectFit: 'cover' }}
            unoptimized
          />
        ) : (
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-xl)',
              fontWeight: 'var(--font-bold)',
              color: 'var(--color-accent)',
            }}
          >
            {initial}
          </span>
        )}

        {/* Hover overlay */}
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.5)',
            opacity: 0,
            transition: 'opacity 150ms ease',
          }}
          className="avatar-overlay"
        >
          {isPending ? (
            <Loader2 size={18} style={{ color: '#fff', animation: 'spin 1s linear infinite' }} />
          ) : (
            <Camera size={18} style={{ color: '#fff' }} />
          )}
        </span>

        <style>{`
          button:hover .avatar-overlay { opacity: 1 !important; }
          @keyframes spin { to { transform: rotate(360deg); } }
          @media (max-width: 480px) {
            .avatar-wrapper { flex-direction: column; align-items: flex-start; }
          }
        `}</style>
      </button>

      {/* Info + error */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isPending}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: isPending ? 'wait' : 'pointer',
            fontSize: 'var(--text-sm)',
            color: 'var(--color-accent)',
            fontFamily: 'var(--font-geist)',
            fontWeight: 'var(--font-medium)',
            textAlign: 'left',
          }}
        >
          {isPending ? 'Yükleniyor…' : 'Fotoğraf değiştir'}
        </button>
        <span
          style={{
            fontSize: 'var(--text-xs)',
            color: 'var(--color-text-tertiary)',
          }}
        >
          JPEG, PNG veya WebP · maks 2 MB
        </span>
        {error && (
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-error)' }}>
            {error}
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        aria-hidden="true"
        tabIndex={-1}
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}
