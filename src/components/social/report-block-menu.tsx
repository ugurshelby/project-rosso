'use client'

import { useState, useTransition } from 'react'
import { Shield, Flag, Check } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { blockUser, reportTarget } from '@/lib/social/moderation-actions'
import { REPORT_CATEGORIES, type ReportTargetType } from '@/lib/social/moderation-constants'
import styles from './report-block-menu.module.css'

interface ReportBlockMenuProps {
  /** Engellenecek/raporlanacak kullanıcının id'si (block her zaman kullanıcıya). */
  targetUserId: string
  /** Rapor yüzeyi — profil/yorum/mesaj. Rapor hedef id'si aşağıda. */
  targetType: ReportTargetType
  /** Rapor edilen nesnenin id'si (profilde targetUserId ile aynı olabilir). */
  reportTargetId?: string
  /** Görünen ad (onay metinlerinde). */
  targetName: string
  /** Engelleme başarılı olunca (liste yenileme vb.). */
  onBlocked?: () => void
}

type DialogMode = 'menu' | 'block' | 'report'

/**
 * FAZ SOCIAL S6 — Yeniden kullanılabilir engelle/bildir aksiyonu.
 * Profil/mesaj/yorum yüzeylerinden çağrılır. Erişilebilir modal (native <dialog>:
 * focus trap + Esc). prefers-reduced-motion Modal/Button içinde ele alınır.
 */
export function ReportBlockMenu({
  targetUserId,
  targetType,
  reportTargetId,
  targetName,
  onBlocked,
}: ReportBlockMenuProps) {
  const { toast } = useToast()
  const [mode, setMode] = useState<DialogMode>('menu')
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<string>('')
  const [detail, setDetail] = useState('')
  const [pending, startTransition] = useTransition()

  const reportId = reportTargetId ?? targetUserId

  function close() {
    setOpen(false)
    // Kapanış animasyonu sonrası mod/alanları sıfırla.
    setTimeout(() => {
      setMode('menu')
      setCategory('')
      setDetail('')
    }, 200)
  }

  function handleBlock() {
    startTransition(async () => {
      const res = await blockUser(targetUserId)
      if (res.ok) {
        toast('success', `${targetName} engellendi.`)
        close()
        onBlocked?.()
      } else {
        toast('error', res.error)
      }
    })
  }

  function handleReport() {
    if (!category) {
      toast('error', 'Bir kategori seç.')
      return
    }
    startTransition(async () => {
      const res = await reportTarget({
        type: targetType,
        targetId: reportId,
        category,
        detail: detail.trim() || undefined,
      })
      if (res.ok) {
        toast('success', 'Raporun alındı. İncelenecek.')
        close()
      } else {
        toast('error', res.error)
      }
    })
  }

  const modalTitle =
    mode === 'block'
      ? 'Kullanıcıyı engelle'
      : mode === 'report'
        ? 'Bildir'
        : 'Seçenekler'

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setMode('menu')
          setOpen(true)
        }}
        aria-label={`${targetName} için engelle veya bildir`}
      >
        <Shield size={16} strokeWidth={1.5} aria-hidden />
        Engelle / Bildir
      </Button>

      <Modal open={open} onClose={close} title={modalTitle}>
        {mode === 'menu' && (
          <div className={styles.menu}>
            <button
              type="button"
              className={styles.menuItem}
              onClick={() => setMode('report')}
            >
              <Flag size={18} strokeWidth={1.5} aria-hidden />
              <span className={styles.menuItemBody}>
                <span className={styles.menuItemTitle}>Bildir</span>
                <span className={styles.menuItemDesc}>
                  Kural ihlali için ekibe ilet.
                </span>
              </span>
            </button>
            <button
              type="button"
              className={`${styles.menuItem} ${styles.menuItemDanger}`}
              onClick={() => setMode('block')}
            >
              <Shield size={18} strokeWidth={1.5} aria-hidden />
              <span className={styles.menuItemBody}>
                <span className={styles.menuItemTitle}>Engelle</span>
                <span className={styles.menuItemDesc}>
                  Karşılıklı takipler kaldırılır.
                </span>
              </span>
            </button>
          </div>
        )}

        {mode === 'block' && (
          <div className={styles.confirm}>
            <p className={styles.confirmText}>
              <strong>{targetName}</strong> kişisini engellemek istediğine emin
              misin? Aranızdaki takipler karşılıklı kaldırılır ve bu işlem geri
              alınsa bile eski takipler geri gelmez.
            </p>
            <div className={styles.actions}>
              <Button variant="ghost" onClick={() => setMode('menu')} disabled={pending}>
                Vazgeç
              </Button>
              <Button variant="danger" onClick={handleBlock} loading={pending}>
                Engelle
              </Button>
            </div>
          </div>
        )}

        {mode === 'report' && (
          <div className={styles.report}>
            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Sebep</legend>
              <div className={styles.categories} role="radiogroup" aria-label="Rapor sebebi">
                {REPORT_CATEGORIES.map((c) => {
                  const active = category === c.value
                  return (
                    <button
                      key={c.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`${styles.category} ${active ? styles.categoryActive : ''}`}
                      onClick={() => setCategory(c.value)}
                    >
                      {active && <Check size={14} strokeWidth={2} aria-hidden />}
                      {c.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <label className={styles.detailLabel} htmlFor="report-detail">
              Ek ayrıntı <span className={styles.optional}>(isteğe bağlı)</span>
            </label>
            <textarea
              id="report-detail"
              className={styles.detail}
              value={detail}
              maxLength={1000}
              rows={3}
              placeholder="Ne olduğunu kısaca yazabilirsin."
              onChange={(e) => setDetail(e.target.value)}
            />

            <div className={styles.actions}>
              <Button variant="ghost" onClick={() => setMode('menu')} disabled={pending}>
                Geri
              </Button>
              <Button
                variant="primary"
                onClick={handleReport}
                loading={pending}
                disabled={!category}
              >
                Gönder
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
