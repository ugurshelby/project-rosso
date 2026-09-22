import styles from './depth-ecosystem.module.css'

export type DepthLang = 'tr' | 'en'

export const DEPTH_ECOSYSTEM_COPY = {
  tr: {
    sectionTag: 'DERİNLİK',
    title: 'İstatistikten öteye.',
    subhead: 'Tüm müzik geçmişin, zevkin ve müzikle kurduğun bağ — tek bir yerde.',
    modules: {
      taste: {
        step: '01 / IDENTITY',
        badge: 'Taste',
        title: 'Müzik Kimliğin',
        desc: 'Ne dinlediğini değil, nasıl bir dinleyici olduğunu anla.',
        personaTag: 'Dinleyici Karakteri',
        personaName: 'Gece Kurdu',
        pills: ['Gece dinleyicisi', 'Hip-Hop çekirdek', 'Ambient açılım'],
        dnaLabel: 'Tür DNA Spektrumu',
        dnaShare: '%84 Çekirdek Uyum',
        genres: [
          { name: 'Hip-Hop', pct: '34%', color: '#fb7185' },
          { name: 'Rock', pct: '22%', color: '#f59e0b' },
          { name: 'Elektronik', pct: '17%', color: '#c084fc' },
          { name: 'Pop', pct: '14%', color: '#38bdf8' },
          { name: 'Alternatif', pct: '13%', color: '#34d399' },
        ],
      },
      recap: {
        step: '02 / SNAPSHOTS',
        badge: 'Recap',
        title: 'Dönemsel Aynalar',
        desc: 'Her ayın ve yılın müzikal özetini çıkar.',
        pills: [
          { label: 'Mayıs ’26', active: true, metric: '128 parça' },
          { label: 'Nisan ’26', active: false, metric: '94 parça' },
          { label: '2025 Yıllık', active: false, metric: 'Ayna' },
        ],
      },
      journey: {
        step: '03 / TIME',
        badge: 'Journey',
        title: 'Ömür Boyu Arşiv',
        desc: 'Müzik zevkinin yıllar içindeki evrimini keşfet.',
        breakYear: '2020',
        breakText: 'Keşif patlaması · %95',
        years: ['2018', '2020', '2022', '2024', '2026'],
      },
      playlists: {
        step: '04 / CREATION',
        badge: 'Playlists',
        title: 'Yaşayan Listeler',
        desc: 'Kendi zevkinden yeni müzik dünyaları üret.',
        sampleName: 'Gece Sürüşü',
        sampleMeta: '42 parça · Dinleme hafızasından',
      },
      social: {
        step: '05 / SOCIAL',
        badge: 'Social',
        title: 'Ortak Frekans',
        desc: 'Müziğinde buluştuğun insanları keşfet.',
        matchRate: '%87',
        matchText: 'Mac DeMarco geceleri · Ortak frekans',
      },
    },
  },
  en: {
    sectionTag: 'DEPTH',
    title: 'Beyond the numbers.',
    subhead: 'Your entire music history, your taste, and the way you connect through music — all in one place.',
    modules: {
      taste: {
        step: '01 / IDENTITY',
        badge: 'Taste',
        title: 'Sonic Identity',
        desc: 'Understand not just what you listen to, but who you are as a listener.',
        personaTag: 'Listener Persona',
        personaName: 'Night Owl',
        pills: ['Night listener', 'Hip-Hop core', 'Ambient shift'],
        dnaLabel: 'Genre DNA Spectrum',
        dnaShare: '84% Core Affinity',
        genres: [
          { name: 'Hip-Hop', pct: '34%', color: '#fb7185' },
          { name: 'Rock', pct: '22%', color: '#f59e0b' },
          { name: 'Electronic', pct: '17%', color: '#c084fc' },
          { name: 'Pop', pct: '14%', color: '#38bdf8' },
          { name: 'Alternative', pct: '13%', color: '#34d399' },
        ],
      },
      recap: {
        step: '02 / SNAPSHOTS',
        badge: 'Recap',
        title: 'Periodic Mirrors',
        desc: 'Distill every month and year into a musical portrait.',
        pills: [
          { label: 'May ’26', active: true, metric: '128 tracks' },
          { label: 'Apr ’26', active: false, metric: '94 tracks' },
          { label: '2025 Annual', active: false, metric: 'Archive' },
        ],
      },
      journey: {
        step: '03 / TIME',
        badge: 'Journey',
        title: 'Lifelong Archive',
        desc: 'Trace the evolution of your taste across time.',
        breakYear: '2020',
        breakText: 'Discovery surge · 95%',
        years: ['2018', '2020', '2022', '2024', '2026'],
      },
      playlists: {
        step: '04 / CREATION',
        badge: 'Playlists',
        title: 'Living Playlists',
        desc: 'Turn your listening patterns into bespoke playlists.',
        sampleName: 'Night Drive',
        sampleMeta: '42 tracks · Curated from habits',
      },
      social: {
        step: '05 / SOCIAL',
        badge: 'Social',
        title: 'Sonic Frequency',
        desc: 'Connect with people who share your sonic frequency.',
        matchRate: '87%',
        matchText: 'Mac DeMarco late-nights · Sonic sync',
      },
    },
  },
} as const

