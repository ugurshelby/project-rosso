import Link from 'next/link'
import { Disc3 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { LikeButton } from './like-button'
import type { DiscoveryBucket, DiscoveryTrack, LikedSong } from '@/lib/library/liked-songs'
import styles from './library-tabs.module.css'

/**
 * A2 + A4 — Kitaplık sekmeleri.
 * Otorite: docs/design/katmanlar/dashboard-design.md
 *
 * Sekme geçişi LINK ile (client state değil): sayfa numarası ve sekme URL'de
 * yaşar, kullanıcı geri tuşuyla döner ve bir sekmeyi paylaşabilir. Ayrıca
 * sayfalama sunucuda olduğu için zaten her geçiş bir istek — client state
 * eklemek iki kaynak yaratırdı.
 */

type TabKey = 'liked' | DiscoveryBucket

interface Props {
  activeTab: TabKey
  page: number
  pageSize: number
  items: Array<LikedSong | DiscoveryTrack>
  total: number
  counts: Record<DiscoveryBucket, number>
}

const TAB_META: Record<TabKey, { label: string; empty: string; hint: string }> = {
  liked: {
    label: 'Beğendiklerin',
    empty: 'Henüz beğenilen şarkın yok.',
    hint: 'Spotify’da kalp attığın her şey.',
  },
  overlooked: {
    label: 'Gözden Kaçırdıkların',
    empty: 'Gözden kaçan bir şey yok — beğenilerin dinlediklerinle örtüşüyor.',
    hint: 'Çok dinledin ama hiç beğenmedin. Belki de kalbini unuttun.',
  },
  dusty: {
    label: 'Tozlu Raflar',
    empty: 'Tozlanan bir şey yok — beğendiklerini dinliyorsun.',
    hint: 'Beğendin ama neredeyse hiç çalmadın.',
  },
  nostalgia: {
    label: 'Geçen Yıldan Kalanlar',
    empty: 'Beğendiklerinin hepsi son bir yılda çalındı.',
    hint: 'Bir yıldır dokunmadığın eski sevdiklerin.',
  },
}

function tabHref(tab: TabKey): string {
  return tab === 'liked' ? '/kitapligim' : `/kitapligim?tab=${tab}`
}

function pageHref(tab: TabKey, page: number): string {
  const base = tab === 'liked' ? '/kitapligim?' : `/kitapligim?tab=${tab}&`
  return `${base}sayfa=${page}`
}

/** "3 kez" / "hiç çalınmamış" — sayı yalnız anlamlıysa gösterilir. */
function playLabel(item: LikedSong | DiscoveryTrack): string | null {
  if (item.playCount > 0) return `${item.playCount.toLocaleString('tr-TR')} kez`
  return 'hiç çalınmamış'
}

export function LibraryTabs({ activeTab, page, pageSize, items, total, counts }: Props) {
  const meta = TAB_META[activeTab]
  const lastPage = Math.max(0, Math.ceil(total / pageSize) - 1)

  return (
    <div className={styles.wrap}>
      {/* Sekmeler — aktif olan sol kenar çizgisiyle değil, alt çizgiyle
          işaretlenir (yatay dizilim); accent yalnız aktif durumda (§3.1). */}
      <nav className={styles.tabs} aria-label="Kitaplık bölümleri">
        {(Object.keys(TAB_META) as TabKey[]).map((key) => {
          const isActive = key === activeTab
          const count = key === 'liked' ? null : counts[key]
          return (
            <Link
              key={key}
              href={tabHref(key)}
              className={`${styles.tab} ${isActive ? styles.tabActive : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              {TAB_META[key].label}
              {count != null && count > 0 && (
                <span className={styles.tabCount}>{count.toLocaleString('tr-TR')}</span>
              )}
            </Link>
          )
        })}
      </nav>

      <p className={styles.hint}>{meta.hint}</p>

      {items.length === 0 ? (
        <p className={styles.empty} role="status">
          {meta.empty}
        </p>
      ) : (
        <>
          <p className={styles.total}>
            <span className={styles.totalNum}>{total.toLocaleString('tr-TR')}</span> şarkı
          </p>

          <ol className={styles.list} start={page * pageSize + 1}>
            {items.map((item) => (
              <li key={item.trackId} className={styles.row}>
                <span className={styles.cover}>
                  <CoverArt
                    kind="track"
                    id={item.trackId}
                    size={40}
                    alt=""
                    fallbackTitle={item.title}
                    fallbackSubtitle={item.artistName}
                    fallback={<Disc3 size={16} strokeWidth={1.5} />}
                  />
                </span>
                <span className={styles.info}>
                  <Link href={`/track/${item.trackId}`} className={`${styles.title} entity-link`}>
                    {item.title}
                  </Link>
                  <span className={styles.artist}>{item.artistName}</span>
                </span>
                <span className={styles.plays}>{playLabel(item)}</span>
                {/* A5 — satırda beğeni aksiyonu (plan P1: "satırda A5 aksiyonu").
                    "Gözden Kaçırdıkların" sekmesinde henüz beğenilmemiş,
                    diğerlerinde beğenilidir — durum sekmeye göre türetilir. */}
                <LikeButton
                  spotifyTrackId={item.spotifyId}
                  initialLiked={activeTab !== 'overlooked'}
                  title={item.title}
                />
              </li>
            ))}
          </ol>

          {lastPage > 0 && (
            <nav className={styles.pager} aria-label="Sayfalar">
              {page > 0 ? (
                <Link href={pageHref(activeTab, page - 1)} className={styles.pagerBtn}>
                  ← Önceki
                </Link>
              ) : (
                <span className={`${styles.pagerBtn} ${styles.pagerDisabled}`}>← Önceki</span>
              )}
              <span className={styles.pagerInfo}>
                {page + 1} / {lastPage + 1}
              </span>
              {page < lastPage ? (
                <Link href={pageHref(activeTab, page + 1)} className={styles.pagerBtn}>
                  Sonraki →
                </Link>
              ) : (
                <span className={`${styles.pagerBtn} ${styles.pagerDisabled}`}>Sonraki →</span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  )
}
