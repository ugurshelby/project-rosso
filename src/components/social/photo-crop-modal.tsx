'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import { RotateCw, ZoomIn } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import styles from './photo-crop-modal.module.css'

/**
 * Profil fotoğrafı düzenleyici — her foto için kırp (1:1) + zoom + döndür.
 * Onaylanınca Canvas ile işlenmiş kare JPEG File üretir; çağıran onu yükler.
 * (Galeri kare gösterdiği için 1:1 sabit oran.)
 */

interface Props {
  file: File | null
  onCancel: () => void
  onConfirm: (cropped: File) => void
  busy?: boolean
}

const OUTPUT_SIZE = 1080 // yüklenen kare kenar uzunluğu (px)

export function PhotoCropModal({ file, onCancel, onConfirm, busy = false }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [areaPixels, setAreaPixels] = useState<Area | null>(null)
  const [working, setWorking] = useState(false)

  // Object URL doğrudan dosyadan türetilir. Çağıran taraf `key={file?.name}`
  // verdiği için dosya değişince bileşen yeniden kurulur → state kendiliğinden
  // sıfırlanır (effect içinde setState gerekmez).
  const src = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])

  // Bileşen sökülünce/URL değişince belleği serbest bırak.
  useEffect(() => {
    if (!src) return
    return () => URL.revokeObjectURL(src)
  }, [src])

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setAreaPixels(pixels)
  }, [])

  async function confirm() {
    if (!src || !areaPixels || !file) return
    setWorking(true)
    try {
      const blob = await cropToBlob(src, areaPixels, rotation)
      const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
      onConfirm(new File([blob], name, { type: 'image/jpeg' }))
    } finally {
      setWorking(false)
    }
  }

  const disabled = busy || working

  return (
    <Modal open={Boolean(file)} onClose={disabled ? () => {} : onCancel} title="Edit photo">
      <div className={styles.stage}>
        {src && (
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1}
            cropShape="rect"
            showGrid
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            onCropComplete={onCropComplete}
          />
        )}
      </div>

      <div className={styles.controls}>
        <label className={styles.control}>
          <span className={styles.controlLabel}><ZoomIn size={14} strokeWidth={1.5} /> Yakınlaştır</span>
          <input name="cropZoom"
            type="range" min={1} max={3} step={0.01} value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className={styles.range} aria-label="Zoom"
            disabled={disabled}
          />
        </label>

        <div className={styles.control}>
          <span className={styles.controlLabel}><RotateCw size={14} strokeWidth={1.5} /> Döndür</span>
          <div className={styles.rotateRow}>
            <button type="button" className={styles.rotateBtn} disabled={disabled}
              onClick={() => setRotation((r) => (r + 90) % 360)}>
              Rotate 90°
            </button>
            <input name="cropRotation"
              type="range" min={0} max={359} step={1} value={rotation}
              onChange={(e) => setRotation(Number(e.target.value))}
              className={styles.range} aria-label="Rotation angle"
              disabled={disabled}
            />
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={disabled}>Cancel</Button>
        <Button variant="primary" onClick={confirm} loading={disabled} disabled={disabled || !areaPixels}>
          Kullan
        </Button>
      </div>
    </Modal>
  )
}

/* ── Canvas: kırpma + döndürme → kare JPEG blob ── */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.addEventListener('load', () => resolve(img))
    img.addEventListener('error', reject)
    img.src = src
  })
}

async function cropToBlob(src: string, area: Area, rotation: number): Promise<Blob> {
  const image = await loadImage(src)

  // 1) Döndürülmüş tam görüntüyü ara canvas'a çiz
  const rad = (rotation * Math.PI) / 180
  const sin = Math.abs(Math.sin(rad))
  const cos = Math.abs(Math.cos(rad))
  const bw = Math.floor(image.width * cos + image.height * sin)
  const bh = Math.floor(image.width * sin + image.height * cos)

  const stage = document.createElement('canvas')
  stage.width = bw
  stage.height = bh
  const sctx = stage.getContext('2d')
  if (!sctx) throw new Error('canvas yok')
  sctx.translate(bw / 2, bh / 2)
  sctx.rotate(rad)
  sctx.drawImage(image, -image.width / 2, -image.height / 2)

  // 2) Seçili alanı kare çıktı canvas'ına ölçekleyerek çiz
  const out = document.createElement('canvas')
  out.width = OUTPUT_SIZE
  out.height = OUTPUT_SIZE
  const octx = out.getContext('2d')
  if (!octx) throw new Error('canvas yok')
  octx.imageSmoothingQuality = 'high'
  octx.drawImage(
    stage,
    area.x, area.y, area.width, area.height,
    0, 0, OUTPUT_SIZE, OUTPUT_SIZE,
  )

  return new Promise<Blob>((resolve, reject) => {
    out.toBlob((b) => (b ? resolve(b) : reject(new Error('blob üretilemedi'))), 'image/jpeg', 0.9)
  })
}
