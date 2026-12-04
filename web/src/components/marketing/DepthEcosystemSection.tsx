import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight } from 'lucide-react'
import { yerelYol } from '@/lib/marketing/dil'
import { modulYolu } from '@/lib/marketing/moduller'
import { ornekYillar } from '@/lib/marketing/ornek-yillar'
import styles from './depth-ecosystem.module.css'

export type DepthLang = 'tr' | 'en'

export const DEPTH_ECOSYSTEM_COPY = {
  tr: {
    sectionTag: 'DERİNLİK',
    title: 'İstatistikten öteye.',
    subhead:
      'Dinleme geçmişin yalnızca rakam değil; zamanla şekillenen kişisel bir hafıza.',
    detailsText: 'İncele',
    yearsLabel: 'Arşiv yılları',
    modules: {
      taste: {
        step: '01',
        badge: 'Taste',
        title: 'Müzikal Kimliğin',
        desc: 'Tür dengen, saatlik ritmin ve değişmeyen sanatçıların.',
        peakLabel: '02:00 zirvesi',
        genres: [
          { name: 'Post-Punk', pct: 42 },
          { name: 'Indie Rock', pct: 34 },
          { name: 'Synth', pct: 24 },
        ],
      },
      recap: {
        step: '02',
        badge: 'Recap',
        title: 'Dönemsel Aynalar',
        desc: 'Her ay ve yıl için paylaşılabilir özet kartları.',
        period: 'AYLIK ÖZET',
        statMinutes: '4.820 dk',
        statStreak: '19 gün seri',
        topArtist: '#1 The Strokes',
      },
      journey: {
        step: '03',
        badge: 'Journey',
        title: 'Ömür Boyu Arşiv',
        desc: 'İlk dinlemeden bugüne dönemler ve kırılma anları.',
        originEra: 'Dream Pop',
        currentEra: 'Dark Wave',
      },
      playlists: {
        step: '04',
        badge: 'Playlists',
        title: 'Yaşayan Listeler',
        desc: 'Ruh haline ve kurallarına göre güncellenen, tek dokunuşla Spotify’a aktarılan listeler.',
        tag: 'Ruh hali · Kural',
        synced: 'Spotify ile senkron',
        tracks: [
          { title: 'Starburster', artist: 'Fontaines D.C.', duration: '3:41', cover: '/vibe-cards/stormbearer.webp' },
          { title: 'Reptilia', artist: 'The Strokes', duration: '3:39', cover: '/vibe-cards/cloud-spiral-staircase.webp' },
          { title: 'Komet', artist: 'Mor Ve Ötesi', duration: '4:12', cover: '/vibe-cards/purple-flower-red-background.webp' },
        ],
      },
    },
  },
  en: {
    sectionTag: 'DEPTH',
    title: 'Beyond the numbers.',
    subhead:
      'Your listening history is more than counts; it is a personal memory shaped over time.',
    detailsText: 'Explore',
    yearsLabel: 'Archive years',
    modules: {
      taste: {
        step: '01',
        badge: 'Taste',
        title: 'Musical Identity',
        desc: 'Your genre balance, hourly rhythm, and lasting constants.',
        peakLabel: '02:00 peak',
        genres: [
          { name: 'Post-Punk', pct: 42 },
          { name: 'Indie Rock', pct: 34 },
          { name: 'Synth', pct: 24 },
        ],
      },
      recap: {
        step: '02',
        badge: 'Recap',
        title: 'Periodic Mirrors',
        desc: 'Shareable monthly and yearly story snapshots.',
        period: 'MONTHLY RECAP',
        statMinutes: '4,820 min',
        statStreak: '19d streak',
        topArtist: '#1 The Strokes',
      },
      journey: {
        step: '03',
        badge: 'Journey',
        title: 'Lifelong Archive',
        desc: 'Every chapter and turning point from first play to today.',
        originEra: 'Dream Pop',
        currentEra: 'Dark Wave',
      },
      playlists: {
        step: '04',
        badge: 'Playlists',
        title: 'Living Playlists',
        desc: 'Mood and rule-driven lists synced to Spotify in one tap.',
        tag: 'Mood · Rules',
        synced: 'Synced to Spotify',
        tracks: [
          { title: 'Starburster', artist: 'Fontaines D.C.', duration: '3:41', cover: '/vibe-cards/stormbearer.webp' },
          { title: 'Reptilia', artist: 'The Strokes', duration: '3:39', cover: '/vibe-cards/cloud-spiral-staircase.webp' },
          { title: 'Komet', artist: 'Mor Ve Ötesi', duration: '4:12', cover: '/vibe-cards/purple-flower-red-background.webp' },
        ],
      },
    },
  },
} as const

const RHYTHM_BARS = [48, 74, 100, 70, 32, 16, 12, 22, 30, 36, 38, 34, 42, 54, 62, 72, 82, 66]

interface DepthEcosystemSectionProps {
  lang?: DepthLang
}

