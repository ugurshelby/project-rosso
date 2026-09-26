'use client'

import { useRef, useState, useTransition } from 'react'
import { Pencil } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import inputStyles from '@/components/ui/input.module.css'
import styles from './playlist-detail.module.css'

const NAME_MAX = 100
const DESCRIPTION_MAX = 300

interface PlaylistEditModalProps {
  open: boolean
  onClose: () => void
  playlistId: string
  initialName: string
  initialDescription: string | null
  /** Mevcut kapak — Spotify düzenleme penceresi gibi solda büyük gösterilir. */
  coverUrl?: string | null
}

/**
 * Playlist ad/açıklama/kapak düzenleme — hero'daki "..." menüsünün gerçek
 * eylemi (Efendim, 2026-08-11: eskiden hayalet bir senkron paneline
 * bağlıydı). İkisi ayrı Spotify çağrısı olduğu için ayrı ayrı kaydedilir:
 * kapak seçilir seçilmez hemen yüklenir (dosya seçici anlık geri bildirim
 * ister), ad/açıklama "Kaydet" ile teker teker gönderilir.
 */
export function PlaylistEditModal({
  open,
  onClose,
  playlistId,
  initialName,
  initialDescription,
  coverUrl = null,
}: PlaylistEditModalProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription ?? '')
  const [hata, setHata] = useState<string | null>(null)
  const [coverHata, setCoverHata] = useState<string | null>(null)
  const [coverYukleniyor, setCoverYukleniyor] = useState(false)
  const [saving, startSaving] = useTransition()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const nameInvalid = name.trim().length === 0 || name.length > NAME_MAX
  const descriptionInvalid = description.length > DESCRIPTION_MAX

  function handleSave() {
    if (nameInvalid || descriptionInvalid) return
    setHata(null)
    startSaving(async () => {
      try {
        const res = await fetch(`/api/playlists/${playlistId}/details`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), description: description.trim() }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => null)
          setHata(data?.error ?? 'Kaydedilemedi.')
          return
        }
        router.refresh()
        onClose()
      } catch {
        setHata('Connection error — try again.')
      }
    })
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCoverHata(null)
    setCoverYukleniyor(true)
    try {
      const formData = new FormData()
      formData.append('cover', file)
      const res = await fetch(`/api/playlists/${playlistId}/cover`, {
        method: 'PUT',
        body: formData,
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setCoverHata(data?.error ?? 'Cover couldn’t be uploaded.')
        return
      }
      router.refresh()
    } catch {
      setCoverHata('Connection error — try again.')
    } finally {
      setCoverYukleniyor(false)
      // Aynı dosyayı arka arkaya seçebilmek için input'u sıfırla.
      e.target.value = ''
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit playlist">
      <div className={styles.editForm}>
        <div className={styles.editLayout}>
          <div className={styles.editCoverCol}>
            <button
              type="button"
              className={styles.editCoverTrigger}
              onClick={() => fileInputRef.current?.click()}
              disabled={coverYukleniyor}
              aria-label="Change cover image"
            >
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="" className={styles.editCoverImg} />
              ) : (
                <span className={styles.editCoverEmpty} aria-hidden />
              )}
              <span className={styles.editCoverOverlay} data-busy={coverYukleniyor ? '1' : undefined}>
                <Pencil size={36} strokeWidth={1.5} aria-hidden />
                <span>{coverYukleniyor ? 'Uploading…' : 'Choose photo'}</span>
              </span>
            </button>
            <input name="playlistCover"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className={styles.editCoverInput}
              onChange={handleCoverChange}
              disabled={coverYukleniyor}
            />
            {coverHata && (
              <p className={styles.editFieldError} role="alert">
                {coverHata}
              </p>
            )}
          </div>

          <div className={styles.editFieldsCol}>
            <div className={styles.editField}>
              <label htmlFor="playlist-edit-name" className={styles.editLabel}>
                Name
              </label>
              <Input
                id="playlist-edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                invalid={nameInvalid}
                maxLength={NAME_MAX}
                disabled={saving}
              />
            </div>

            <div className={styles.editField}>
              <label htmlFor="playlist-edit-description" className={styles.editLabel}>
                Description
              </label>
              <textarea
                id="playlist-edit-description"
                className={`${inputStyles.input} ${descriptionInvalid ? inputStyles.invalid : ''}`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={DESCRIPTION_MAX}
                rows={3}
                disabled={saving}
              />
              <span className={styles.editCharCount}>
                {description.length}/{DESCRIPTION_MAX}
              </span>
            </div>

          </div>
        </div>

        {hata && (
          <p className={styles.editFieldError} role="alert">
            {hata}
          </p>
        )}

        <div className={styles.editActions}>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving} disabled={nameInvalid || descriptionInvalid}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  )
}
