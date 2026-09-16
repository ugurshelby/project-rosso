'use client'

import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { SPRING_REVEAL, SPRING_UI } from '@/lib/motion/apple-spring'
import styles from './playlist-action-overlay.module.css'

export type PlaylistActionState = 'success' | 'error' | null

/**
 * Playlist oluşturma / Spotify'a ekleme sonucu — kısa, tam ekran animasyonlu
 * onay (Efendim, 2026-09-16: "created veya failed olmak üzere iki animasyon
 * tipi ekrana gelmeli"). Başarıda çağıran taraf kısa bir gecikmeyle detay
 * sayfasına yönlendirir; overlay kendi kendine ne zaman kapanacağını bilmez,
 * bu yüzden yönlendirme/timeout mantığı çağıran component'te kalır — bu
 * bileşen yalnız görsel geri bildirimdir.
 */
export function PlaylistActionOverlay({
  state,
  successLabel,
  errorLabel,
}: {
  state: PlaylistActionState
  successLabel: string
  errorLabel: string
}) {
  return (
    <AnimatePresence>
      {state && (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={SPRING_UI}
          role="status"
          aria-live="polite"
        >
          <motion.div
            className={`${styles.card} ${state === 'error' ? styles.cardError : styles.cardSuccess}`}
            initial={{ scale: 0.85, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={SPRING_REVEAL}
          >
            <motion.div
              className={styles.iconWrap}
              initial={{ scale: 0, rotate: state === 'error' ? -20 : 0 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ ...SPRING_REVEAL, delay: 0.08 }}
            >
              {state === 'success' ? (
                <Check size={30} strokeWidth={2.75} aria-hidden />
              ) : (
                <X size={30} strokeWidth={2.75} aria-hidden />
              )}
            </motion.div>
            <p className={styles.label}>{state === 'success' ? successLabel : errorLabel}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