export function DepthEcosystemSection({ lang = 'tr' }: DepthEcosystemSectionProps) {
  const c = DEPTH_ECOSYSTEM_COPY[lang]
  const arsivYillari = ornekYillar(5).map(String)
  const ilkYil = arsivYillari[0] ?? '2022'
  const sonYil = arsivYillari[arsivYillari.length - 1] ?? '2026'

  return (
    <section id="derinlik" className={styles.section} aria-label={c.title}>
      <div className={styles.atmosphere} aria-hidden>
        <div className={styles.ambientGlowPrimary} />
        <div className={styles.ambientGlowSecondary} />
      </div>

      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.tag}>{c.sectionTag}</span>
          <h2 className={styles.title}>{c.title}</h2>
          <p className={styles.lead}>{c.subhead}</p>
        </header>

        <div className={styles.grid}>
          {/* ── Üst Sıra: 3 Minimal Görsel Vitrin Kartı (Taste · Recap · Journey) ── */}
          <div className={styles.rowTop}>
            {/* 01 · TASTE */}
            <article className={styles.card}>
              <div className={styles.cardMeta}>
                <span className={styles.moduleBadge}>
                  <span className={styles.moduleBadgeDot} aria-hidden />
                  {c.modules.taste.badge}
                </span>
                <span className={styles.moduleStep}>{c.modules.taste.step}</span>
              </div>

              {/* Minimal veri önizlemesi: 18-saat ritim + 3 tür çubuğu */}
              <div className={styles.visualStage} aria-hidden>
                <div className={styles.tasteRhythmHead}>
                  <span className={styles.visualMicroLabel}>00:00 — 24:00</span>
                  <span className={styles.visualAccentLabel}>{c.modules.taste.peakLabel}</span>
                </div>
                <div className={styles.rhythmBars}>
                  {RHYTHM_BARS.map((h, i) => (
                    <span
                      key={i}
                      className={`${styles.rhythmBar} ${i === 2 ? styles.rhythmBarPeak : i === 1 || i === 3 ? styles.rhythmBarWarm : ''}`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
                <div className={styles.genreMiniList}>
                  {c.modules.taste.genres.map((g) => (
                    <div key={g.name} className={styles.genreMiniRow}>
                      <span className={styles.genreMiniName}>{g.name}</span>
                      <div className={styles.genreMiniTrack}>
                        <span className={styles.genreMiniFill} style={{ width: `${g.pct}%` }} />
                      </div>
                      <span className={styles.genreMiniPct}>{g.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.cardFooter}>
                <div className={styles.cardTextGroup}>
                  <h3 className={styles.cardTitle}>{c.modules.taste.title}</h3>
                  <p className={styles.cardDesc}>{c.modules.taste.desc}</p>
                </div>
                <Link
                  href={yerelYol(lang, modulYolu('taste'))}
                  className={styles.detailsRow}
                  aria-label={`${c.modules.taste.title} — ${c.detailsText}`}
                >
                  <span>{c.detailsText}</span>
                  <ChevronRight size={14} className={styles.detailsIcon} aria-hidden />
                </Link>
              </div>
            </article>

            {/* 02 · RECAP */}
            <article className={styles.card}>
              <div className={styles.cardMeta}>
                <span className={styles.moduleBadge}>
                  <span className={styles.moduleBadgeDot} aria-hidden />
                  {c.modules.recap.badge}
                </span>
                <span className={styles.moduleStep}>{c.modules.recap.step}</span>
              </div>

              {/* Minimal story kartı önizlemesi */}
              <div className={styles.visualStage} aria-hidden>
                <div className={styles.storyBars}>
                  <span className={`${styles.storyBar} ${styles.storyBarDone}`} />
                  <span className={`${styles.storyBar} ${styles.storyBarDone}`} />
                  <span className={`${styles.storyBar} ${styles.storyBarActive}`} />
                  <span className={styles.storyBar} />
                </div>
                <div className={styles.recapPreviewRow}>
                  <div className={styles.recapThumb}>
                    <Image
                      src="/vibe-cards/night-melancholist.webp"
                      alt=""
                      fill
                      sizes="84px"
                      className={styles.coverImg}
                    />
                  </div>
                  <div className={styles.recapPreviewMeta}>
                    <span className={styles.visualAccentLabel}>{c.modules.recap.period}</span>
                    <span className={styles.recapBigStat}>{c.modules.recap.statMinutes}</span>
                    <div className={styles.recapMiniPills}>
                      <span className={styles.miniPill}>{c.modules.recap.statStreak}</span>
                      <span className={styles.miniPill}>{c.modules.recap.topArtist}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.cardFooter}>
                <div className={styles.cardTextGroup}>
                  <h3 className={styles.cardTitle}>{c.modules.recap.title}</h3>
                  <p className={styles.cardDesc}>{c.modules.recap.desc}</p>
                </div>
                <Link
                  href={yerelYol(lang, modulYolu('recap'))}
                  className={styles.detailsRow}
                  aria-label={`${c.modules.recap.title} — ${c.detailsText}`}
                >
                  <span>{c.detailsText}</span>
                  <ChevronRight size={14} className={styles.detailsIcon} aria-hidden />
                </Link>
              </div>
            </article>

            {/* 03 · JOURNEY */}
            <article className={styles.card}>
              <div className={styles.cardMeta}>
                <span className={styles.moduleBadge}>
                  <span className={styles.moduleBadgeDot} aria-hidden />
                  {c.modules.journey.badge}
                </span>
                <span className={styles.moduleStep}>{c.modules.journey.step}</span>
              </div>

              {/* Minimal dönem evrimi & yıl rayı */}
              <div className={styles.visualStage} aria-hidden>
                <div className={styles.journeyEras}>
                  <div className={styles.eraChip}>
                    <div className={styles.eraThumb}>
                      <Image
                        src="/vibe-cards/twilight-terraced-hills-monolith.webp"
                        alt=""
                        fill
                        sizes="48px"
                        className={styles.coverImg}
                      />
                    </div>
                    <div className={styles.eraInfo}>
                      <span className={styles.visualMicroLabel}>{ilkYil}</span>
                      <span className={styles.eraName}>{c.modules.journey.originEra}</span>
                    </div>
                  </div>
                  <span className={styles.eraLine} />
                  <div className={styles.eraChip}>
                    <div className={styles.eraThumb}>
                      <Image
                        src="/vibe-cards/stormbearer.webp"
                        alt=""
                        fill
                        sizes="48px"
                        className={styles.coverImg}
                      />
                    </div>
                    <div className={styles.eraInfo}>
                      <span className={styles.visualAccentLabel}>{sonYil}</span>
                      <span className={styles.eraName}>{c.modules.journey.currentEra}</span>
                    </div>
                  </div>
                </div>

                <div className={styles.yearsRail} aria-label={c.yearsLabel}>
                  {arsivYillari.map((year, idx) => (
                    <span
                      key={year}
                      className={`${styles.yearPill} ${idx === arsivYillari.length - 1 ? styles.yearPillActive : ''}`}
                    >
                      {year}
                    </span>
                  ))}
                </div>
              </div>

              <div className={styles.cardFooter}>
                <div className={styles.cardTextGroup}>
                  <h3 className={styles.cardTitle}>{c.modules.journey.title}</h3>
                  <p className={styles.cardDesc}>{c.modules.journey.desc}</p>
                </div>
                <Link
                  href={yerelYol(lang, modulYolu('journey'))}
                  className={styles.detailsRow}
                  aria-label={`${c.modules.journey.title} — ${c.detailsText}`}
                >
                  <span>{c.detailsText}</span>
                  <ChevronRight size={14} className={styles.detailsIcon} aria-hidden />
                </Link>
              </div>
            </article>
          </div>

          {/* ── Alt Sıra: Playlists Minimal Geniş Vitrin ── */}
          <div className={styles.rowBottom}>
            <article className={`${styles.card} ${styles.playlistCard}`}>
              <div className={styles.playlistLeft}>
                <div className={styles.cardMeta}>
                  <span className={styles.moduleBadge}>
                    <span className={styles.moduleBadgeDot} aria-hidden />
                    {c.modules.playlists.badge}
                  </span>
                  <span className={styles.moduleStep}>{c.modules.playlists.step}</span>
                </div>

                <div className={styles.playlistCopy}>
                  <h3 className={styles.cardTitle}>{c.modules.playlists.title}</h3>
                  <p className={styles.cardDesc}>{c.modules.playlists.desc}</p>
                </div>

                <div className={styles.playlistFooterRow}>
                  <span className={styles.playlistTag}>{c.modules.playlists.tag}</span>
                  <span className={styles.syncedPill}>
                    <span className={styles.syncedDot} aria-hidden />
                    {c.modules.playlists.synced}
                  </span>
                  <Link
                    href={yerelYol(lang, modulYolu('playlists'))}
                    className={styles.detailsRow}
                    aria-label={`${c.modules.playlists.title} — ${c.detailsText}`}
                  >
                    <span>{c.detailsText}</span>
                    <ChevronRight size={14} className={styles.detailsIcon} aria-hidden />
                  </Link>
                </div>
              </div>

              {/* Minimal 3 satırlı şarkı önizlemesi */}
              <div className={styles.playlistPreview} aria-hidden>
                {c.modules.playlists.tracks.map((track, idx) => (
                  <div
                    key={track.title}
                    className={`${styles.previewTrackRow} ${idx === 0 ? styles.previewTrackRowActive : ''}`}
                  >
                    <span className={styles.previewIndex}>
                      {idx === 0 ? (
                        <span className={styles.waveform}>
                          <span className={styles.waveBar} style={{ height: '45%' }} />
                          <span className={styles.waveBar} style={{ height: '100%' }} />
                          <span className={styles.waveBar} style={{ height: '65%' }} />
                        </span>
                      ) : (
                        `0${idx + 1}`
                      )}
                    </span>
                    <div className={styles.previewCover}>
                      <Image
                        src={track.cover}
                        alt=""
                        fill
                        sizes="36px"
                        className={styles.coverImg}
                      />
                    </div>
                    <div className={styles.previewTrackMeta}>
                      <span className={styles.previewTrackTitle}>{track.title}</span>
                      <span className={styles.previewTrackArtist}>{track.artist}</span>
                    </div>
                    <span className={styles.previewDuration}>{track.duration}</span>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
