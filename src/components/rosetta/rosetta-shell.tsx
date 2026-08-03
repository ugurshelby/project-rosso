'use client'

import { useMemo, useState } from 'react'
import type { ConstitutionRow } from '@/lib/rosetta/queries'
import type { ManifestoPayload, RosettaAnnotation, RosettaTag, TagFacet } from '@/lib/rosetta/types'
import { CLASS_LABELS, FACET_LABELS, FACET_QUESTIONS } from '@/lib/rosetta/types'
import { AnnotatePanel, type AnnotateTarget } from './annotate-panel'
import { ConstitutionEditor } from './constitution-editor'
import { ManifestoEditor } from './manifesto-editor'
import { SuggestPanel } from './suggest-panel'
import styles from './rosetta.module.css'

/**
 * Rosetta kabuğu — dört sekme.
 *
 * Sekme sırası niyetlidir: **Etiketle** önce gelir çünkü sistemin çalışması
 * için mihenk taşı şart. Etiket yoksa anayasa da bekçi de boşa çalışır
 * (Audio Features olmadığı için imza yalnız örnekten çıkar).
 */

type TabKey = 'annotate' | 'constitution' | 'manifesto' | 'suggest' | 'overview'

interface Props {
  tagsByFacet: Record<TagFacet, RosettaTag[]>
  trackTargets: AnnotateTarget[]
  artistTargets: AnnotateTarget[]
  playlistTargets: AnnotateTarget[]
  trackAnnotations: Record<string, RosettaAnnotation>
  artistAnnotations: Record<string, RosettaAnnotation>
  playlistAnnotations: Record<string, RosettaAnnotation>
  constitutions: ConstitutionRow[]
  manifesto: ManifestoPayload
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'annotate', label: 'Etiketle' },
  { key: 'constitution', label: 'Anayasalar' },
  { key: 'manifesto', label: 'Manifesto' },
  { key: 'suggest', label: 'Listeyi büyüt' },
  { key: 'overview', label: 'Genel bakış' },
]

type AnnotateMode = 'track' | 'artist' | 'playlist'

