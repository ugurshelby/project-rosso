'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { PhotoCropModal } from '@/components/social/photo-crop-modal'
import {
  uploadProfilePhoto, deleteProfilePhoto, setMainPhoto,
} from '@/lib/social/onboarding'
import type { ProfilePhoto } from '@/lib/social/profile'
import styles from './photo-manager-modal.module.css'

/**
 * Profil fotoğrafı yönetimi — kalem ikonundan açılır.
 * Ekle (kırp/döndür editöründen geçerek), sil, ana fotoğrafı seç.
 * En fazla 3 fotoğraf (sunucu da doğrular).
 */
const MAX_PHOTOS = 3

export function PhotoManagerModal({
  open, photos, onClose,
}: {
  open: boolean
  photos: ProfilePhoto[]
  onClose: () => void
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const full = photos.length >= MAX_PHOTOS

  function upload(file: File) {
    setError(null)
    startTransition(async () => {
      const fd = new FormData()
      fd.append('photo', file)
      const res = await uploadProfilePhoto(fd)
      if (!res.ok) { setError(res.error); return }
      router.refresh()
    })
  }

  function remove(id: string) {
    setError(null)
    startTransition(async () => {
      const res = await deleteProfilePhoto(id)
      if (!res.ok) { setError(res.error); return }
      router.refresh()
    })
  }

  function makeMain(id: string) {
    setError(null)
    startTransition(async () => {
      const res = await setMainPhoto(id)
      if (!res.ok) { setError(res.error); return }
      router.refresh()
    })
  }

  return (
    <>
      <Modal open={open} onClose={onClose} title="Fotoğrafların">
        <div className={styles.body}>
          <p className={styles.hint}>
            En fazla {MAX_PHOTOS} fotoğraf. Ana fotoğraf profilinde ilk sırada görünür.
          </p>

          <ul className={styles.grid}>
            {photos.map((p) => (
              <li key={p.id} className={styles.tile}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className={styles.img} draggable={false} />

                {p.isMain && <span className={styles.mainBadge}>Ana</span>}

                <div className={styles.tileActions}>
                  {!p.isMain && (
                    <button type="button" className={styles.tileBtn} disabled={busy}
                      onClick={() => makeMain(p.id)} aria-label="Ana fotoğraf yap">
                      <Star size={15} strokeWidth={1.75} />
                    </button>
                  )}
                  <button type="button" className={`${styles.tileBtn} ${styles.danger}`} disabled={busy}
                    onClick={() => remove(p.id)} aria-label="Fotoğrafı sil">
                    <Trash2 size={15} strokeWidth={1.75} />
                  </button>
                </div>
              </li>
            ))}

            {!full && (
              <li>
                <button type="button" className={styles.addTile} disabled={busy}
                  onClick={() => inputRef.current?.click()}>
                  {busy
                    ? <Loader2 size={22} strokeWidth={1.5} className={styles.spin} aria-hidden />
                    : <ImagePlus size={22} strokeWidth={1.5} aria-hidden />}
                  <span className={styles.addLabel}>{busy ? 'Yükleniyor…' : 'Fotoğraf ekle'}</span>
                </button>
              </li>
            )}
          </ul>

          {error && <p className={styles.error} role="alert">{error}</p>}
        </div>
      </Modal>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-hidden="true"
        tabIndex={-1}
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) setPendingFile(file)
          e.target.value = ''
        }}
      />

      {/* Kırp/döndür → onaylanınca yükle */}
      <PhotoCropModal
        key={pendingFile ? `${pendingFile.name}:${pendingFile.lastModified}` : 'none'}
        file={pendingFile}
        busy={busy}
        onCancel={() => setPendingFile(null)}
        onConfirm={(cropped) => { setPendingFile(null); upload(cropped) }}
      />
    </>
  )
}
