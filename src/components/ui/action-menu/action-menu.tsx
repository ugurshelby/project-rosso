'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontal } from 'lucide-react'
import { useFinePointer } from '@/lib/hooks/use-fine-pointer'
import { useLongPress } from '@/lib/hooks/use-long-press'
import { computeMenuPlacement } from './placement'
import { BottomSheet, MenuItems } from './menu-items'
import type { ActionMenuTriggerProps, MenuAction } from './types'
import styles from './action-menu.module.css'

export type ActionMenuProps = {
  actions: MenuAction[]
  triggerLabel: string
  sheetTitle?: string
  enableLongPress?: boolean
  className?: string
  children?: (props: ActionMenuTriggerProps) => React.ReactNode
}

/**
 * Tek `MenuAction[]` kaynağı — masaüstünde collision-aware popover,
 * dokunmatikte bottom sheet. context-menu-rehberi.md
 */
export function ActionMenu({
  actions,
  triggerLabel,
  sheetTitle,
  enableLongPress = false,
  className,
  children,
}: ActionMenuProps) {
  const finePointer = useFinePointer()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const [placement, setPlacement] = useState({ top: 0, left: 0, maxHeight: 320 })

  useEffect(() => setMounted(true), [])

  const close = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus()
  }, [])

  const openMenu = useCallback(() => setOpen(true), [])

  const longPressHandlers = useLongPress({
    enabled: enableLongPress && !finePointer,
    onLongPress: openMenu,
  })

  const updatePlacement = useCallback(() => {
    if (!triggerRef.current || !panelRef.current) return
    const triggerRect = triggerRef.current.getBoundingClientRect()
    const panelRect = panelRef.current.getBoundingClientRect()
    setPlacement(
      computeMenuPlacement(
        triggerRect,
        panelRect.width || 220,
        panelRect.height || Math.min(actions.length * 44, 280),
      ),
    )
  }, [actions.length])

  useLayoutEffect(() => {
    if (!open || !finePointer) return
    updatePlacement()
  }, [open, finePointer, updatePlacement, actions])

  useEffect(() => {
    if (!open || !finePointer) return
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('scroll', updatePlacement, true)
    return () => {
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('scroll', updatePlacement, true)
    }
  }, [open, finePointer, updatePlacement])

  useEffect(() => {
    if (!open || !finePointer) return

    function onPointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target)) return
      if (triggerRef.current?.contains(target)) return
      close()
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, finePointer, close])

  const handleTriggerClick = () => {
    if (finePointer) setOpen((value) => !value)
    else setOpen(true)
  }

  const handleSelect = (action: MenuAction) => {
    if (action.kind === 'meta' || action.disabled) return
    close()
    action.onSelect?.()
  }

  const triggerProps: ActionMenuTriggerProps = {
    ref: triggerRef,
    onClick: handleTriggerClick,
    'aria-expanded': open,
    'aria-haspopup': 'menu',
    'aria-controls': open && finePointer ? menuId : undefined,
    'aria-label': triggerLabel,
    longPressHandlers,
  }

  const popover =
    open && finePointer && mounted
      ? createPortal(
          <div
            ref={panelRef}
            id={menuId}
            className={styles.panel}
            style={{
              top: placement.top,
              left: placement.left,
              maxHeight: placement.maxHeight,
            }}
          >
            <MenuItems actions={actions} onSelect={handleSelect} onClose={close} />
          </div>,
          document.body,
        )
      : null

  return (
    <div className={[styles.wrap, className].filter(Boolean).join(' ')}>
      {children ? (
        children(triggerProps)
      ) : (
        <button
          type="button"
          ref={triggerRef}
          className={styles.trigger}
          onClick={handleTriggerClick}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={open && finePointer ? menuId : undefined}
          aria-label={triggerLabel}
          {...longPressHandlers}
        >
          <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden />
        </button>
      )}

      {popover}

      {!finePointer && (
        <BottomSheet open={open} onClose={close} title={sheetTitle ?? triggerLabel}>
          <MenuItems actions={actions} onSelect={handleSelect} onClose={close} variant="sheet" />
        </BottomSheet>
      )}
    </div>
  )
}
