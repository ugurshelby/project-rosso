import Link from 'next/link'
import type { RecapSummary } from '@/lib/recap/read'
import styles from '@/app/(dashboard)/recap/recap.module.css'

// Arşiv — yıl bölümleri (2026-07-18, Efendim'in bilgi mimarisi kararı):
// Aylık/Yıllık toggle'ı kaldırıldı. Kullanıcı "2023'e gideceğim" diye düşünür,
// "önce Aylık mı?" diye değil. Her yıl kendi bölümü: başta o yılın Yıllık Recap
// kartı (görsel olarak ağır — büyük kart = yıl), altında aylık kartlar grid'de
// (küçük kart = ay). Server component — client state gerekmez.

interface ArchiveByYearProps {
  monthly: RecapSummary[]
  yearly: RecapSummary[]
}

interface YearSection {
  year: string
  yearly: RecapSummary | null
  months: RecapSummary[]
}

/** 'Mayıs 2026' → '2026' · '2025' → '2025' (period_label son token) */
function yearOf(label: string): string {
  const parts = label.trim().split(/\s+/)
  return parts[parts.length - 1]
}

/** 'Mayıs 2026' → 'Mayıs' — yıl zaten bölüm başlığında, kartta tekrar etmez */
function monthOf(label: string): string {
  const parts = label.trim().split(/\s+/)
  return parts.length > 1 ? parts.slice(0, -1).join(' ') : label
}

function buildSections(monthly: RecapSummary[], yearly: RecapSummary[]): YearSection[] {
  const byYear = new Map<string, YearSection>()

  for (const y of yearly) {
    const year = yearOf(y.period_label)
    byYear.set(year, { year, yearly: y, months: [] })
  }
  for (const m of monthly) {
    const year = yearOf(m.period_label)
    const section = byYear.get(year) ?? { year, yearly: null, months: [] }
    section.months.push(m)
    byYear.set(year, section)
  }

  const sections = [...byYear.values()]
  // Yıllar yeni → eski; yıl içinde aylar yeni → eski (period_start otoritedir)
  sections.sort((a, b) => Number(b.year) - Number(a.year))
  for (const s of sections) {
    s.months.sort((a, b) => b.period_start.localeCompare(a.period_start))
  }
  return sections
}

export function ArchiveByYear({ monthly, yearly }: ArchiveByYearProps) {
  const sections = buildSections(monthly, yearly)
  const currentYear = String(new Date().getFullYear())

  if (sections.length === 0) {
    return (
      <section aria-label="Recap arşivi">
        <p className={styles.sectionEyebrow}>Arşiv</p>
        <div className={styles.archiveEmptyState}>
          <p className={styles.archiveEmptyTitle}>Henüz tamamlanmış recap yok</p>
          <p className={styles.archiveEmptyBody}>
            İlk recap&apos;in ay tamamlandığında burada görünecek.{' '}
            <Link href="/data" className={styles.archiveEmptyLink}>Spotify geçmişini yükle</Link>
          </p>
        </div>
      </section>
    )
  }

  return (
    <section aria-label="Recap arşivi">
      <p className={styles.sectionEyebrow}>Arşiv</p>

      <div className={styles.yearSections}>
        {sections.map((s) => (
          <section key={s.year} className={styles.yearSection} aria-label={`${s.year} recap arşivi`}>
            <div className={styles.yearHeader}>
              <h2 className={styles.yearHeading}>{s.year}</h2>
              <span className={styles.yearRule} aria-hidden />
            </div>

            {s.yearly ? (
              <Link
                href={`/recap/${s.yearly.period_label}`}
                className={styles.yearlyArchiveCard}
              >
                <span className={styles.yearlyArchiveInfo}>
                  <span className={styles.recapCardEyebrow}>Yıllık Recap</span>
                  <span className={styles.yearlyArchiveTitle}>{s.year}</span>
                </span>
                <span className={styles.recapCardCTA}>Aç →</span>
              </Link>
            ) : s.year === currentYear ? (
              /* Geçmiş yıllarda placeholder gösterilmez — veri yetersiz yıllara
                 yıllık recap üretilmiyor (migration 0069); yalnız içinde
                 bulunduğumuz yılın recap'i "henüz" yoktur. */
              <div className={`${styles.yearlyArchiveCard} ${styles.yearlyArchivePending}`}>
                <span className={styles.yearlyArchiveInfo}>
                  <span className={styles.recapCardEyebrow}>Yıllık Recap</span>
                  <span className={styles.yearlyArchivePendingText}>
                    {s.year} recap&apos;in yıl tamamlandığında hazırlanacak
                  </span>
                </span>
              </div>
            ) : null}

            {s.months.length > 0 && (
              <div className={styles.archiveBento}>
                {s.months.map((m) => (
                  <Link
                    key={m.id}
                    href={`/recap/${m.period_label}`}
                    className={styles.archiveBentoCard}
                  >
                    <span className={styles.archiveBentoLabel}>{monthOf(m.period_label)}</span>
                    <span className={styles.archiveBentoCTA}>Aç →</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </section>
  )
}
