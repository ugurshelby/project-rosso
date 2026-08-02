import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { getPhaseState } from '@/lib/phase/read'
import { PhaseLocked } from '@/components/phase/phase-locked'
import { PageHeader } from '@/components/ui/page-header'
import {
  getLikedSongsPage,
  getDiscoveryBucket,
  getDiscoveryCounts,
  type DiscoveryBucket,
} from '@/lib/library/liked-songs'
import { LibraryTabs } from '@/components/library/library-tabs'

export const metadata: Metadata = {
  title: 'Kitaplığım — Rosso',
}

/**
 * A2 "Beğenilen Şarkılar" + A4 "Gözden Kaçırdıkların / Tozlu Raflar".
 * Plan: docs/plans/02-zip-verisi-urune-baglama.md → P1
 *
 * Faz 4 — `liked_songs_events` Account Data ZIP'inden gelir. Faz kilidi
 * `canSeeLikedSongs` üzerinden; kilitliyken boş liste değil açıklama gösterilir.
 *
 * Neden tek sayfa, dört sekme: dördü de aynı soruyu farklı açıdan soruyor —
 * "neyi sevdim, neyi sevdiğimi unuttum, neyi sevmeyi unuttum". Ayrı sayfalara
 * bölmek bu ilişkiyi görünmez kılardı.
 */

const TAB_SIZE = 50

type TabKey = 'liked' | DiscoveryBucket

interface PageProps {
  searchParams: Promise<{ tab?: string; sayfa?: string }>
}

function parseTab(raw: string | undefined): TabKey {
  return raw === 'overlooked' || raw === 'dusty' || raw === 'nostalgia' ? raw : 'liked'
}

export default async function KitapligimPage({ searchParams }: PageProps) {
  const user = await requireAuth()
  const [phase, params] = await Promise.all([getPhaseState(user.id), searchParams])

  if (!phase.capabilities.canSeeLikedSongs) {
    return (
      <>
        <PageHeader title="Kitaplığım" subtitle="Beğendiklerin ve gözden kaçanlar" />
        <PhaseLocked
          title="Kitaplığım"
          requiredPhase={4}
          currentPhase={phase.phase}
          partialPhase4={phase.partialPhase4}
        />
      </>
    )
  }

  const tab = parseTab(params.tab)
  // `?sayfa=` elle yazılabilir — negatif/NaN değerleri sıfıra çek.
  const page = Math.max(0, Number.parseInt(params.sayfa ?? '0', 10) || 0)
  const offset = page * TAB_SIZE

  const [counts, data] = await Promise.all([
    getDiscoveryCounts(user.id),
    tab === 'liked'
      ? getLikedSongsPage(user.id, { limit: TAB_SIZE, offset })
      : getDiscoveryBucket(user.id, tab, { limit: TAB_SIZE, offset }),
  ])

  return (
    <>
      <PageHeader title="Kitaplığım" subtitle="Beğendiklerin ve gözden kaçanlar" />
      <LibraryTabs
        activeTab={tab}
        page={page}
        pageSize={TAB_SIZE}
        items={data.items}
        total={data.total}
        counts={counts}
      />
    </>
  )
}
