'use client'

import Link from 'next/link'
import { Bell, Settings } from 'lucide-react'
import { UserAvatar } from '@/components/user-avatar'
import { cn } from '@/lib/cn'
import styles from './dashboard-top-actions.module.css'

/**
 * Dashboard üst aksiyonları — bildirim + ayarlar.
 *
 * İki yerde kullanılır:
 *   1. `DashboardShell` üst şeridi (normal sayfalar)
 *   2. Sohbet thread header'ı (`compact`) — orada ayrı şerit dikey alan israfı
 *
 * ## Değişiklikler (Efendim kararı, 2026-08-07)
 *
 * **Date/Music mode switch KALDIRILDI.** `/discover` + `/messages` → `/social`
 * birleşmesi bottom-nav'da yer açtı; beş madde tek şeride sığdığı için iki
 * moda gerek kalmadı. İki mod aynı konumda farklı sayfa demekti — Jakob's Law
 * ve Consistency Principle'ı birden deliyordu.
 *
 * **Bildirim ikonu EKLENDİ**, ayarların soluna: *"o ikonun yanına işte
 * bildirimler ikonu da gelir, tıklayınca bildirimler paneli açılır."*
 *
 * ⚠ Panelin kendisi ve altyapısı **FAZ 9**'da. Şimdilik ikon yerini alıyor
 *   ve rozet taşıyabiliyor — Efendim'in sırası: *"önce bildirim paneli,
 *   bildirim ikonu vs onlar kendi yerini bulmalı, sonra altyapı."*
 *
 * ## Profil avatarı (2026-08-08, Efendim kararı — seçenek A)
 *
 * 🔴 KRİTİK UX BOŞLUĞU: şerit yalnız Bildirim + Ayarlar gösteriyordu.
 *    **Mobilde sidebar gizli** ve bottom nav'da profil yok → `/profile`'a
 *    ulaşmanın kolay yolu YOKTU. `nav-config.ts` niyeti *"üst şerit avatar
 *    (mobil)"* diyordu ama kodda eksikti.
 *
 * Sıra (soldan sağa): 🔔 Bildirim · ⚙ Ayarlar · 👤 **Avatar en sağda**
 * — Spotify deseni; en kişisel öğe en dışta.
 *
 * ⚠ Avatar `compact` modda da görünür (sohbet başlığı): orada da profile
 *   gitmek isteyebilir, gizlemek için sebep yok.
 */
export function DashboardTopActions({
  compact = false,
  unreadCount = 0,
  avatarUrl = null,
  displayName = 'Profil',
}: {
  compact?: boolean
  /** Sosyal etkileşim + bildirim sayacı; 0 ise rozet çizilmez. */
  unreadCount?: number
  /** Profil fotoğrafı — yoksa `UserAvatar` baş harf fallback'i çizer. */
  avatarUrl?: string | null
  /** Erişilebilir ad; baş harf fallback'i de bundan üretilir. */
  displayName?: string
}) {
  const rozet = unreadCount > 0

  return (
    <div className={cn(styles.actions, compact && styles.actionsCompact)}>
      <Link
        href="/social"
        className={styles.topAction}
        aria-label={rozet ? `Bildirimler, ${unreadCount} yeni` : 'Bildirimler'}
      >
        <Bell size={compact ? 17 : 18} strokeWidth={1.5} aria-hidden />
        {rozet && (
          <span className={styles.actionBadge} aria-hidden>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Link>

      <Link href="/settings" className={styles.topAction} aria-label="Ayarlar">
        <Settings size={compact ? 17 : 18} strokeWidth={1.5} aria-hidden />
      </Link>

      {/* Avatar EN SAĞDA (Efendim: seçenek A) — Spotify deseni. */}
      <Link
        href="/profile"
        className={cn(styles.topAction, styles.avatarAction)}
        aria-label={`Profil — ${displayName}`}
      >
        <UserAvatar
          src={avatarUrl}
          name={displayName}
          className={styles.avatar}
          initialClassName={styles.avatarInitial}
        />
      </Link>
    </div>
  )
}
