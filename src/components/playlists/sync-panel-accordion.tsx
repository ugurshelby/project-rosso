'use client'

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react'
import { cn } from '@/lib/cn'
import styles from './playlist-detail.module.css'

interface SyncPanelContextValue {
  openPanel: () => void
  detailsRef: RefObject<HTMLDetailsElement | null>
}

const SyncPanelContext = createContext<SyncPanelContextValue | null>(null)

function useSyncPanel(): SyncPanelContextValue {
  const ctx = useContext(SyncPanelContext)
  if (!ctx) {
    throw new Error('Sync panel bileşenleri SyncPanelRoot içinde kullanılmalı')
  }
  return ctx
}

export function SyncPanelRoot({ children }: { children: ReactNode }) {
  const detailsRef = useRef<HTMLDetailsElement>(null)

  const openPanel = useCallback(() => {
    const el = detailsRef.current
    if (!el) return
    el.open = true
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [])

  return (
    <SyncPanelContext.Provider value={{ openPanel, detailsRef }}>
      {children}
    </SyncPanelContext.Provider>
  )
}

interface SyncSummaryTriggerProps {
  syncEnabled: boolean
}

export function SyncSummaryTrigger({ syncEnabled }: SyncSummaryTriggerProps) {
  const { openPanel } = useSyncPanel()

  return (
    <div className={styles.heroSyncSummary}>
      <span
        className={cn(
          styles.syncStatusBadge,
          syncEnabled ? styles.syncStatusActive : styles.syncStatusInactive,
        )}
      >
        {syncEnabled ? 'Senkron aktif' : 'Senkron pasif'}
      </span>
      <button
        type="button"
        className={styles.syncPanelTrigger}
        onClick={openPanel}
        aria-controls="playlist-sync-panel"
      >
        Senkronizasyon ayarları
      </button>
    </div>
  )
}

interface SyncPanelAccordionProps {
  children: ReactNode
}

export function SyncPanelAccordion({ children }: SyncPanelAccordionProps) {
  const { detailsRef } = useSyncPanel()

  return (
    <details
      ref={detailsRef}
      id="playlist-sync-panel"
      className={styles.syncPanel}
    >
      <summary className={styles.syncPanelSummary}>Senkronizasyon</summary>
      <div className={styles.syncPanelBody}>{children}</div>
    </details>
  )
}
