'use client'

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, Hash, Grid2x2, Grid3x3, LayoutGrid, ListPlus, Calendar } from 'lucide-react'
import type { Period } from '@/lib/analytics/engine'
import type {
  HistorySort,
  HistoryTopTrack,
  HistoryTopArtist,
  HistoryTopAlbum,
} from '@/lib/analytics/history'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { Skeleton } from '@/components/ui/skeleton'
import {
  RevealTail,
  revealItemProps,
  useProgressiveReveal,
} from '@/components/ui/progressive-reveal'
import { HistoryCard } from './history-card'
import { HistoryPlaylistDialog } from './history-playlist-dialog'
import { useT } from '@/lib/i18n/provider'
import { cleanTrackTitle } from '@/lib/recap/clean-title'
import { cn } from '@/lib/cn'
import styles from './history.module.css'

export type HistoryTab = 'tracks' | 'artists' | 'albums'

const GRID_STORAGE_KEY = 'rosso:history-grid'
type GridCols = 3 | 4 | 5

function readStoredGrid(): GridCols {
  if (typeof window === 'undefined') return 3
  const stored = Number(localStorage.getItem(GRID_STORAGE_KEY))
  return stored === 4 || stored === 5 ? (stored as GridCols) : 3
}

interface HistoryClientProps {
  tab: HistoryTab
  period: Period
  sort: HistorySort
  custom: { from: string; to: string } | null
  tracks: HistoryTopTrack[]
  artists: HistoryTopArtist[]
  albums: HistoryTopAlbum[]
}

function buildUrl(params: {
  tab: HistoryTab
  period: Period
  sort: HistorySort
  from: string | null
  to: string | null
}): string {
  const sp = new URLSearchParams()
  sp.set('tab', params.tab)
  sp.set('period', params.period)
  sp.set('sort', params.sort)
  if (params.from) sp.set('from', params.from)
  if (params.to) sp.set('to', params.to)
  return `/gecmis?${sp.toString()}`
}

