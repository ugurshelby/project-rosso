'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { isAbortError } from '@/lib/fetch/is-abort-error'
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
 * Okuma istekleri AbortSignal ile iptal edilir (P7 · teknik-mimari §10).
 */
export function FollowListModal({
  open, onClose, userId, followerCount, followingCount, initialTab,
}: FollowListModalProps) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [items, setItems] = useState<FollowListItem[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const load = useCallback(async (nextTab: Tab, offset: number, signal: AbortSignal) => {
    setLoading(true)
    setError(false)
    try {
      const res = await fetch(
        `/api/profile/${userId}/follows?kind=${nextTab}&offset=${offset}`,
        { signal },
      )
      if (!res.ok) throw new Error('fetch failed')
      const data = (await res.json()) as { items: FollowListItem[]; hasMore: boolean }
      if (signal.aborted) return
      setItems((prev) => (offset === 0 ? data.items : [...prev, ...data.items]))
      setHasMore(data.hasMore)
    } catch (err) {
      if (isAbortError(err) || signal.aborted) return
      setError(true)
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!open) return

    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    // `load` veri çekmeye `setLoading(true)` ile başlar. Modal AÇILDIĞINDA
    // istek atmak tam olarak "harici sistemle senkronizasyon"dur; yükleniyor
    // durumunu ilk turda göstermek isteriz (geciktirmek boş liste flaşı yapar).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(tab, 0, ac.signal)

    return () => ac.abort()
  }, [open, tab, load])

  function switchTab(next: Tab) {
    if (next === tab) return
    setTab(next)
    setItems([])
  }

  function loadMore() {
    const ac = abortRef.current
    if (!ac || ac.signal.aborted) return
    void load(tab, items.length, ac.signal)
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
            onClick={loadMore}
          >
            Daha fazla göster
          </button>
        )}
      </div>
    </Modal>
  )
}
