import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth/index'
import { canUseRosetta } from '@/lib/rosetta/access'
import { getConstitutions, getTags } from '@/lib/rosetta/queries'
import { CLASS_LABELS, FACET_LABELS, type TagFacet } from '@/lib/rosetta/types'
import styles from '@/components/rosetta/rosetta.module.css'

export const metadata: Metadata = {
  title: 'Rosetta — Rosso',
}

/**
 * /rosetta — Müzik İşletim Sistemi paneli (Beta).
 *
 * ⚠ Beta kilidi `canUseRosetta` ile; API rotaları AYNI fonksiyonu çağırır.
 * Kilit "hangi sayfadayım"a değil "kimin verisi"ne bakar (kaynak-farkındalık).
 * Erişim yoksa 404 — beta özelliğin varlığı sızdırılmaz.
 *
 * v1 kapsamı: okuma + genel bakış. Düzenleme akışı (çip basma, anayasa
 * doldurma) v2'de client bileşenle gelir; şu an taslakların ne ürettiği
 * görünür durumda.
 */
export default async function RosettaPage() {
  const user = await requireAuth('/rosetta')
  if (!canUseRosetta(user.email)) notFound()

  const [constitutions, tags] = await Promise.all([getConstitutions(user.id), getTags(user.id)])

  // Sınıf dağılımı — hangi playlist hangi ölçüte tabi.
  const byClass = new Map<string, number>()
  for (const c of constitutions) byClass.set(c.class, (byClass.get(c.class) ?? 0) + 1)

  const facets = Object.keys(FACET_LABELS) as TagFacet[]
  const anchoredTags = facets
    .flatMap((f) => tags[f])
    .filter((t) => t.anchor_count > 0)

  const doldurulmus = constitutions.filter((c) => c.purpose).length
  const kirmiziCizgili = constitutions.filter((c) => c.red_lines.length > 0).length

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.eyebrow}>MÜZİK İŞLETİM SİSTEMİ</p>
        <h1 className={styles.title}>
          Rosetta
          <span className={styles.betaPill}>BETA</span>
        </h1>
        <p className={styles.subtitle}>
          Playlist&apos;lerine anlam, sınır ve amaç yükle. Sistem bunları çalıştırılabilir kurala
          çevirir: yeni bir şarkı bu listeye girer mi, girmez mi.
        </p>
      </header>

      {/* ⚠ Bento: boyut = önem. 3 eşit kart yan yana yok. */}
      <div className={styles.grid}>
        <section className={`${styles.card} ${styles.cardHalf}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Anayasalar</h2>
            <span className={styles.cardMeta}>
              {doldurulmus}/{constitutions.length} dolduruldu
            </span>
          </div>
          <p className={styles.criterion}>
            Her playlist bir sınıfa ait ve her sınıfın <strong>farklı</strong> başarı ölçütü var.
            Koleksiyon ve sanatçı arşivinde düşük çeşitlilik kusur değil, kasıtlı tercihtir.
          </p>
          <div className={styles.rows}>
            {[...byClass.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([cls, n]) => {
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
            <h2 className={styles.cardTitle}>Kırmızı çizgiler</h2>
            <span className={styles.cardMeta}>{kirmiziCizgili} liste</span>
          </div>
          <p className={styles.criterion}>
            &quot;Bu listeye asla girmez&quot; bir olasılık değil, bir sınırdır. Kırmızı çizgi
            eşleşirse skor hiç hesaplanmaz — koyduğun sınır delinmez.
          </p>
          {kirmiziCizgili === 0 && (
            <div className={styles.empty}>
              Henüz kırmızı çizgi yok. Sistem bunları ölçemez — neyin asla girmeyeceğini yalnız sen
              bilirsin.
            </div>
          )}
        </section>
      </div>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>Etiket sözlüğü</h2>
          <span className={styles.cardMeta}>
            {anchoredTags.length} etiket örnekli · {facets.flatMap((f) => tags[f]).length} toplam
          </span>
        </div>
        <p className={styles.note}>
          Spotify ses analizi verisi (energy, valence, tempo) bu projede yok — kapatıldı.
          Bu yüzden &quot;kirli gitar&quot; gibi bir tercih doğrudan ölçülemez. Sistem onu senin
          işaretlediğin <strong>mihenk taşı şarkılardan</strong> öğrenir. Örneği olmayan etiket
          skorlamaya girmez.
        </p>

        {facets.map((facet) => {
          const list = tags[facet]
          if (!list?.length) return null
          return (
            <div key={facet} className={styles.facetGroup}>
              <span className={styles.facetLabel}>{FACET_LABELS[facet].toUpperCase()}</span>
              <div className={styles.chips}>
                {list.map((t) => (
                  <span
                    key={t.tag_key}
                    className={`${styles.chip} ${t.anchor_count > 0 ? styles.chipAnchor : ''}`}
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

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>Playlist anayasaları</h2>
          <span className={styles.cardMeta}>{constitutions.length} liste</span>
        </div>
        {constitutions.length === 0 ? (
          <div className={styles.empty}>
            Henüz taslak üretilmemiş. Playlist&apos;lerin içe aktarıldıktan sonra sistem her biri
            için bir taslak anayasa hazırlar.
          </div>
        ) : (
          <div className={styles.rows}>
            {constitutions
              .slice()
              .sort((a, b) => (b.track_count ?? 0) - (a.track_count ?? 0))
              .map((c) => (
                <div key={c.playlist_id} className={styles.row}>
                  <div className={styles.rowMain}>
                    <span className={styles.rowTitle}>{c.playlist_name}</span>
                    <span className={styles.rowSub}>
                      {c.purpose ?? c.dna_statement ?? 'Amacı henüz yazılmadı'}
                    </span>
                  </div>
                  <span className={styles.classBadge}>
                    {CLASS_LABELS[c.class]?.label ?? c.class}
                  </span>
                  <span className={styles.rowNum}>{c.track_count ?? '—'}</span>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  )
}
