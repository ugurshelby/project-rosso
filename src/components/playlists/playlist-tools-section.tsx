'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight, Plus, Zap } from 'lucide-react'
import { ManualPlaylistCreator } from './manual-playlist-creator'
import type { Platform } from '@/types/database'
import styles from './playlist-tools.module.css'

interface PlaylistToolsSectionProps {
  connectedPlatforms: Platform[]
  /** Aylık otomatik playlist kuralı açık mı? (özet göstergesi) */
  autoPlaylistEnabled: boolean
  /** Aktif senkronizasyon kuralı sayısı. */
  activeSyncRules: number
}

/**
 * Playlist araçları — sayfanın ALTINDA (Efendim, 2026-07-11).
 *
 * ÖNCEDEN: manuel playlist oluşturucu sayfanın EN ÜSTÜNDE açık duruyordu ve
 * playlist'lerin önüne geçiyordu. Efendim: "otomasyonlar, otomatik playlist
 * oluşturma ve ayarları da bu sayfada olmalı... sayfanın üstünde değil en
 * altında olabilir."
 *
 * Artık: kapalı başlar, katlanır. Playlist'ler ekranın sahibi; araçlar altta bekler.
 */
export function PlaylistToolsSection({
  connectedPlatforms,
  autoPlaylistEnabled,
  activeSyncRules,
}: PlaylistToolsSectionProps) {
  const [openTool, setOpenTool] = useState<'create' | null>(null)

  if (connectedPlatforms.length === 0) return null

  return (
    <section className={styles.section} aria-label="Playlist araçları">
      <h2 className={styles.heading}>Araçlar</h2>

      {/* ── Manuel playlist oluştur ── */}
      <div className={styles.tool}>
        <button
          type="button"
          className={styles.toolHeader}
          onClick={() => setOpenTool((v) => (v === 'create' ? null : 'create'))}
          aria-expanded={openTool === 'create'}
        >
          <span className={styles.toolIcon} aria-hidden>
            <Plus size={18} strokeWidth={1.75} />
          </span>
          <span className={styles.toolText}>
            <span className={styles.toolTitle}>Playlist oluştur</span>
            <span className={styles.toolDesc}>
              Dinleme geçmişinden yeni bir liste kur
            </span>
          </span>
          <ChevronDown
            size={18}
            className={`${styles.chevron} ${openTool === 'create' ? styles.chevronOpen : ''}`}
            aria-hidden
          />
        </button>

        {openTool === 'create' && (
          <div className={styles.toolBody}>
            <ManualPlaylistCreator connectedPlatforms={connectedPlatforms} />
          </div>
        )}
      </div>

      {/* ── Otomasyonlar — özet + kendi sayfasına köprü ── */}
      <Link href="/settings/automations" className={styles.tool}>
        <span className={styles.toolHeader}>
          <span className={styles.toolIcon} aria-hidden>
            <Zap size={18} strokeWidth={1.75} />
          </span>
          <span className={styles.toolText}>
            <span className={styles.toolTitle}>Otomasyonlar</span>
            <span className={styles.toolDesc}>
              {autoPlaylistEnabled
                ? 'Aylık top playlist açık'
                : 'Aylık top playlist kapalı'}
              {activeSyncRules > 0 && ` · ${activeSyncRules} senkron kuralı`}
            </span>
          </span>
          <ChevronRight size={18} className={styles.chevronRight} aria-hidden />
        </span>
      </Link>
    </section>
  )
}
