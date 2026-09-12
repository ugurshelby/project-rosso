import { getInferencesComparison } from '@/lib/taste/inferences'
import { getCuratorBehavior } from '@/lib/taste/curator'
import { LockedPreview } from '@/components/ui/locked-preview'
import styles from './taste.module.css'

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
            title="Küratör Titizliği"
            description="Beğenilerden sildiğin ve listelerinden attığın şarkıların oranını gösterir."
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

  return (
    <>
      {inferences.hasData && (
        <div className={styles.bentoAyna}>
          <h3 className={styles.bentoAynaTitle}>Ayna Tezatı</h3>
          <div className={styles.aynaColumns}>
            <div className={styles.aynaSpotify}>
              <h4 className={styles.aynaColLabel}>Algoritmanın Gözünden</h4>
              <ul className={styles.aynaList}>
                {inferences.spotifyLabels.map((lbl, idx) => (
                  <li key={idx} className={styles.aynaItem}>
                    {lbl.replace(/_/g, ' ').toLowerCase()}
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.aynaRosso}>
              <h4 className={styles.aynaColLabel}>Gerçek DNA'n</h4>
              <ul className={styles.aynaList}>
                {identityWords.slice(0, 3).map((w, idx) => (
                  <li key={idx} className={styles.aynaItemRosso}>
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className={styles.aynaAltMetin}>
            Algoritmalar seni etiketler; Rosso seni anlar.
          </p>
        </div>
      )}

      {curator.hasData && (
        <div className={styles.bentoCurator}>
          <h3 className={styles.bentoCuratorTitle}>Küratör Davranışı</h3>
          <div className={styles.curatorStatRow}>
            <span className={styles.curatorPercent}>
              {curator.curationStrictnessPct}%
            </span>
            <span className={styles.curatorLabel}>
              Eleme
              <br />
              Oranı
            </span>
          </div>
          <p className={styles.curatorDesc}>
            Eklediğin {curator.addedCount} parçaya karşılık{' '}
            {curator.removedCount} parçayı sildin.
          </p>
        </div>
      )}
    </>
  )
}
