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
import { HistoryCard } from './history-card'
import { HistoryPlaylistDialog } from './history-playlist-dialog'
import styles from './history.module.css'

export type HistoryTab = 'tracks' | 'artists' | 'albums'

const GRID_STORAGE_KEY = 'rosso:history-grid'
type GridCols = 3 | 4 | 5

function readStoredGrid(): GridCols {
  if (typeof window === 'undefined') return 3
  const stored = Number(localStorage.getItem(GRID_STORAGE_KEY))
  return stored === 4 || stored === 5 ? (stored as GridCols) : 3
}

const TABS: { key: HistoryTab; label: string }[] = [
  { key: 'tracks', label: 'Tracks' },
  { key: 'artists', label: 'Artists' },
  { key: 'albums', label: 'Albums' },
]

const PERIODS: { key: Period; label: string }[] = [
  { key: 'month', label: 'Monthly' },
  { key: 'year', label: 'Yearly' },
  { key: 'alltime', label: 'All time' },
]

interface HistoryClientProps {
  tab: HistoryTab
  period: Period
  sort: HistorySort
  custom: { from: string; to: string } | null
  tracks: HistoryTopTrack[]
  artists: HistoryTopArtist[]
  albums: HistoryTopAlbum[]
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
  const [grid, setGrid] = useState<GridCols>(3)
  const [customOpen, setCustomOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    setGrid(readStoredGrid()) // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  // URL güncelle → sunucu yeni veriyi getirir. Mevcut paramları koru, değişeni ez.
  const navigate = useCallback(
    (patch: Record<string, string | null>) => {
      const sp = new URLSearchParams()
      const base: Record<string, string | null> = {
        tab, period, sort,
        from: custom?.from ?? null,
        to: custom?.to ?? null,
        ...patch,
      }
      for (const [k, v] of Object.entries(base)) {
        if (v) sp.set(k, v)
      }
      startTransition(() => {
        router.push(`/gecmis?${sp.toString()}`, { scroll: false })
      })
    },
    [router, tab, period, sort, custom],
  )

  const handleGrid = (cols: GridCols) => {
    setGrid(cols)
    localStorage.setItem(GRID_STORAGE_KEY, String(cols))
  }

  const items = tab === 'tracks' ? tracks : tab === 'artists' ? artists : albums
  const isEmpty = items.length === 0

  // Aktif aralık etiketi (playlist diyaloğuna geçmek için gün cinsinden).
  const activeRangeLabel = useMemo(() => {
    if (custom) return `${custom.from} → ${custom.to}`
    return PERIODS.find((p) => p.key === period)?.label ?? ''
  }, [custom, period])

  return (
    <div className={styles.page}>
      {/* Başlık + playlist oluştur eylemi */}
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>LISTENING HISTORY</p>
          <h1 className={styles.title}>Your most played</h1>
        </div>
        <button
          type="button"
          className={styles.playlistBtn}
          onClick={() => setPlaylistOpen(true)}
        >
          <ListPlus size={16} aria-hidden />
          Create playlist
        </button>
      </header>

      {/* Sekmeler: Şarkı / Sanatçı / Albüm */}
      <SegmentedControl
        layoutId="history-tab-pill"
        ariaLabel="Content type"
        options={TABS.map((t) => ({ value: t.key, label: t.label }))}
        value={tab}
        onChange={(v) => navigate({ tab: v })}
        pending={isPending}
        className={styles.tabsControl}
      />

      {/* Kontrol çubuğu: zaman aralığı + sıralama + grid */}
      <div className={styles.controls}>
        <SegmentedControl
          layoutId="history-period-pill"
          ariaLabel="Time range"
          options={[
            ...PERIODS.map((p) => ({ value: p.key as Period | 'custom', label: p.label })),
            {
              value: 'custom' as Period | 'custom',
              label: custom ? 'Custom' : 'Date',
              icon: <Calendar size={15} aria-hidden />,
            },
          ]}
          value={custom ? 'custom' : period}
          onChange={(v) => {
            if (v === 'custom') {
              setCustomOpen((o) => !o)
            } else {
              navigate({ period: v, from: null, to: null })
            }
          }}
        />

        <div className={styles.rightControls}>
          {/* Sıralama: süre / çalma sayısı */}
          <SegmentedControl
            layoutId="history-sort-pill"
            ariaLabel="Sort"
            iconOnly
            options={[
              { value: 'time' as HistorySort, label: 'By listening time', icon: <Clock size={17} /> },
              { value: 'count' as HistorySort, label: 'By play count', icon: <Hash size={17} /> },
            ]}
            value={sort}
            onChange={(v) => navigate({ sort: v })}
          />

          {/* Grid sütun seçici: 3 / 4 / 5 */}
          <SegmentedControl
            layoutId="history-grid-pill"
            ariaLabel="Grid density"
            iconOnly
            options={[
              { value: '3', label: '3 columns', icon: <Grid2x2 size={17} /> },
              { value: '4', label: '4 columns', icon: <Grid3x3 size={17} /> },
              { value: '5', label: '5 columns', icon: <LayoutGrid size={17} /> },
            ]}
            value={String(grid)}
            onChange={(v) => handleGrid(Number(v) as GridCols)}
          />
        </div>
      </div>

      {/* Özel tarih aralığı paneli */}
      {customOpen && (
        <CustomRangePanel
          initial={custom}
          onApply={(from, to) => {
            setCustomOpen(false)
            navigate({ from, to })
          }}
        />
      )}

      {/* İçerik ızgarası */}
      {isEmpty ? (
        <div className={styles.empty} role="status">
          <p className={styles.emptyText}>No listening records in this range.</p>
          <p className={styles.emptyHint}>Try a different time range.</p>
        </div>
      ) : (
        <ol
          className={`${styles.grid} ${isPending ? styles.gridPending : ''}`}
          style={isPending ? { opacity: 0.6, pointerEvents: 'none' } : undefined}
          data-cols={grid}
          aria-label={`${TABS.find((t) => t.key === tab)?.label} sıralaması`}
        >
          {tab === 'tracks' &&
            tracks.map((t, i) => (
              <HistoryCard
                key={t.track_id ?? `${t.title}-${i}`}
                rank={i + 1}
                title={t.title}
                subtitle={t.artist_name}
                imageUrl={t.image_url}
                shape="square"
                sort={sort}
                totalMs={t.total_ms}
                playCount={t.play_count}
                href={t.track_id ? `/track/${t.track_id}` : undefined}
                kind="track"
                coverId={t.track_id}
              />
            ))}
          {tab === 'artists' &&
            artists.map((a, i) => (
              <HistoryCard
                key={`${a.artist_name}-${i}`}
                rank={i + 1}
                title={a.artist_name}
                imageUrl={a.image_url}
                shape="circle"
                sort={sort}
                totalMs={a.total_ms}
                playCount={a.play_count}
                href={`/artist/${encodeURIComponent(a.artist_name)}`}
                kind="artist"
                coverId={a.artist_name}
              />
            ))}
          {tab === 'albums' &&
            albums.map((a, i) => (
              <HistoryCard
                key={`${a.album}-${i}`}
                rank={i + 1}
                title={a.album}
                subtitle={a.artist_name}
                imageUrl={a.image_url}
                shape="square"
                sort={sort}
                totalMs={a.total_ms}
                playCount={a.play_count}
                href={
                  a.album
                    ? `/album/${encodeURIComponent(a.album)}${a.artist_name ? `?artist=${encodeURIComponent(a.artist_name)}` : ''}`
                    : undefined
                }
              />
            ))}
        </ol>
      )}

      <HistoryPlaylistDialog
        open={playlistOpen}
        onClose={() => setPlaylistOpen(false)}
        rangeLabel={activeRangeLabel}
      />
    </div>
  )
}

/** Özel tarih aralığı — iki date input. Basit, native. */
function CustomRangePanel({
  initial,
  onApply,
}: {
  initial: { from: string; to: string } | null
  onApply: (from: string, to: string) => void
}) {
  const [from, setFrom] = useState(initial?.from ?? '')
  const [to, setTo] = useState(initial?.to ?? '')
  const valid = from && to && from <= to

  return (
    <div className={styles.customPanel}>
      <label className={styles.customField}>
        <span>Start</span>
        <input name="historyFrom" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
      </label>
      <label className={styles.customField}>
        <span>End</span>
        <input name="historyTo" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
      </label>
      <button
        type="button"
        className={styles.customApply}
        disabled={!valid}
        onClick={() => valid && onApply(from, to)}
      >
        Uygula
      </button>
    </div>
  )
}
