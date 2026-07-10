'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Loader2, Trash2, Check, Pencil } from 'lucide-react'
import { UserAvatar } from '@/components/user-avatar'
import { PhotoCropModal } from '@/components/social/photo-crop-modal'
import styles from './avatar-upload.module.css'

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
  const [removeConfirm, setRemoveConfirm] = useState(false)
  // Seçilen ham dosya → crop/rotate editörüne gider; onaylanınca yüklenir.
  const [pendingFile, setPendingFile] = useState<File | null>(null)

  // Kullanıcı adı state
  const [nameValue, setNameValue] = useState(displayName)
  const [nameEditing, setNameEditing] = useState(false)
  const [namePending, startNameTransition] = useTransition()
  const [nameError, setNameError] = useState<string | null>(null)
  const [nameSaved, setNameSaved] = useState(false)

  const avatarSrc = preview ?? currentUrl
  const hasAvatar = Boolean(avatarSrc)

  async function handleFile(file: File) {
    setError(null)
    setRemoveConfirm(false)

    // Client-side ön kontrol (hızlı geri bildirim — sunucu yine doğrular).
    const MAX = 5 * 1024 * 1024
    if (file.size > MAX) {
      setError('Dosya 5 MB sınırını aşıyor')
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)

    startTransition(async () => {
      const fd = new FormData()
      fd.append('avatar', file)
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd })
      const json = (await res.json()) as { avatarUrl?: string; error?: string }

      if (!res.ok || json.error) {
        setError(json.error ?? 'Yükleme başarısız')
        setPreview(null)
        URL.revokeObjectURL(objectUrl)
        return
      }
      URL.revokeObjectURL(objectUrl)
      if (json.avatarUrl) {
        setPreview(json.avatarUrl)
      }
      router.refresh()
    })
  }

  async function handleRemove() {
    setError(null)
    setRemoveConfirm(false)
    startTransition(async () => {
      const res = await fetch('/api/profile/avatar', { method: 'DELETE' })
      if (!res.ok) {
        setError('Fotoğraf kaldırılamadı')
        return
      }
      setPreview(null)
      router.refresh()
    })
  }

  async function handleSaveName() {
    setNameError(null)
    setNameSaved(false)
    startNameTransition(async () => {
      const res = await fetch('/api/profile/display-name', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ displayName: nameValue }),
      })
      const json = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || json.error) {
        setNameError(json.error ?? 'Kaydedilemedi')
        return
      }
      setNameEditing(false)
      setNameSaved(true)
      setTimeout(() => setNameSaved(false), 2000)
      router.refresh()
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Avatar satırı */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        {/* Avatar dairesi */}
        <button
          type="button"
          onClick={() => { if (!hasAvatar) inputRef.current?.click() }}
          disabled={isPending}
          aria-label="Profil fotoğrafını değiştir"
          style={{
            position: 'relative',
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: '1.5px solid var(--color-border)',
            background: 'var(--color-bg-elevated)',
            cursor: hasAvatar ? 'default' : (isPending ? 'wait' : 'pointer'),
            overflow: 'hidden',
            flexShrink: 0,
            padding: 0,
          }}
        >
          <UserAvatar
            src={avatarSrc}
            name={displayName}
            className={styles.uploadInitial}
            imgClassName={styles.uploadImg}
          />

          {/* Hover overlay — yalnızca fotoğraf yoksa */}
          {!hasAvatar && (
            <span aria-hidden="true" style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(0,0,0,0.5)', opacity: 0,
              transition: 'opacity 150ms ease',
            }} className="avatar-overlay">
              {isPending
                ? <Loader2 size={18} style={{ color: '#fff', animation: 'spin 1s linear infinite' }} />
                : <Camera size={18} style={{ color: '#fff' }} />
              }
            </span>
          )}

          <style>{`
            button:hover .avatar-overlay { opacity: 1 !important; }
            @keyframes spin { to { transform: rotate(360deg); } }
          `}</style>
        </button>

        {/* Aksiyonlar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {hasAvatar ? (
            removeConfirm ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                  Fotoğrafı kaldır?
                </span>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button type="button" onClick={handleRemove} disabled={isPending} style={{
                    fontSize: 'var(--text-xs)', fontWeight: 'var(--font-medium)',
                    color: 'var(--color-error)', background: 'none', border: 'none',
                    padding: 0, cursor: 'pointer',
                  }}>
                    {isPending ? 'Kaldırılıyor…' : 'Evet, kaldır'}
                  </button>
                  <button type="button" onClick={() => setRemoveConfirm(false)} style={{
                    fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)',
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                  }}>
                    İptal
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                <button type="button" onClick={() => inputRef.current?.click()} disabled={isPending} style={{
                  background: 'none', border: 'none', padding: 0,
                  cursor: 'pointer', fontSize: 'var(--text-sm)',
                  color: 'var(--color-accent)', fontWeight: 'var(--font-medium)',
                }}>
                  {isPending ? 'Yükleniyor…' : 'Fotoğraf değiştir'}
                </button>
                <button type="button" onClick={() => setRemoveConfirm(true)} disabled={isPending} style={{
                  background: 'none', border: 'none', padding: 0,
                  cursor: 'pointer', fontSize: 'var(--text-sm)',
                  color: 'var(--color-text-tertiary)', display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  <Trash2 size={13} aria-hidden />
                  Fotoğrafı Kaldır
                </button>
              </div>
            )
          ) : (
            <button type="button" onClick={() => inputRef.current?.click()} disabled={isPending} style={{
              background: 'none', border: 'none', padding: 0,
              cursor: isPending ? 'wait' : 'pointer', fontSize: 'var(--text-sm)',
              color: 'var(--color-accent)', fontWeight: 'var(--font-medium)',
            }}>
              {isPending ? 'Yükleniyor…' : 'Fotoğraf yükle'}
            </button>
          )}
          {error && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-error)' }}>{error}</span>
          )}
        </div>
      </div>

      {/* Kullanıcı adı satırı */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <label style={{
          fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)',
          color: 'var(--color-text-tertiary)', letterSpacing: '0.08em', textTransform: 'uppercase',
          fontFamily: 'var(--font-geist-mono)',
        }}>
          Kullanıcı Adı
        </label>
        {nameEditing ? (
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <input
              type="text"
              value={nameValue}
              maxLength={32}
              onChange={(e) => setNameValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleSaveName() }}
              autoFocus
              style={{
                flex: 1, fontSize: 'var(--text-sm)', background: 'var(--color-bg)',
                border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
                padding: '6px 10px', color: 'var(--color-text-primary)', outline: 'none',
              }}
            />
            <button type="button" onClick={handleSaveName} disabled={namePending} style={{
              background: 'var(--color-accent)', border: 'none', borderRadius: 'var(--radius-sm)',
              padding: '6px 10px', cursor: 'pointer', color: 'var(--color-accent-fg)',
              display: 'flex', alignItems: 'center',
            }}>
              {namePending ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Check size={14} />}
            </button>
            <button type="button" onClick={() => { setNameEditing(false); setNameValue(displayName) }} style={{
              background: 'none', border: 'none', padding: '6px', cursor: 'pointer',
              color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)',
            }}>
              İptal
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', fontWeight: 'var(--font-medium)' }}>
              {nameValue}
            </span>
            {nameSaved && (
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: 3 }}>
                <Check size={12} aria-hidden /> Kaydedildi
              </span>
            )}
            <button type="button" onClick={() => setNameEditing(true)} style={{
              background: 'none', border: 'none', padding: 4, cursor: 'pointer',
              color: 'var(--color-text-tertiary)', display: 'flex', alignItems: 'center',
              borderRadius: 'var(--radius-sm)',
            }} aria-label="Kullanıcı adını düzenle">
              <Pencil size={13} aria-hidden />
            </button>
          </div>
        )}
        {nameError && (
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-error)' }}>{nameError}</span>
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
          // Ham dosyayı doğrudan yükleme: önce kırp/döndür editörü açılır.
          if (file) setPendingFile(file)
          e.target.value = ''
        }}
      />

      {/* Foto düzenleyici — kırp (1:1) + zoom + döndür, sonra yükle */}
      <PhotoCropModal
        key={pendingFile ? `${pendingFile.name}:${pendingFile.lastModified}` : 'none'}
        file={pendingFile}
        busy={isPending}
        onCancel={() => setPendingFile(null)}
        onConfirm={(cropped) => {
          setPendingFile(null)
          void handleFile(cropped)
        }}
      />
    </div>
  )
}
