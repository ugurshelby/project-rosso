'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { UserAvatar } from '@/components/user-avatar'
import type { FollowListItem } from '@/lib/social/profile'
import styles from './follow-list-modal.module.css'

type Tab = 'followers' | 'following'

interface FollowListModalProps {
  open: boolean
  onClose: () => void
  userId: string
  followerCount: number
  followingCount: number
  /** Hangi sekmeyle açılacağı — takipçi sayısına mı takip sayısına mı tıklandı. */
  initialTab: Tab
}

/**
 * Takipçi/Takip listesi — Instagram tarzı, sekmeli, tıklanınca profile gider.
 * 2026-07-17, Efendim: "takipçi sayısına tıklayınca kimse listelenmiyordu."
 *
 * `key={initialTab}` ile çağrılır (bkz. public-profile-view.tsx) — modal her
 * açılışta initialTab'a göre yeniden mount olur, bu yüzden `tab` state'i
 * effect içinde senkronize edilmez (React'in "reset state via key" deseni,
 * setState-in-effect kuralını da önler).
 */
export function FollowListModal({
  open, onClose, userId, followerCount, followingCount, initialTab,
}: FollowListModalProps) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [items, setItems] = useState<FollowListItem[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(async (nextTab: Tab, offset: number) => {
    setLoading(true)
    setError(false)
    try {
      const res = await fetch(`/api/profile/${userId}/follows?kind=${nextTab}&offset=${offset}`)
      if (!res.ok) throw new Error('fetch failed')
      const data = (await res.json()) as { items: FollowListItem[]; hasMore: boolean }
      setItems((prev) => (offset === 0 ? data.items : [...prev, ...data.items]))
      setHasMore(data.hasMore)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [userId])

  // İlk açılış: modal her zaman DOM'da (open=false'ken de) — veri yalnız
  // gerçekten açıldığında bir kez çekilir (render sırasında, effect'te değil).
  if (open && !loaded) {
    setLoaded(true)
    void load(tab, 0)
  }

  function switchTab(next: Tab) {
    if (next === tab) return
    setTab(next)
    setItems([])
    void load(next, 0)
  }

  return (
    <Modal open={open} onClose={onClose} title="Bağlantılar">
      <div className={styles.tabs} role="tablist" aria-label="Takipçi/Takip">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'followers'}
          className={`${styles.tab} ${tab === 'followers' ? styles.tabActive : ''}`}
          onClick={() => switchTab('followers')}
        >
          {followerCount.toLocaleString('tr-TR')} Takipçi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'following'}
          className={`${styles.tab} ${tab === 'following' ? styles.tabActive : ''}`}
          onClick={() => switchTab('following')}
        >
          {followingCount.toLocaleString('tr-TR')} Takip
        </button>
      </div>

      <div className={styles.list}>
        {items.map((item) => (
          <Link key={item.userId} href={`/u/${item.username}`} className={styles.row} onClick={onClose}>
            <span className={styles.avatar} aria-hidden>
              <UserAvatar
                src={item.avatarUrl}
                name={item.displayName ?? item.username}
                imgClassName={styles.avatarImg}
                initialClassName={styles.avatarInitial}
              />
            </span>
            <span className={styles.identity}>
              <span className={styles.name}>{item.displayName ?? item.username}</span>
              <span className={styles.handle}>@{item.username}</span>
            </span>
          </Link>
        ))}

        {loading && (
          <div className={styles.state}>
            <Loader2 size={18} className={styles.spinner} aria-hidden />
          </div>
        )}

        {!loading && error && (
          <p className={styles.state}>Liste yüklenemedi — tekrar dene.</p>
        )}

        {!loading && !error && items.length === 0 && (
          <p className={styles.state}>
            {tab === 'followers' ? 'Henüz takipçi yok.' : 'Henüz kimseyi takip etmiyor.'}
          </p>
        )}

        {!loading && hasMore && (
          <button
            type="button"
            className={styles.loadMore}
            onClick={() => load(tab, items.length)}
          >
            Daha fazla göster
          </button>
        )}
      </div>
    </Modal>
  )
}
