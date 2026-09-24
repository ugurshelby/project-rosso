'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Star, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { PhotoCropModal } from '@/components/social/photo-crop-modal'
import {
  uploadProfilePhoto, deleteProfilePhoto, setMainPhoto, reorderProfilePhotos,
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

  /**
   * FAZ GÖRÜNMEYEN-KAHRAMANLAR — sıralama (Efendim: "fotoğrafın yerini
   * değiştirme"). Yerel kopya tutulur ki ok'a basınca sıra ANINDA
   * değişsin; sunucu arkada yazar (iyimser UI, sohbet gönderimiyle aynı
   * prensip — §1 "kill latency").
   *
   * ⚠ HTML5 drag-and-drop KULLANILMADI: dokunmatikte `dragstart`
   * çalışmaz (mobilde tamamen ölü olurdu) ve klavyeyle erişilemez.
   * Ok butonları her girdi yönteminde çalışır ve ekran okuyucuya
   * anlamlı gelir. Projede aynı desen zaten var:
   * `playlists/track-reorder-buttons.tsx`.
   *
   * ⚠ ÖLÇÜLDÜ — sıranın GERÇEK etkisi sınırlı: galeri sorgusu
   * (`profile.ts` §243) `is_main DESC, position ASC` ile okuyor, yani
   * **ana fotoğraf her zaman ilk sırada** görünür; `position` yalnız
   * KALAN fotoğrafların kendi aralarındaki sırasını belirler. Bu
   * kasıtlı bir ürün kararıdır (ana fotoğraf keşfet kartlarında da
   * kullanılıyor), ama kullanıcıya yanlış söz vermemek için sıralama
   * ipucu metni bunu açıkça yazar.
   */
  const [order, setOrder] = useState<ProfilePhoto[]>(photos)

  /* Sunucudan yeni liste gelince (yükleme/silme sonrası) yerel sırayı tazele.
     ⚠ `useEffect` ile YAPILMAZ — lint kuralı haklı olarak uyarıyor:
     effect içinde senkron `setState` bir kare fazladan render tetikler ve
     kullanıcı bir an ESKİ sırayı görür. React'in "prop değişince state'i
     sıfırla" için önerdiği desen, render sırasında karşılaştırıp doğrudan
     güncellemektir (bu, aynı render'da yeniden çalışır; ekstra kare yok).
     Kaynak: react.dev "You Might Not Need an Effect" — adjusting state
     when a prop changes. */
  const [syncedPhotos, setSyncedPhotos] = useState(photos)
  if (photos !== syncedPhotos) {
    setSyncedPhotos(photos)
    setOrder(photos)
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= order.length) return

    const next = [...order]
    const [item] = next.splice(index, 1)
    if (!item) return
    next.splice(target, 0, item)
    setOrder(next)

    setError(null)
    startTransition(async () => {
      const res = await reorderProfilePhotos(next.map((p) => p.id))
      if (!res.ok) {
        setOrder(photos) // başarısız → sunucudaki gerçek sıraya dön
        setError(res.error)
        return
      }
      router.refresh()
    })
  }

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
      <Modal open={open} onClose={onClose} title="Your photos">
        <div className={styles.body}>
          <p className={styles.hint}>
            En fazla {MAX_PHOTOS} fotoğraf. Ana fotoğraf profilinde her zaman ilk
            sırada görünür; okları kullanarak diğerlerinin sırasını
            değiştirebilirsin.
          </p>

          <ul className={styles.grid}>
            {order.map((p, i) => (
              <li key={p.id} className={styles.slot}>
                <div className={styles.tile}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" className={styles.img} draggable={false} />

                  {p.isMain && <span className={styles.mainBadge}>Ana Fotoğraf</span>}

                  {/* Sıra göstergesi — kaçıncı sırada olduğunu söyler */}
                  <span className={styles.orderBadge} aria-hidden>{i + 1}</span>
                </div>

                {/* Resmin altındaki bağımsız mikro cam kontrol barı */}
                <div className={styles.slotControls}>
                  {order.length > 1 && (
                    <button
                      type="button"
                      className={styles.controlBtn}
                      disabled={busy || i === 0}
                      onClick={() => move(i, -1)}
                      aria-label={`${i + 1}. fotoğrafı öne al`}
                      title="Sola kaydır"
                    >
                      <ChevronLeft size={15} strokeWidth={2} />
                    </button>
                  )}

                  {!p.isMain && (
                    <button
                      type="button"
                      className={styles.controlBtn}
                      disabled={busy}
                      onClick={() => makeMain(p.id)}
                      aria-label="Make main photo"
                      title="Ana fotoğraf yap"
                    >
                      <Star size={14} strokeWidth={1.75} />
                    </button>
                  )}

                  <button
                    type="button"
                    className={`${styles.controlBtn} ${styles.controlBtnDanger}`}
                    disabled={busy}
                    onClick={() => remove(p.id)}
                    aria-label="Delete photo"
                    title="Fotoğrafı sil"
                  >
                    <Trash2 size={14} strokeWidth={1.75} />
                  </button>

                  {order.length > 1 && (
                    <button
                      type="button"
                      className={styles.controlBtn}
                      disabled={busy || i === order.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`${i + 1}. fotoğrafı geri al`}
                      title="Sağa kaydır"
                    >
                      <ChevronRight size={15} strokeWidth={2} />
                    </button>
                  )}
                </div>
              </li>
            ))}

            {!full && (
              <li className={styles.slot}>
                <button type="button" className={styles.addTile} disabled={busy}
                  onClick={() => inputRef.current?.click()}>
                  {busy
                    ? <Loader2 size={22} strokeWidth={1.5} className={styles.spin} aria-hidden />
                    : <ImagePlus size={22} strokeWidth={1.5} aria-hidden />}
                  <span className={styles.addLabel}>{busy ? 'Loading…' : 'Add photo'}</span>
                </button>
              </li>
            )}
          </ul>

          {error && <p className={styles.error} role="alert">{error}</p>}
        </div>
      </Modal>

      <input name="profilePhoto"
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
