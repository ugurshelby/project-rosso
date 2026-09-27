import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { getPhaseState } from '@/lib/phase/read'
import { PhaseLocked } from '@/components/phase/phase-locked'
import { PageHeader } from '@/components/ui/page-header'
import {
  getLikedSongsPage,
  getDiscoveryBucket,
  getDiscoveryCounts,
} from '@/lib/library/liked-songs'
import { LikedSongsView, type LikedView } from '@/components/playlists/liked-songs-view'
import { getT } from '@/lib/i18n/server'

export const metadata: Metadata = {
  title: 'Liked songs',
}

/**
 * "Beğenilen Şarkılar" sanal listesi (2026-08-04).
 *
 * Eskiden ayrı bir `/kitapligim` sayfasıydı. Efendim'in kararıyla playlist
 * ailesine katıldı: kullanıcı için bu da bir liste — ayrı bir sayfa olması
 * onu üründe olmadığı kadar özel gösteriyordu.
 *
 * ⚠ Rota `/playlists/liked` — `[id]`'nin ÖNÜNDE eşleşir (Next.js statik
 * segmenti dinamiğe tercih eder). `[id]` ayrıca `isUuid` kontrolü yaptığı
 * için "liked" oraya düşse bile 404 olurdu; çakışma yok.
 *
 * Faz 4 — `liked_songs_events` Account Data ZIP'inden gelir. Kilitliyken boş
 * liste değil açıklama gösterilir.
 */

const PAGE_SIZE = 50

interface PageProps {
  searchParams: Promise<{ liste?: string; sayfa?: string }>
}

function parseView(raw: string | undefined): LikedView {
  return raw === 'overlooked' || raw === 'nostalgia' ? raw : 'liked'
}

export default async function LikedSongsPage({ searchParams }: PageProps) {
  const user = await requireAuth()
  const [phase, params, { t }] = await Promise.all([
    getPhaseState(user.id),
    searchParams,
    getT(),
  ])

  if (!phase.capabilities.canSeeLikedSongs) {
    return (
      <>
        <PageHeader
          title={t('playlists.likedView.title')}
          subtitle={t('playlists.likedView.lockedSubtitle')}
        />
        <PhaseLocked
          title={t('playlists.likedView.title')}
          requiredPhase={4}
          currentPhase={phase.phase}
          partialPhase4={phase.partialPhase4}
        />
      </>
    )
  }

  const view = parseView(params.liste)
  // `?sayfa=` elle yazılabilir — negatif/NaN değerleri sıfıra çek.
  const page = Math.max(0, Number.parseInt(params.sayfa ?? '0', 10) || 0)
  const offset = page * PAGE_SIZE

  const [counts, data, likedHead] = await Promise.all([
    getDiscoveryCounts(user.id),
    view === 'liked'
      ? getLikedSongsPage(user.id, { limit: PAGE_SIZE, offset })
      : getDiscoveryBucket(user.id, view, { limit: PAGE_SIZE, offset }),
    // Hero'daki toplam her görünümde "beğenilen" sayısını gösterir — başka
    // sekmedeyken hero'nun sayısı değişseydi liste kimliğini yitirirdi.
    view === 'liked'
      ? Promise.resolve(null)
      : getLikedSongsPage(user.id, { limit: 1, offset: 0 }),
  ])

  const likedTotal = view === 'liked' ? data.total : likedHead?.total ?? 0

  return (
    <LikedSongsView
      activeView={view}
      page={page}
      pageSize={PAGE_SIZE}
      items={data.items}
      total={data.total}
      counts={{ overlooked: counts.overlooked, nostalgia: counts.nostalgia }}
      likedTotal={likedTotal}
    />
  )
}