export function RosettaShell({
  tagsByFacet,
  trackTargets,
  artistTargets,
  playlistTargets,
  trackAnnotations,
  artistAnnotations,
  playlistAnnotations,
  constitutions,
  manifesto,
}: Props) {
  const [tab, setTab] = useState<TabKey>('annotate')
  const [mode, setMode] = useState<AnnotateMode>('track')

  // ⚠ Sıra sabit ve niyetli (0203): soyuttan somuta — ne hissettirdi, nerede
  // dinledin, hangi sahne, nasıl duyuldu. `Object.keys` sırası tip düzeyinde
  // garanti değil, o yüzden elle yazılı.
  const facets = useMemo<TagFacet[]>(() => ['emotion', 'context', 'atmosphere', 'sound'], [])
  const allTags = useMemo(() => facets.flatMap((f) => tagsByFacet[f] ?? []), [facets, tagsByFacet])
  const anchored = useMemo(() => allTags.filter((t) => t.anchor_count > 0), [allTags])

  const byClass = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of constitutions) m.set(c.class, (m.get(c.class) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [constitutions])

  const activeTargets =
    mode === 'track' ? trackTargets : mode === 'artist' ? artistTargets : playlistTargets
  const activeAnnotations =
    mode === 'track'
      ? trackAnnotations
      : mode === 'artist'
        ? artistAnnotations
        : playlistAnnotations

  return (
    <>
      {/* ⚠ `aria-current="page"` DEĞİL: bunlar sayfa bağlantısı değil, aynı
          sayfadaki görünüm değiştiriciler. Ekran okuyucu "sayfa" derse
          kullanıcı gezindiğini sanır. Doğrusu `aria-pressed` — segment
          davranışını dürüstçe anlatır (tam `role="tablist"` klavye sözleşmesi
          ok tuşlarını da devralırdı; burada ok tuşları kart gezinmede kullanılıyor). */}
      <nav className={styles.tabs} aria-label="Rosetta bölümleri">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`}
            aria-pressed={tab === t.key}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'annotate' && (
        <section className={styles.card}>
          {anchored.length === 0 && (
            <div className={styles.note}>
              Henüz hiç <strong>mihenk taşı</strong> yok. Sistem &quot;kirli gitar&quot;,
              &quot;bassline&quot; gibi tercihleri ölçemez — Spotify ses analizi verisi kapalı.
              Onları yalnız senin işaretlediğin örneklerden öğrenir. Birkaç şarkıya çip basıp
              &quot;mihenk taşı&quot; işaretlersen bekçi çalışmaya başlar.
            </div>
          )}

          <div className={styles.chips}>
            {(
              [
                ['track', 'Şarkılar'],
                ['artist', 'Sanatçılar'],
                ['playlist', 'Playlistler'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`${styles.chip} ${mode === k ? styles.chipActive : ''}`}
                aria-pressed={mode === k}
              >
                {label}
              </button>
            ))}
          </div>

          <AnnotatePanel
            key={mode}
            targetType={mode}
            targets={activeTargets}
            tagsByFacet={tagsByFacet}
            existing={activeAnnotations}
          />
        </section>
      )}

      {tab === 'constitution' && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Playlist anayasaları</h2>
            <span className={styles.cardMeta}>{constitutions.length} liste</span>
          </div>
          <p className={styles.criterion}>
            Her listeye tıkla, beş soruyu cevapla. Sınıf seçimi bekçinin kabul barajını belirler.
          </p>
          <div className={styles.rows}>
            {constitutions.map((c) => (
              <ConstitutionEditor key={c.playlist_id} row={c} allTags={allTags} />
            ))}
          </div>
        </section>
      )}

      {tab === 'manifesto' && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Global manifesto</h2>
            <span className={styles.cardMeta}>
              {manifesto.hard_filters?.length ?? 0} sınır
              {manifesto.era_bias && (manifesto.era_bias.from || manifesto.era_bias.to)
                ? ` · ${manifesto.era_bias.from ?? '…'}-${manifesto.era_bias.to ?? '…'}`
                : ''}
            </span>
          </div>
          <ManifestoEditor initial={manifesto} />
        </section>
      )}

      {tab === 'suggest' && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Listeyi büyüt</h2>
          </div>
          <SuggestPanel
            playlists={constitutions.map((c) => ({ id: c.playlist_id, name: c.playlist_name }))}
          />
        </section>
      )}

      {tab === 'overview' && (
        <>
          <div className={styles.grid}>
            <section className={`${styles.card} ${styles.cardHalf}`}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Sınıf dağılımı</h2>
                <span className={styles.cardMeta}>
                  {constitutions.filter((c) => c.purpose).length}/{constitutions.length} dolduruldu
                </span>
              </div>
              <div className={styles.rows}>
                {byClass.map(([cls, n]) => {
                  const meta = CLASS_LABELS[cls as keyof typeof CLASS_LABELS]
                  return (
                    <div key={cls} className={styles.row}>
                      <div className={styles.rowMain}>
                        <span className={styles.rowTitle}>{meta?.label ?? cls}</span>
                        <span className={styles.rowSub}>{meta?.criterion}</span>
                      </div>
                      <span className={styles.rowNum}>{n}</span>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className={`${styles.card} ${styles.cardNarrow}`}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Etiket sözlüğü</h2>
                <span className={styles.cardMeta}>
                  {anchored.length}/{allTags.length} örnekli
                </span>
              </div>
              <p className={styles.criterion}>
                Örneği olmayan etiket skorlamaya girmez — kural değil, anlatıdır.
              </p>
              {anchored.length > 0 && (
                <div className={styles.chips}>
                  {anchored.map((t) => (
                    <span key={t.tag_key} className={`${styles.chip} ${styles.chipAnchor}`}>
                      {t.label}
                      <span className={styles.anchorCount}>{t.anchor_count}</span>
                    </span>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Tüm çipler</h2>
            </div>
            {facets.map((facet) => {
              const list = tagsByFacet[facet]
              if (!list?.length) return null
              return (
                <div key={facet} className={styles.facetGroup}>
                  <div className={styles.facetHead}>
                    <span className={styles.facetLabel}>{FACET_LABELS[facet].toUpperCase()}</span>
                    <span className={styles.facetQuestion}>{FACET_QUESTIONS[facet]}</span>
                  </div>
                  <div className={styles.chips}>
                    {list.map((t) => (
                      <span
                        key={t.tag_key}
                        className={`${styles.chip} ${
                          t.anchor_count > 0 ? styles.chipAnchor : styles.chipMuted
                        }`}
                      >
                        {t.label}
                        {t.anchor_count > 0 && (
                          <span className={styles.anchorCount}>{t.anchor_count}</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </section>
        </>
      )}
    </>
  )
}
