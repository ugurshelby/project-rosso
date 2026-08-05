'use client'

import { useMemo, useState, useTransition } from 'react'
import { Shield, Flag, Check } from 'lucide-react'
import { ActionMenu } from '@/components/ui/action-menu/action-menu'
import type { MenuAction } from '@/components/ui/action-menu/types'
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

type DialogMode = 'block' | 'report'

/**
 * FAZ SOCIAL S6 — Engelle/bildir aksiyonu.
 * İlk adım ActionMenu (popover / bottom sheet); onay ve form Modal'da kalır.
 */
export function ReportBlockMenu({
  targetUserId,
  targetType,
  reportTargetId,
  targetName,
  onBlocked,
}: ReportBlockMenuProps) {
  const { toast } = useToast()
  const [mode, setMode] = useState<DialogMode | null>(null)
  const [category, setCategory] = useState<string>('')
  const [detail, setDetail] = useState('')
  const [pending, startTransition] = useTransition()

  const reportId = reportTargetId ?? targetUserId

  function closeModal() {
    setMode(null)
    setTimeout(() => {
      setCategory('')
      setDetail('')
    }, 200)
  }

  function handleBlock() {
    startTransition(async () => {
      const res = await blockUser(targetUserId)
      if (res.ok) {
        toast('success', `${targetName} engellendi.`)
        closeModal()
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
        closeModal()
      } else {
        toast('error', res.error)
      }
    })
  }

  const menuActions = useMemo<MenuAction[]>(
    () => [
      {
        id: 'report',
        label: 'Bildir',
        description: 'Kural ihlali için ekibe ilet.',
        icon: <Flag size={18} strokeWidth={1.5} aria-hidden />,
        onSelect: () => setMode('report'),
      },
      {
        id: 'block',
        label: 'Engelle',
        description: 'Karşılıklı takipler kaldırılır.',
        icon: <Shield size={18} strokeWidth={1.5} aria-hidden />,
        destructive: true,
        onSelect: () => setMode('block'),
      },
    ],
    [],
  )

  const modalTitle = mode === 'block' ? 'Kullanıcıyı engelle' : 'Bildir'

  return (
    <>
      <ActionMenu
        actions={menuActions}
        triggerLabel={`${targetName} için engelle veya bildir`}
        sheetTitle="Seçenekler"
      >
        {({ ref, onClick, longPressHandlers, ...aria }) => (
          <Button
            ref={ref}
            variant="secondary"
            size="sm"
            onClick={onClick}
            {...longPressHandlers}
            {...aria}
          >
            <Shield size={16} strokeWidth={1.5} aria-hidden />
            Engelle / Bildir
          </Button>
        )}
      </ActionMenu>

      <Modal open={mode !== null} onClose={closeModal} title={modalTitle}>
        {mode === 'block' && (
          <div className={styles.confirm}>
            <p className={styles.confirmText}>
              <strong>{targetName}</strong> kişisini engellemek istediğine emin
              misin? Aranızdaki takipler karşılıklı kaldırılır ve bu işlem geri
              alınsa bile eski takipler geri gelmez.
            </p>
            <div className={styles.actions}>
              <Button variant="ghost" onClick={closeModal} disabled={pending}>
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
              <Button variant="ghost" onClick={closeModal} disabled={pending}>
                Vazgeç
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