interface DepthEcosystemSectionProps {
  lang?: DepthLang
}

export function DepthEcosystemSection({ lang = 'tr' }: DepthEcosystemSectionProps) {
  const c = DEPTH_ECOSYSTEM_COPY[lang]

  return (
    <section className={styles.section} aria-label={c.title}>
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
          {/* ── Üst Sıra: Taste (Anchor Hero) + Sağ Sütun (Recap & Journey) ── */}
          <div className={styles.topRow}>
            {/* 1. TASTE (HERO ANCHOR) */}
            <article className={`${styles.card} ${styles.tasteCard}`}>
              <div>
                <div className={styles.cardMeta}>
                  <span className={styles.moduleBadge}>
                    <span className={styles.moduleBadgeDot} />
                    {c.modules.taste.badge}
                  </span>
                  <span className={styles.moduleStep}>{c.modules.taste.step}</span>
                </div>
                <h3 className={styles.cardTitle}>{c.modules.taste.title}</h3>
                <p className={styles.cardDesc}>{c.modules.taste.desc}</p>
              </div>

              {/* Tangible UI: Persona & Genre DNA Spectrum */}
              <div className={styles.tastePreviewStage}>
                <div className={styles.personaHeader}>
                  <div className={styles.personaIdentity}>
                    <span className={styles.personaTag}>{c.modules.taste.personaTag}</span>
                    <span className={styles.personaName}>{c.modules.taste.personaName}</span>
                  </div>
                  <div className={styles.personaPills}>
                    {c.modules.taste.pills.map((pill) => (
                      <span key={pill} className={styles.personaPill}>
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className={styles.dnaSection}>
                  <div className={styles.dnaLabelRow}>
                    <span>{c.modules.taste.dnaLabel}</span>
                    <span>{c.modules.taste.dnaShare}</span>
                  </div>
                  <div className={styles.dnaBarTrack}>
                    <div className={`${styles.dnaSegment} ${styles.dnaSegmentHipHop}`} />
                    <div className={`${styles.dnaSegment} ${styles.dnaSegmentRock}`} />
                    <div className={`${styles.dnaSegment} ${styles.dnaSegmentElec}`} />
                    <div className={`${styles.dnaSegment} ${styles.dnaSegmentPop}`} />
                    <div className={`${styles.dnaSegment} ${styles.dnaSegmentAlt}`} />
                  </div>
                  <div className={styles.dnaLegend}>
                    {c.modules.taste.genres.map((g) => (
                      <div key={g.name} className={styles.dnaLegendItem}>
                        <span
                          className={styles.dnaLegendDot}
                          style={{ backgroundColor: g.color }}
                        />
                        <span>
                          {g.name} {g.pct}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            {/* Sağ Sütun: Recap + Journey */}
            <div className={styles.sideColumn}>
              {/* 2. RECAP */}
              <article className={`${styles.card} ${styles.recapCard}`}>
                <div>
                  <div className={styles.cardMeta}>
                    <span className={styles.moduleBadge}>
                      <span className={styles.moduleBadgeDot} />
                      {c.modules.recap.badge}
                    </span>
                    <span className={styles.moduleStep}>{c.modules.recap.step}</span>
                  </div>
                  <h3 className={styles.cardTitle}>{c.modules.recap.title}</h3>
                  <p className={styles.cardDesc}>{c.modules.recap.desc}</p>
                </div>

                {/* Tangible UI: Month Snapshot Pills */}
                <div className={styles.recapPillsRow}>
                  {c.modules.recap.pills.map((pill) => (
                    <div
                      key={pill.label}
                      className={`${styles.monthPill} ${pill.active ? styles.monthPillActive : ''}`}
                    >
                      <span>{pill.label}</span>
                      <span className={styles.monthPillMetric}>· {pill.metric}</span>
                    </div>
                  ))}
                </div>
              </article>

              {/* 3. JOURNEY */}
              <article className={`${styles.card} ${styles.journeyCard}`}>
                <div>
                  <div className={styles.cardMeta}>
                    <span className={styles.moduleBadge}>
                      <span className={styles.moduleBadgeDot} />
                      {c.modules.journey.badge}
                    </span>
                    <span className={styles.moduleStep}>{c.modules.journey.step}</span>
                  </div>
                  <h3 className={styles.cardTitle}>{c.modules.journey.title}</h3>
                  <p className={styles.cardDesc}>{c.modules.journey.desc}</p>
                </div>

                {/* Tangible UI: Chronological Wave Node */}
                <div className={styles.timelineWave}>
                  <div className={styles.timelineLine} />
                  {c.modules.journey.years.map((yr) => {
                    const isBreak = yr === c.modules.journey.breakYear
                    return (
                      <div
                        key={yr}
                        className={`${styles.timelineNode} ${isBreak ? styles.timelineNodeBreak : ''}`}
                      >
                        {isBreak && (
                          <div className={styles.breakCallout}>
                            {c.modules.journey.breakText}
                          </div>
                        )}
                        <span className={styles.timelineNodeDot} />
                        <span className={styles.timelineNodeYear}>{yr}</span>
                      </div>
                    )
                  })}
                </div>
              </article>
            </div>
          </div>

          {/* ── Alt Sıra: Playlists (Creation) + Social (Connection) ── */}
          <div className={styles.bottomRow}>
            {/* 4. PLAYLISTS */}
            <article className={`${styles.card} ${styles.playlistCard}`}>
              <div>
                <div className={styles.cardMeta}>
                  <span className={styles.moduleBadge}>
                    <span className={styles.moduleBadgeDot} />
                    {c.modules.playlists.badge}
                  </span>
                  <span className={styles.moduleStep}>{c.modules.playlists.step}</span>
                </div>
                <h3 className={styles.cardTitle}>{c.modules.playlists.title}</h3>
                <p className={styles.cardDesc}>{c.modules.playlists.desc}</p>
              </div>

              {/* Tangible UI: Generated List Stem Preview */}
              <div className={styles.playlistStemVisual}>
                <div className={styles.playlistMetaBlock}>
                  <span className={styles.playlistName}>{c.modules.playlists.sampleName}</span>
                  <span className={styles.playlistSub}>{c.modules.playlists.sampleMeta}</span>
                </div>
                <div className={styles.audioStems} aria-hidden>
                  <span className={styles.stemBar} style={{ height: '45%' }} />
                  <span className={styles.stemBar} style={{ height: '75%' }} />
                  <span className={styles.stemBar} style={{ height: '100%' }} />
                  <span className={styles.stemBar} style={{ height: '60%' }} />
                  <span className={styles.stemBar} style={{ height: '85%' }} />
                  <span className={styles.stemBar} style={{ height: '40%' }} />
                </div>
              </div>
            </article>

            {/* 5. SOCIAL */}
            <article className={`${styles.card} ${styles.socialCard}`}>
              <div>
                <div className={styles.cardMeta}>
                  <span className={styles.moduleBadge}>
                    <span className={styles.moduleBadgeDot} />
                    {c.modules.social.badge}
                  </span>
                  <span className={styles.moduleStep}>{c.modules.social.step}</span>
                </div>
                <h3 className={styles.cardTitle}>{c.modules.social.title}</h3>
                <p className={styles.cardDesc}>{c.modules.social.desc}</p>
              </div>

              {/* Tangible UI: Frequency Resonance Node */}
              <div className={styles.resonanceVisual}>
                <div className={styles.resonanceAvatars}>
                  <div className={styles.avatarCircle} title="Sen">
                    S
                  </div>
                  <div className={`${styles.avatarCircle} ${styles.avatarCircleB}`} title="Selin">
                    E
                  </div>
                </div>
                <div className={styles.resonanceMiddle}>
                  <span className={styles.resonancePct}>{c.modules.social.matchRate}</span>
                  <span className={styles.resonanceWave}>{c.modules.social.matchText}</span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
