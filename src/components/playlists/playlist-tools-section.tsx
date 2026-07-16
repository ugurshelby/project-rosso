'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeftRight, ChevronDown, ChevronRight, Plus, Zap } from 'lucide-react'
import { ManualPlaylistCreator } from './manual-playlist-creator'
import type { Platform } from '@rosso/shared-types'
import styles from './playlist-tools.module.css'

interface PlaylistToolsSectionProps {
  connectedPlatforms: Platform[]
  /** Aylık otomatik playlist kuralı açık mı? (özet göstergesi) */
  autoPlaylistEnabled: boolean
  /** Aktif senkronizasyon kuralı sayısı. */
  activeSyncRules: number
  /** En az 2 platform bağlıysa taşıma mümkün. */
  canMigrate: boolean
  /** Seçim modunu başlatır (FAZ UI-4 — düğme burada, çubuk yukarıda). */
  onStartMigration: () => void
  /** Seçim modu zaten açık mı? (kart durumu göstersin) */
  selecting: boolean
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
  canMigrate,
  onStartMigration,
  selecting,
}: PlaylistToolsSectionProps) {
  const [openTool, setOpenTool] = useState<'create' | null>(null)

  if (connectedPlatforms.length === 0) return null

  /**
   * Taşımayı başlat + playlist'lere KAYDIR.
   *
   * Bu kart sayfanın en altında, seçilecek playlist'ler ise yukarıda. Sadece
   * seçim modunu açsaydık kullanıcı "hiçbir şey olmadı" sanırdı — değişikliği
   * göremezdi. Bu yüzden yukarı kaydırıyoruz.
   *
   * `prefers-reduced-motion` açıksa yumuşak kaydırma yapılmaz (kalıcı ilke).
   */
  const startMigration = () => {
    onStartMigration()
    if (typeof window === 'undefined') return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section className={styles.section} aria-label="Playlist araçları">
      <h2 className={styles.heading}>Araçlar</h2>

      {/* ── Platformlar arası taşı (FAZ UI-4: sayfanın üstünden buraya indi) ──
          Efendim: "playlist taşıma özelliği de aşağıdaki araçlar sectionunda
          aynı diğerleri gibi bir kart gibi görünsün."
          Gerekçe: taşıma sık kullanılan bir iş DEĞİL, ama sayfanın en tepesinde
          yer kaplıyordu — hero'ya alan açmak için indirildi. */}
      {canMigrate && (
        <button
          type="button"
          className={styles.tool}
          onClick={startMigration}
          disabled={selecting}
        >
          <span className={styles.toolHeader}>
            <span className={styles.toolIcon} aria-hidden>
              <ArrowLeftRight size={18} strokeWidth={1.75} />
            </span>
            <span className={styles.toolText}>
              <span className={styles.toolTitle}>Platformlar arası taşı</span>
              <span className={styles.toolDesc}>
                {selecting
                  ? 'Yukarıdan playlist seç, sonra "Taşı"ya bas'
                  : 'Playlist’lerini başka bir platforma kopyala'}
              </span>
            </span>
            <ChevronRight size={18} className={styles.chevronRight} aria-hidden />
          </span>
        </button>
      )}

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
