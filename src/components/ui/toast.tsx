'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { cn } from '@/lib/cn'
import styles from './toast.module.css'

export type ToastTone = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  tone: ToastTone
  message: string
}

interface ToastContextValue {
  toast: (tone: ToastTone, message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TONE_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
} as const

const TONE_ICON_CLASS = {
  success: styles.successIcon,
  error: styles.errorIcon,
  info: styles.infoIcon,
} as const

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const counter = useRef(0)

  const toast = useCallback((tone: ToastTone, message: string) => {
    const id = ++counter.current
    setItems((prev) => [...prev, { id, tone, message }])
  }, [])

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className={styles.viewport} role="region" aria-label="Bildirimler">
        {items.map((item) => (
          <ToastView key={item.id} item={item} onDone={() => remove(item.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

function ToastView({ item, onDone }: { item: ToastItem; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 4000)
    return () => clearTimeout(t)
  }, [onDone])

  const Icon = TONE_ICON[item.tone]
  return (
    <div className={cn(styles.toast, styles[item.tone])} role="status">
      <Icon size={18} className={cn(styles.icon, TONE_ICON_CLASS[item.tone])} aria-hidden />
      <span className={styles.message}>{item.message}</span>
    </div>
  )
}

/** Toast tetiklemek için hook. ToastProvider içinde kullanılmalı. */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast, ToastProvider içinde kullanılmalı.')
  return ctx
}