export function HistoryClient({
  tab,
  period,
  sort,
  custom,
  tracks,
  artists,
  albums,
}: HistoryClientProps) {
  const router = useRouter()
  const { t } = useT()

  // Anlık (0ms) optimistik UI durumları — pill'ler asla sunucuyu beklemez.
  const [activeTab, setActiveTab] = useState<HistoryTab>(tab)
  const [activePeriod, setActivePeriod] = useState<Period>(period)
  const [activeSort, setActiveSort] = useState<HistorySort>(sort)
  const [prevProps, setPrevProps] = useState({ tab, period, sort })
  if (prevProps.tab !== tab || prevProps.period !== period || prevProps.sort !== sort) {
    setPrevProps({ tab, period, sort })
    if (prevProps.tab !== tab) setActiveTab(tab)
    if (prevProps.period !== period) setActivePeriod(period)
    if (prevProps.sort !== sort) setActiveSort(sort)
  }
  const [grid, setGrid] = useState<GridCols>(3)
  const [customOpen, setCustomOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [isPeriodPending, startPeriodTransition] = useTransition()
  const [, startSortTransition] = useTransition()

  useEffect(() => {
    setGrid(readStoredGrid()) // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  const TABS: { key: HistoryTab; label: string }[] = useMemo(
    () => [
      { key: 'tracks', label: t('history.tabs.tracks') },
      { key: 'artists', label: t('history.tabs.artists') },
      { key: 'albums', label: t('history.tabs.albums') },
    ],
    [t],
  )

  const PERIODS: { key: Period; label: string }[] = useMemo(
    () => [
      { key: 'month', label: t('history.controls.monthly') },
      { key: 'year', label: t('history.controls.yearly') },
      { key: 'alltime', label: t('history.controls.allTime') },
    ],
    [t],
  )

  // Sekme değişimi: 0ms anlık — 3 sekme zaten sunucudan paralel geldi!
  const handleTabChange = useCallback(
    (nextTab: HistoryTab) => {
      setActiveTab(nextTab)
      const url = buildUrl({
        tab: nextTab,
        period: activePeriod,
        sort: activeSort,
        from: custom?.from ?? null,
        to: custom?.to ?? null,
      })
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', url)
      }
    },
    [activePeriod, activeSort, custom],
  )

  // Sıralama değişimi: 0ms anlık istemci yeniden sıralama + sessiz sunucu eşitleme
  const handleSortChange = useCallback(
    (nextSort: HistorySort) => {
      if (nextSort === activeSort) return
      setActiveSort(nextSort)
      const url = buildUrl({
        tab: activeTab,
        period: activePeriod,
        sort: nextSort,
        from: custom?.from ?? null,
        to: custom?.to ?? null,
      })
      startSortTransition(() => {
        router.replace(url, { scroll: false })
      })
    },
    [activeTab, activePeriod, activeSort, custom, router],
  )

  // Dönem veya özel tarih değişimi: anlık pill kayması + sunucu yenileme
  const handlePeriodChange = useCallback(
    (patch: { period?: Period; from?: string | null; to?: string | null }) => {
      const nextPeriod = patch.period ?? activePeriod
      const nextFrom = patch.from !== undefined ? patch.from : (custom?.from ?? null)
      const nextTo = patch.to !== undefined ? patch.to : (custom?.to ?? null)
      setActivePeriod(nextPeriod)
      const url = buildUrl({
        tab: activeTab,
        period: nextPeriod,
        sort: activeSort,
        from: nextFrom,
        to: nextTo,
      })
      startPeriodTransition(() => {
        router.push(url, { scroll: false })
      })
    },
    [activeTab, activePeriod, activeSort, custom, router],
  )

  const handleGrid = (cols: GridCols) => {
    setGrid(cols)
    try {
      localStorage.setItem(GRID_STORAGE_KEY, String(cols))
    } catch (err) {
      console.warn('[history] localStorage grid save failed:', err)
    }
  }

  // Sıralama değişince 0ms anlık sıralanmış listeler (sunucu yanıtı gelene kadar sıfır bekleme)
  const sortedTracks = useMemo(() => {
    if (activeSort === sort) return tracks
    return [...tracks].sort((a, b) =>
      activeSort === 'count' ? b.play_count - a.play_count : b.total_ms - a.total_ms,
    )
  }, [tracks, activeSort, sort])

  const sortedArtists = useMemo(() => {
    if (activeSort === sort) return artists
    return [...artists].sort((a, b) =>
      activeSort === 'count' ? b.play_count - a.play_count : b.total_ms - a.total_ms,
    )
  }, [artists, activeSort, sort])

  const sortedAlbums = useMemo(() => {
    if (activeSort === sort) return albums
    return [...albums].sort((a, b) =>
      activeSort === 'count' ? b.play_count - a.play_count : b.total_ms - a.total_ms,
    )
  }, [albums, activeSort, sort])

  const items =
    activeTab === 'tracks'
      ? sortedTracks
      : activeTab === 'artists'
        ? sortedArtists
        : sortedAlbums
  const isEmpty = items.length === 0

  const { count, hasMore, sentinelRef, initial, step } = useProgressiveReveal({
    total: items.length,
    resetKey: `${activeTab}|${activePeriod}|${activeSort}|${custom?.from ?? ''}|${custom?.to ?? ''}|${grid}`,
  })

  const activeRangeLabel = useMemo(() => {
    if (custom) return `${custom.from} → ${custom.to}`
    return PERIODS.find((p) => p.key === activePeriod)?.label ?? ''
  }, [custom, activePeriod, PERIODS])

  return (
    <div className={styles.page}>
      {/* Yenilenen koyu premium Hero + Birleşik Kontrol Havuzu */}
      <section className={styles.heroCard}>
        <div className={styles.header}>
          <div className={styles.headerText}>
            <div className={styles.eyebrowRow}>
              <p className={styles.eyebrow}>{t('history.header.eyebrow')}</p>
              {activeRangeLabel && (
                <span className={styles.rangeBadge}>{activeRangeLabel}</span>
              )}
            </div>
            <h1 className={styles.title}>{t('history.header.title')}</h1>
          </div>
          <button
            type="button"
            className={styles.playlistBtn}
            onClick={() => setPlaylistOpen(true)}
          >
            <ListPlus size={16} strokeWidth={1.85} aria-hidden />
            <span>{t('history.header.createPlaylist')}</span>
          </button>
        </div>

        {/* Birleşik, PC / Tablet / Mobil duyarlı kontrol havuzu */}
        <div className={styles.controlDock}>
          <div className={styles.primaryRow}>
            <SegmentedControl
              layoutId="history-tab-pill"
              ariaLabel={t('history.tabs.ariaLabel')}
              options={TABS.map((tb) => ({ value: tb.key, label: tb.label }))}
              value={activeTab}
              onChange={handleTabChange}
              fullWidthOnMobile
              className={styles.tabsControl}
            />

            {/* Fiziksel Süre ↔ Tekrar Toggle Switch */}
            <div
              className={styles.sortSwitchWrap}
              role="group"
              aria-label={t('history.controls.sortAriaLabel')}
            >
              <button
                type="button"
                className={cn(
                  styles.sortOptionBtn,
                  activeSort === 'time' && styles.sortOptionActive,
                )}
                onClick={() => handleSortChange('time')}
                aria-pressed={activeSort === 'time'}
                title={t('history.controls.sortByTime')}
              >
                <Clock size={14} strokeWidth={1.9} aria-hidden />
                <span>{t('history.controls.sortByTime')}</span>
              </button>

              <ToggleSwitch
                checked={activeSort === 'count'}
                ariaLabel={t('history.controls.sortAriaLabel')}
                onChange={(checked) => handleSortChange(checked ? 'count' : 'time')}
              />

              <button
                type="button"
                className={cn(
                  styles.sortOptionBtn,
                  activeSort === 'count' && styles.sortOptionActive,
                )}
                onClick={() => handleSortChange('count')}
                aria-pressed={activeSort === 'count'}
                title={t('history.controls.sortByCount')}
              >
                <Hash size={14} strokeWidth={1.9} aria-hidden />
                <span>{t('history.controls.sortByCount')}</span>
              </button>
            </div>
          </div>

          <div className={styles.secondaryRow}>
            <SegmentedControl
              layoutId="history-period-pill"
              ariaLabel={t('history.controls.timeRangeAriaLabel')}
              pending={isPeriodPending}
              fullWidthOnMobile
              options={[
                ...PERIODS.map((p) => ({ value: p.key as Period | 'custom', label: p.label })),
                {
                  value: 'custom' as Period | 'custom',
                  label: custom ? t('history.controls.custom') : t('history.controls.date'),
                  icon: <Calendar size={14} aria-hidden />,
                },
              ]}
              value={custom ? 'custom' : activePeriod}
              onChange={(v) => {
                if (v === 'custom') {
                  setCustomOpen((o) => !o)
                } else {
                  setCustomOpen(false)
                  handlePeriodChange({ period: v, from: null, to: null })
                }
              }}
            />

            {/* Grid yoğunluğu — yalnız masaüstü & tablette görünür (mobilde her zaman 2 kolon) */}
            <div className={styles.gridControlWrap}>
              <SegmentedControl
                layoutId="history-grid-pill"
                ariaLabel={t('history.controls.gridAriaLabel')}
                iconOnly
                options={[
                  { value: '3', label: t('history.controls.columns3'), icon: <Grid2x2 size={16} /> },
                  { value: '4', label: t('history.controls.columns4'), icon: <Grid3x3 size={16} /> },
                  { value: '5', label: t('history.controls.columns5'), icon: <LayoutGrid size={16} /> },
                ]}
                value={String(grid)}
                onChange={(v) => handleGrid(Number(v) as GridCols)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Özel tarih aralığı paneli */}
      {customOpen && (
        <CustomRangePanel
          initial={custom}
          onApply={(from, to) => {
            setCustomOpen(false)
            handlePeriodChange({ from, to })
          }}
        />
      )}

      {/* İçerik ızgarası */}
      {isPeriodPending ? (
        <div
          className={styles.grid}
          data-cols={grid}
          role="status"
          aria-live="polite"
          aria-label={t('history.loadingAriaLabel')}
        >
          {Array.from({ length: Math.min(items.length || 12, grid * 3) }, (_, i) => (
            <HistoryCardSkeleton key={i} circle={activeTab === 'artists'} />
          ))}
        </div>
      ) : isEmpty ? (
        <div className={styles.empty} role="status">
          <p className={styles.emptyText}>{t('history.empty.text')}</p>
          <p className={styles.emptyHint}>{t('history.empty.hint')}</p>
        </div>
      ) : (
        <>
          <ol
            className={styles.grid}
            data-cols={grid}
            aria-label={t('history.listAriaLabel', {
              label: TABS.find((tb) => tb.key === activeTab)?.label ?? '',
            })}
          >
            {activeTab === 'tracks' &&
              sortedTracks.slice(0, count).map((tr, i) => (
                <HistoryCard
                  key={tr.track_id ?? `${tr.title}-${i}`}
                  rank={i + 1}
                  title={cleanTrackTitle(tr.title)}
                  subtitle={tr.artist_name}
                  imageUrl={tr.image_url}
                  shape="square"
                  sort={activeSort}
                  totalMs={tr.total_ms}
                  playCount={tr.play_count}
                  href={tr.track_id ? `/track/${tr.track_id}` : undefined}
                  kind="track"
                  coverId={tr.track_id}
                  reveal={revealItemProps(i, initial, step)}
                />
              ))}
            {activeTab === 'artists' &&
              sortedArtists.slice(0, count).map((a, i) => (
                <HistoryCard
                  key={`${a.artist_name}-${i}`}
                  rank={i + 1}
                  title={a.artist_name}
                  imageUrl={a.image_url}
                  shape="circle"
                  sort={activeSort}
                  totalMs={a.total_ms}
                  playCount={a.play_count}
                  href={`/artist/${encodeURIComponent(a.artist_name)}`}
                  kind="artist"
                  coverId={a.artist_name}
                  reveal={revealItemProps(i, initial, step)}
                />
              ))}
            {activeTab === 'albums' &&
              sortedAlbums.slice(0, count).map((a, i) => (
                <HistoryCard
                  key={`${a.album}-${i}`}
                  rank={i + 1}
                  title={a.album}
                  subtitle={a.artist_name}
                  imageUrl={a.image_url}
                  shape="square"
                  sort={activeSort}
                  totalMs={a.total_ms}
                  playCount={a.play_count}
                  href={
                    a.album
                      ? `/album/${encodeURIComponent(a.album)}${a.artist_name ? `?artist=${encodeURIComponent(a.artist_name)}` : ''}`
                      : undefined
                  }
                  reveal={revealItemProps(i, initial, step)}
                />
              ))}
          </ol>
          <RevealTail hasMore={hasMore} sentinelRef={sentinelRef} dataCols={grid}>
            {Array.from({ length: grid }, (_, i) => (
              <HistoryCardSkeleton key={i} circle={activeTab === 'artists'} />
            ))}
          </RevealTail>
        </>
      )}

      <HistoryPlaylistDialog
        open={playlistOpen}
        onClose={() => setPlaylistOpen(false)}
        rangeLabel={activeRangeLabel}
      />
    </div>
  )
}

function HistoryCardSkeleton({ circle }: { circle: boolean }) {
  return (
    <div className={styles.cardLink} aria-hidden>
      <Skeleton
        width="100%"
        style={{ aspectRatio: '1 / 1' }}
        radius={circle ? '50%' : 'var(--radius-md)'}
      />
      <Skeleton height="0.85rem" width="70%" radius="4px" />
      <Skeleton height="0.7rem" width="40%" radius="4px" />
    </div>
  )
}

function CustomRangePanel({
  initial,
  onApply,
}: {
  initial: { from: string; to: string } | null
  onApply: (from: string, to: string) => void
}) {
  const [from, setFrom] = useState(initial?.from ?? '')
  const [to, setTo] = useState(initial?.to ?? '')
  const valid = Boolean(from && to && from <= to)
  const { t } = useT()

  return (
    <div className={styles.customPanel}>
      <label className={styles.customField}>
        <span>{t('history.customRange.start')}</span>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      </label>
      <label className={styles.customField}>
        <span>{t('history.customRange.end')}</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </label>
      <button
        type="button"
        className={styles.customApply}
        disabled={!valid}
        onClick={() => valid && onApply(from, to)}
      >
        {t('history.customRange.apply')}
      </button>
    </div>
  )
}
