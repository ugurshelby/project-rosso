import { IntentLink } from '@/components/ui/intent-link'
import { Disc3, Heart } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { LikeButton } from '@/components/library/like-button'
import { RefreshLikedButton } from './refresh-liked-button'
import type { DiscoveryTrack, LikedSong } from '@/lib/library/liked-songs'
import styles from '@/components/library/library-tabs.module.css'
import heroStyles from './liked-songs-hero.module.css'

/**
 * "Beğenilen Şarkılar" — playlist listesindeki diğer listeler gibi görünen,
 * ama gerçek bir playlist olmayan sanal liste (2026-08-04, Efendim kararı:
 * `/kitapligim` kaldırıldı, içeriği buraya taşındı).
 *
 * Üç görünüm, tek sayfa — üçü de aynı soruyu farklı açıdan sorar:
 * "neyi sevdim, neyi sevmeyi unuttum, neyi sevdiğimi unuttum".
 *
 *   · Beğenilenler  — Spotify'da kalp attıkların
 *   · Gözden Kaçanlar — çok dinledin ama beğenmedin → beğeni butonu VAR
 *   · Tozlu Raflar  — beğendin ama ≥1 yıldır çalmadın → beğeni butonu YOK
 *
 * ⚠ Beğeni butonu neden yalnız ilk ikisinde: Tozlu Raflar zaten beğenilmiş
 * şarkılardır; oradaki kalp yalnızca "beğeniden çıkar" işe yarardı. Amaç
 * hatırlatmak, beğeniyi geri almaya davet etmek değil (Efendim: "sadece
 * gösterilir kullanıcı hatırlar diye").
 *
 * Görünüm geçişi LINK ile (client state değil): sekme ve sayfa numarası URL'de
 * yaşar → geri tuşu çalışır, bir görünüm paylaşılabilir. Sayfalama zaten
 * sunucuda olduğu için her geçiş bir istek; client state ikinci bir kaynak
 * yaratırdı.
 */

/**
 * ⚠ "Tozlu Raflar" DB'de `nostalgia` kovasıdır, `dusty` DEĞİL.
 * Efendim'in tarifi: "beğenmesine rağmen bir yıl veya daha uzun süredir hiç
 * dinlemediği şarkılar" → bu `nostalgia` (son çalma > 365 gün).
 * `dusty` ise "≤2 kez çalınmış" demek — farklı soru, burada kullanılmıyor.
 */
export type LikedView = 'liked' | 'overlooked' | 'nostalgia'

interface Props {
  activeView: LikedView
  page: number
  pageSize: number
  items: Array<LikedSong | DiscoveryTrack>
  total: number
  counts: Record<'overlooked' | 'nostalgia', number>
  likedTotal: number
}

const VIEW_META: Record<LikedView, { label: string; empty: string; hint: string }> = {
  liked: {
    label: 'Liked',
    empty: 'You don’t have liked songs yet.',
    hint: 'Everything you hearted on Spotify.',
  },
  overlooked: {
    label: 'Overlooked',
    empty: 'Nothing overlooked — your likes match what you play.',
    hint: 'You played these a lot but never liked them. Tap the heart to add them.',
  },
  nostalgia: {
    label: 'Dusty shelves',
    empty: 'Nothing gathering dust — everything you liked played in the last year.',
    hint: 'You liked these, but haven’t played them in over a year.',
  },
}

const VIEW_ORDER: LikedView[] = ['liked', 'overlooked', 'nostalgia']

function viewHref(view: LikedView): string {
  return view === 'liked' ? '/playlists/liked' : `/playlists/liked?liste=${view}`
}

function pageHref(view: LikedView, page: number): string {
  const base = view === 'liked' ? '/playlists/liked?' : `/playlists/liked?liste=${view}&`
  return `${base}sayfa=${page}`
}

/** "3 kez" / "hiç çalınmamış" — sayı yalnız anlamlıysa gösterilir. */
function playLabel(item: LikedSong | DiscoveryTrack): string {
  if (item.playCount > 0) return `${item.playCount.toLocaleString('en-US')} plays`
  return 'never played'
}

export function LikedSongsView({
  activeView,
  page,
  pageSize,
  items,
  total,
  counts,
  likedTotal,
}: Props) {
  const meta = VIEW_META[activeView]
  const lastPage = Math.max(0, Math.ceil(total / pageSize) - 1)

  return (
    <>
      {/* Sade hero — gerçek playlist hero'sunun senkron/dış-bağlantı aksiyonları
          burada anlamsız (bu liste Spotify'da tek bir playlist değil). */}
      <header className={heroStyles.hero}>
        <div className={heroStyles.cover} aria-hidden>
          <Heart size={40} strokeWidth={1.5} fill="currentColor" />
        </div>
        <div className={heroStyles.info}>
          <span className={heroStyles.eyebrow}>Playlist</span>
          <h1 className={heroStyles.title}>Liked songs</h1>
          <p className={heroStyles.meta}>
            {likedTotal.toLocaleString('en-US')} tracks · Spotify
          </p>
          {/* Beğeniler ZIP'ten geldi (fotoğraf, canlı akış değil). Bu düğme
              Spotify'daki gerçekle farkı kapatır — sayının neden tutmadığını
              kullanıcı sormadan çözebilsin. */}
          <RefreshLikedButton />
        </div>
      </header>

      <div className={styles.wrap}>
        <nav className={styles.tabs} aria-label="List view">
          {VIEW_ORDER.map((key) => {
            const isActive = key === activeView
            const count = key === 'liked' ? null : counts[key]
            return (
              <IntentLink
                key={key}
                href={viewHref(key)}
                className={`${styles.tab} ${isActive ? styles.tabActive : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {VIEW_META[key].label}
                {count != null && count > 0 && (
                  <span className={styles.tabCount}>{count.toLocaleString('en-US')}</span>
                )}
              </IntentLink>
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
              <span className={styles.totalNum}>{total.toLocaleString('en-US')}</span> tracks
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
                    <IntentLink href={`/track/${item.trackId}`} className={`${styles.title} entity-link`}>
                      {item.title}
                    </IntentLink>
                    <span className={styles.artist}>{item.artistName}</span>
                  </span>
                  <span className={styles.plays}>{playLabel(item)}</span>
                  {/* Tozlu Raflar'da kalp YOK — orada tek işlevi "beğeniden çıkar"
                      olurdu; bu görünümün amacı hatırlatmak. */}
                  {activeView === 'nostalgia' ? (
                    <span aria-hidden />
                  ) : (
                    <LikeButton
                      spotifyTrackId={item.spotifyId}
                      initialLiked={activeView === 'liked'}
                      title={item.title}
                    />
                  )}
                </li>
              ))}
            </ol>

            {lastPage > 0 && (
              <nav className={styles.pager} aria-label="Pages">
                {page > 0 ? (
                  <IntentLink href={pageHref(activeView, page - 1)} className={styles.pagerBtn}>
                    ← Previous
                  </IntentLink>
                ) : (
                  <span className={`${styles.pagerBtn} ${styles.pagerDisabled}`}>← Previous</span>
                )}
                <span className={styles.pagerInfo}>
                  {page + 1} / {lastPage + 1}
                </span>
                {page < lastPage ? (
                  <IntentLink href={pageHref(activeView, page + 1)} className={styles.pagerBtn}>
                    Next →
                  </IntentLink>
                ) : (
                  <span className={`${styles.pagerBtn} ${styles.pagerDisabled}`}>Next →</span>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </>
  )
}
