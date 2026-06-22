'use client'

import { useState, useCallback } from 'react'
import { ArrowRight } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { PlatformPicker } from '@/components/migrate/platform-picker'
import { MigrationCard } from '@/components/migrate/migration-card'
import type { MigrationPlatform, MigrationResult } from '@/lib/migration/engine'
import styles from '@/components/migrate/migrate.module.css'

interface Playlist {
  id: string
  name: string
  platform: string
  track_count: number | null
  cover_url: string | null
}

interface MigrateClientProps {
  playlists: Playlist[]
}

const slideUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
}

export function MigrateClient({ playlists }: MigrateClientProps) {
  const [source, setSource] = useState<MigrationPlatform | null>(null)
  const [target, setTarget] = useState<MigrationPlatform | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<MigrationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reducedMotion = useReducedMotion()

  const transition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const }

  const filteredPlaylists = source
    ? playlists.filter((p) => p.platform === source)
    : []

  const togglePlaylist = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleAll = () => {
    if (selectedIds.size === filteredPlaylists.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredPlaylists.map((p) => p.id)))
    }
  }

  const canMigrate =
    source !== null &&
    target !== null &&
    source !== target &&
    selectedIds.size > 0 &&
    !isLoading

  const handleMigrate = async () => {
    if (!source || !target) return
    setIsLoading(true)
    setError(null)
    setResult(null)

    let totalMatched = 0
    let totalTracks = 0
    const allUnmatched: MigrationResult['unmatched'] = []
    let lastJobId = ''
    let lastStatus: MigrationResult['status'] = 'completed'

    for (const id of selectedIds) {
      const playlist = filteredPlaylists.find((p) => p.id === id)
      if (!playlist) continue

      try {
        const res = await fetch('/api/migrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playlistId: id,
            playlistName: playlist.name,
            source,
            target,
          }),
        })

        const data = (await res.json()) as MigrationResult & { error?: string }
        if (!res.ok || data.error) {
          setError(data.error ?? 'Taşıma başarısız')
          continue
        }

        totalMatched += data.matched
        totalTracks += data.total
        allUnmatched.push(...data.unmatched)
        lastJobId = data.jobId
        if (data.status === 'failed' && lastStatus !== 'partial') lastStatus = 'failed'
        else if (data.status === 'partial') lastStatus = 'partial'
      } catch {
        setError('Bağlantı hatası — tekrar dene')
      }
    }

    const finalStatus: MigrationResult['status'] =
      totalMatched === totalTracks
        ? 'completed'
        : totalMatched > 0
          ? 'partial'
          : 'failed'

    setResult({
      jobId: lastJobId,
      matched: totalMatched,
      total: totalTracks,
      unmatched: allUnmatched,
      status: finalStatus,
    })
    setIsLoading(false)
  }

  return (
    <div className={styles.migrateForm}>
      {/* Platform selection */}
      <div className={styles.pickerRow}>
        <PlatformPicker
          label="Kaynak platform"
          value={source}
          exclude={target}
          onChange={(p) => {
            setSource(p)
            setSelectedIds(new Set())
            setResult(null)
          }}
        />
        <span className={styles.pickerArrow} aria-hidden>
          <ArrowRight size={18} />
        </span>
        <PlatformPicker
          label="Hedef platform"
          value={target}
          exclude={source}
          onChange={(p) => {
            setTarget(p)
            setResult(null)
          }}
        />
      </div>

      {/* Playlist selection — animates in when source is chosen */}
      <AnimatePresence mode="wait">
        {source && (
          <motion.div
            key={source}
            {...slideUp}
            transition={transition}
            style={{ overflow: 'hidden' }}
          >
            <div className={styles.selectBar}>
              <span className={styles.selectBarLabel}>
                {filteredPlaylists.length === 0
                  ? 'Bu platformda playlist yok'
                  : `${filteredPlaylists.length} playlist`}
              </span>
              {filteredPlaylists.length > 0 && (
                <button
                  type="button"
                  className={styles.selectBarAction}
                  onClick={toggleAll}
                >
                  {selectedIds.size === filteredPlaylists.length ? 'Seçimi kaldır' : 'Tümünü seç'}
                </button>
              )}
            </div>

            {filteredPlaylists.length === 0 ? (
              <div className={styles.emptyPlaylists}>
                Bu platformdan henüz playlist yüklenmemiş.
              </div>
            ) : (
              <ul className={styles.playlistList} aria-label="Taşınacak playlist'ler">
                {filteredPlaylists.map((p) => (
                  <li key={p.id}>
                    <label className={styles.playlistItem}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(p.id)}
                        onChange={() => togglePlaylist(p.id)}
                        aria-label={p.name}
                      />
                      <span className={styles.playlistName}>{p.name}</span>
                      {p.track_count != null && (
                        <span className={styles.playlistMeta}>{p.track_count} şarkı</span>
                      )}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action bar */}
      {source && target && (
        <div className={styles.actionBar}>
          <Button
            variant="primary"
            disabled={!canMigrate}
            onClick={handleMigrate}
          >
            {isLoading
              ? 'Taşınıyor...'
              : `${selectedIds.size} playlist taşı`}
          </Button>
        </div>
      )}

      {/* Error */}
      {error && !result && (
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)' }}>{error}</p>
      )}

      {/* Result — AnimatePresence for loading → result transition */}
      <AnimatePresence mode="wait">
        {(isLoading || result) && (
          <motion.div
            key={isLoading ? 'loading' : result?.jobId ?? 'result'}
            {...slideUp}
            transition={transition}
          >
            <MigrationCard
              result={result ?? { jobId: '', matched: 0, total: 0, unmatched: [], status: 'partial' }}
              isLoading={isLoading}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
