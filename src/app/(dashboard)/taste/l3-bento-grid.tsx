import { getInferencesComparison } from '@/lib/taste/inferences'
import { getCuratorBehavior } from '@/lib/taste/curator'
import { LockedPreview } from '@/components/ui/locked-preview'
import { Cpu, Fingerprint, Archive, Sparkles, ShieldCheck } from 'lucide-react'
import styles from './taste.module.css'

const nf = new Intl.NumberFormat('tr-TR')

export async function L3BentoGrid({
  userId,
  hasL3,
  identityWords,
}: {
  userId: string
  hasL3: boolean
  identityWords: string[]
}) {
  if (!hasL3) {
    return (
      <>
        <div className={styles.l3LockedAyna}>
          <LockedPreview
            badgeLabel="Katman 3 · Teknik Log"
            title="Ayna Tezatı"
            description="Rosso, Spotify'ın algoritmasında nasıl etiketlendiğini gösterir ve kendi DNA'nla karşılaştırır."
            ctaText="Aç"
            href="/data"
          >
            {null}
          </LockedPreview>
        </div>
        <div className={styles.l3LockedCurator}>
          <LockedPreview
            badgeLabel="Katman 3"
            title="Küratör Davranışı"
            description="Beğenilerden sildiğin ve listelerinden attığın şarkıların oranını ve kütüphane arketipini gösterir."
            ctaText="Aç"
            href="/data"
          >
            {null}
          </LockedPreview>
        </div>
      </>
    )
  }

  const [inferences, curator] = await Promise.all([
    getInferencesComparison(userId),
    getCuratorBehavior(userId),
  ])

  // Curator bar calculations
  const totalItems = curator.addedCount + curator.removedCount
  const addedPct = totalItems > 0 ? Math.max(2, Math.min(99.5, (curator.addedCount / totalItems) * 100)) : 100
  const removedPct = 100 - addedPct

  return (
    <>
      {inferences.hasData && (
        <div className={styles.bentoAyna}>
          <header className={styles.bentoHeader}>
            <div className={styles.bentoEyebrowRow}>
              <span className={styles.bentoBadge}>
                <Sparkles size={12} className={styles.bentoBadgeIcon} aria-hidden />
                <span>Derinlik Analizi</span>
              </span>
              <span className={styles.bentoTagline}>Teknik Log Sinyali</span>
            </div>
            <h3 className={styles.bentoAynaTitle}>Ayna Tezatı</h3>
            <p className={styles.bentoSubhead}>
              Ticari algoritmaların seni nasıl kategorize ettiği ile Rosso’nun müzikal ruhunda gördüğü gerçeklik.
            </p>
          </header>

          <div className={styles.aynaStage}>
            {/* Left: Spotify Algorithmic Box */}
            <div className={styles.aynaSpotifyCard}>
              <div className={styles.aynaCardHeader}>
                <div className={styles.aynaIconWrapSpotify}>
                  <Cpu size={15} aria-hidden />
                </div>
                <div>
                  <h4 className={styles.aynaColHeading}>Algoritmanın Gözünden</h4>
                  <span className={styles.aynaColSub}>Spotify Ticari Reklam & Öneri Hedefi</span>
                </div>
              </div>
              <ul className={styles.aynaList}>
                {inferences.spotifyLabels.map((lbl, idx) => (
                  <li key={idx} className={styles.aynaItemSpotify}>
                    <span className={styles.aynaTagDot} aria-hidden />
                    <span className={styles.aynaTagText}>{lbl}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bridge: VS Pill */}
            <div className={styles.aynaBridge} aria-hidden>
              <div className={styles.aynaBridgeLine} />
              <span className={styles.aynaBridgePill}>VS</span>
              <div className={styles.aynaBridgeLine} />
            </div>

            {/* Right: Rosso Genuine DNA */}
            <div className={styles.aynaRossoCard}>
              <div className={styles.aynaCardHeader}>
                <div className={styles.aynaIconWrapRosso}>
                  <Fingerprint size={15} aria-hidden />
                </div>
                <div>
                  <h4 className={styles.aynaColHeadingRosso}>Gerçek DNA’n</h4>
                  <span className={styles.aynaColSubRosso}>Rosso’nun Çözdüğü Ruhsal Titreşim</span>
                </div>
              </div>
              <ul className={styles.aynaList}>
                {identityWords.slice(0, 3).map((w, idx) => (
                  <li key={idx} className={styles.aynaItemRosso}>
                    <span className={styles.aynaRossoDot} aria-hidden />
                    <span className={styles.aynaRossoText}>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={styles.aynaFooterPlaque}>
            <p className={styles.aynaAltMetin}>
              « Algoritmalar seni bir tüketim segmentine hapseder; Rosso müzikle kurduğun bağı çözer. »
            </p>
          </div>
        </div>
      )}

      {curator.hasData && (
        <div className={styles.bentoCurator}>
          <header className={styles.bentoHeader}>
            <div className={styles.bentoEyebrowRow}>
              <span className={styles.bentoBadge}>
                <Archive size={12} className={styles.bentoBadgeIcon} aria-hidden />
                <span>Kütüphane Titizliği</span>
              </span>
              <span className={styles.bentoTagline}>Arşiv & Eleme</span>
            </div>
            <h3 className={styles.bentoCuratorTitle}>Küratör Davranışı</h3>
          </header>

          {/* Archetype Badge Pill */}
          <div className={styles.curatorArchetypePlaque}>
            <div className={styles.curatorArchetypeHeader}>
              <span className={styles.curatorArchetypePill}>
                <ShieldCheck size={13} className={styles.curatorArchetypeIcon} aria-hidden />
                <span>{curator.archetype.title}</span>
              </span>
              <span className={styles.curatorTagline}>{curator.archetype.tagline}</span>
            </div>
          </div>

          {/* Metric Presentation */}
          <div className={styles.curatorMetricBlock}>
            <div className={styles.curatorStatRow}>
              <span className={styles.curatorPercent}>
                %{curator.curationStrictnessPct}
              </span>
              <div className={styles.curatorLabelCol}>
                <span className={styles.curatorLabel}>Eleme Oranı</span>
                <span className={styles.curatorLabelSub}>
                  %{curator.archetype.preservationRatePct} Koruma
                </span>
              </div>
            </div>

            {/* Apple Activity-style Proportional Ratio Bar */}
            <div className={styles.curatorBarContainer} role="progressbar" aria-valuenow={curator.curationStrictnessPct} aria-valuemin={0} aria-valuemax={100}>
              <div className={styles.curatorBarTrack}>
                <div
                  className={styles.curatorBarAdded}
                  style={{ width: `${addedPct}%` }}
                  title={`Eklenen: ${nf.format(curator.addedCount)} parça`}
                />
                {curator.removedCount > 0 && (
                  <div
                    className={styles.curatorBarRemoved}
                    style={{ width: `${removedPct}%` }}
                    title={`Elenen: ${nf.format(curator.removedCount)} parça`}
                  />
                )}
              </div>
              <div className={styles.curatorBarLegend}>
                <span className={styles.legendAdded}>
                  <span className={styles.legendDotAdded} aria-hidden />
                  {nf.format(curator.addedCount)} Eklenen
                </span>
                <span className={styles.legendRemoved}>
                  <span className={styles.legendDotRemoved} aria-hidden />
                  {nf.format(curator.removedCount)} Silinen
                </span>
              </div>
            </div>
          </div>

          <p className={styles.curatorDesc}>
            {curator.archetype.description}
          </p>
        </div>
      )}
    </>
  )
}

