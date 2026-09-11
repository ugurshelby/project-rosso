import { Suspense } from 'react'
import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { phaseGuard } from '@/lib/phase/guard'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { getTastePackage, getListeningYearRange } from '@/lib/analytics/identity'
import type {
  ChronotypeSummary,
  GenreDistribution,
  ListeningYearRange,
} from '@/lib/analytics/identity'
import { IdentityHero } from '@/components/taste/identity-hero'
import type { MusicalIdentity } from '@/components/taste/identity-hero'
import { IdentityBadges } from '@/components/taste/identity-badges'
import { HeatmapChrono } from '@/components/taste/heatmap-chrono'
import { GenreDNA } from '@/components/taste/genre-dna'
import { VibeCardHero } from '@/components/taste/vibe-card-hero'
import { VibeCardArt } from '@/components/vibe-cards/vibe-card-art'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import { TwoStrips } from '@/components/taste/two-strips'
import { L1TastePreview } from '@/components/taste/l1-taste-preview'
import { L3LevelUpToast } from '@/components/taste/l3-level-up-toast'
import { LockedPreview } from '@/components/ui/locked-preview'
import { getTasteProfile, getTopStrips } from '@/lib/analytics/taste-profile'
import { getLongTermTopTracks } from '@/lib/spotify/long-term-top'
import { getGenreColor } from '@/lib/genre-colors'
import { getInferencesComparison } from '@/lib/taste/inferences'
import { getCuratorBehavior } from '@/lib/taste/curator'
import { LoyalArtistsSection } from './loyal-artists-section'
import styles from './taste.module.css'

function getDominantGenreColor(genre: GenreDistribution): string {
  if (!genre.available || genre.genres.length === 0) return 'var(--color-accent)'
  return getGenreColor(genre.genres[0]!.genre)
}

// ── Musical Identity Algorithm ───────────────────────────────────────────────
const IDENTITY_NAMES: Record<string, Record<string, string>> = {
  'Jazz':         { night: 'Night jazz wanderer', morning: 'Morning improviser', noon: 'Afternoon soloist', evening: 'Evening jazz hand' },
  'Electronic':   { night: 'Night frequency hunter', morning: 'Morning signal hunter', noon: 'Afternoon wave rider', evening: 'Evening circuit' },
  'Metal':        { night: 'Night steel rhythm', morning: 'Morning riff hunter', noon: 'Afternoon noise', evening: 'Evening iron voice' },
  'Folk':         { night: 'Night storyteller', morning: 'Morning nature voice', noon: 'Afternoon lute wanderer', evening: 'Evening tale-teller' },
  'Alternative':  { night: 'Night off-path', morning: 'Morning quiet rebel', noon: 'Afternoon outsider', evening: 'Evening other' },
  'Classical':    { night: 'Night orchestra listener', morning: 'Morning symphony traveler', noon: 'Afternoon classical soul', evening: 'Evening maestro' },
  'Pop':          { night: 'Night pop wanderer', morning: 'Morning melody hunter', noon: 'Afternoon rhythm driver', evening: 'Evening glow' },
  'Hip-Hop':      { night: 'Night rhythm hunter', morning: 'Morning beat collector', noon: 'Afternoon flow carrier', evening: 'Evening rhyme' },
  'R&B':          { night: 'Night soul carrier', morning: 'Morning groove traveler', noon: 'Afternoon soul listener', evening: 'Evening rhythm soul' },
  'Latin':        { night: 'Night latin fire', morning: 'Morning cumbia traveler', noon: 'Afternoon ritmo listener', evening: 'Evening salsa soul' },
  'Blues':        { night: 'Night blues wanderer', morning: 'Morning sorrow traveler', noon: 'Afternoon deep tone', evening: 'Evening blues carrier' },
  'Rock':         { night: 'Night rock traveler', morning: 'Morning guitar hunter', noon: 'Afternoon riff listener', evening: 'Evening distortion soul' },
  'Indie':        { night: 'Night independent soul', morning: 'Morning lo-fi carrier', noon: 'Afternoon quiet rebel', evening: 'Evening indie listener' },
  'Soul':         { night: 'Night soul carrier', morning: 'Morning warm voice', noon: 'Afternoon soul collector', evening: 'Evening deep soul' },
  'Arabesque':    { night: 'Night arabesque traveler', morning: 'Morning deep melancholy', noon: 'Afternoon makam listener', evening: 'Evening melancholy soul' },
  'Country':      { night: 'Night road listener', morning: 'Morning rural soul', noon: 'Afternoon dust-road traveler', evening: 'Evening cowboy voice' },
}

const CHRONO_FALLBACK: Record<string, string> = {
  night: 'Night listener', morning: 'Morning listener', noon: 'Afternoon listener', evening: 'Evening listener',
}

const IDENTITY_DESCRIPTIONS: Record<string, string> = {
  'Night':  'You listen in the night hours; you find rhythm in the quiet.',
  'Morning': 'You start the day with music.',
  'Afternoon':  'Music meets you in the middle of the day.',
  'Evening': 'Music is with you as the day closes.',
}

function getChronoKey(peakHour: number): string {
  if (peakHour >= 22 || peakHour <= 5) return 'night'
  if (peakHour >= 6 && peakHour <= 11) return 'morning'
  if (peakHour >= 12 && peakHour <= 16) return 'noon'
  return 'evening'
}

function deriveMusicalIdentity(
  chronotype: ChronotypeSummary,
  genre: GenreDistribution,
  yearRange: ListeningYearRange
): MusicalIdentity | null {
  if (!chronotype.available && !genre.available) return null

  const topGenre = genre.available && genre.genres.length > 0 ? genre.genres[0]!.genre : null
  const chronoKey = chronotype.available ? getChronoKey(chronotype.peakHour) : 'evening'

  const nameMap = topGenre
    ? (Object.keys(IDENTITY_NAMES).find(
        (k) => topGenre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(topGenre.toLowerCase())
      ) ?? null)
    : null

  const name = nameMap
    ? (IDENTITY_NAMES[nameMap]![chronoKey] ?? CHRONO_FALLBACK[chronoKey] ?? 'Music wanderer')
    : (CHRONO_FALLBACK[chronoKey] ?? 'Music wanderer')

  const subtitleParts: string[] = []
  if (topGenre) subtitleParts.push(topGenre)
  if (chronotype.available) subtitleParts.push(`Peak ${chronotype.peakHourLabel}`)
  // 2026-07-30 (Bulgu 2.4-A): aralık artık ilk/son çalma tarihinden geliyor
  // (iki indeksli sorgu), yıl-başına-şampiyon RPC'sinden değil (1412 ms).
  // `firstYear !== lastYear` şartı eski `years.length >= 2` davranışını korur:
  // tek yıllık kullanıcıda "2026–2026" yazılmaz, aralık hiç gösterilmez.
  if (
    yearRange.available &&
    yearRange.firstYear !== null &&
    yearRange.lastYear !== null &&
    yearRange.firstYear !== yearRange.lastYear
  ) {
    subtitleParts.push(`${yearRange.firstYear}–${yearRange.lastYear}`)
  }

  const prefix = chronoKey === 'night' ? 'Night' : chronoKey === 'morning' ? 'Morning' : chronoKey === 'noon' ? 'Afternoon' : 'Evening'
  const description = IDENTITY_DESCRIPTIONS[prefix] ?? 'Your musical patterns describe you.'

  return { name, subtitle: subtitleParts.join(' · '), description }
}

// ── Page ────────────────────────────────────────────────────────────────────
export default async function TastePage() {
  const user = await requireAuth()

  // P0.3 faz kilidi: veri yoksa boş ekran değil, açıklayıcı durum.
  const locked = await phaseGuard(user.id, 'canSeeTaste', 'Zevkin', 3)
  if (locked) return locked

  // FAZ 2: recently-played'i arka planda tazele (fire-and-forget, debounce worker'da).
  void triggerUserRefresh(user.id, 'recently_played')

  // B2.4 (2026-07-19): en ağır sorgu (getLoyalArtists — tüm-geçmiş RPC) bu
  // Promise.all'dan çıkarıldı, LoyalArtistsSection içinde Suspense ile akıyor.
  // 2026-07-30 (Aşama 1, Bulgu 2.4-A): `getEraShift` → `getListeningYearRange`.
  // Hero alt başlığı bu sorgudan YALNIZ ilk/son yılı okuyordu; eski RPC ise yıl
  // başına şampiyon sanatçı + tür hesaplıyordu (1412 ms ort., max 3725 ms).
  // Zengin çıktı `/api/analytics/taste`'te aynen duruyor — orası değişmedi.
  // 2026-07-31 (Aşama 3, paket #2): Tür DNA + Kronotip artık TEK sorguda
  // `user_taste_pkg`'den geliyor (0,083 ms). Öncesi: iki ayrı RPC, 290 + 133 ms.
  const [tastePkg, yearRange, tasteProfile, topStrips, inferences, curator] = await Promise.all([
    getTastePackage(user.id),
    getListeningYearRange(user.id),
    getTasteProfile(user.id),
    getTopStrips(user.id, 10),
    getInferencesComparison(user.id),
    getCuratorBehavior(user.id),
  ])

  // ⚠ PAKET YOKSA CANLI HESAP YAPILMAZ (§12.4-A bağlayıcı kuralı).
  if (!tastePkg) {
    // §1.14-B: L1 (yalnız OAuth, hiç play_events yok — tastePkg/tasteProfile
    // ikisi de bu yüzden hiç üretilmemiş oluyor) kullanıcısına "hazırlanıyor"
    // yerine gerçek Spotify uzun-vade top listesi + "geçmişini yükle" daveti
    // gösterilir. `!tasteProfile.hasL2` L2 verisi (play_events) yok demek —
    // tastePkg yokluğuyla aynı kök nedene bağlı, ikisi birlikte L1 sinyali.
    const longTermTop = !tasteProfile.hasL2
      ? await getLongTermTopTracks(user.id)
      : { ok: false as const, reason: 'failed' as const }

    return (
      <div className={styles.emptyState}>
        <h1 className={styles.emptyTitle}>Your Taste is being prepared</h1>
        <p className={styles.emptyBody}>
          Your music history is being analyzed. It’ll be here in a few minutes.
        </p>
        {longTermTop.ok && longTermTop.tracks.length > 0 && (
          <L1TastePreview tracks={longTermTop.tracks} />
        )}
        <Link href="/dashboard" className={styles.emptyLink}>← Back to Home</Link>
      </div>
    )
  }

  const { genre, chronotype } = tastePkg
  const identity = deriveMusicalIdentity(chronotype, genre, yearRange)
  const dominantGenreColor = getDominantGenreColor(genre)
  const vibeCardId = matchVibeCard(tasteProfile, user.id)

  return (
    <>
      {/* §1.14-F: L3 az önce işlendiyse bir kez "kimliğin derinleşti" toast'ı.
          Görsel çıktısı yok — yalnız efekt, IdentityHero'yu client'a çekmez. */}
      <L3LevelUpToast hasL3={tasteProfile.hasL3} />

      {/* HERO REVİZYONU (2026-07-30, Efendim: "başlık ve kimlik kartı masaüstünde
          iki kopuk kutu gibi duruyor"). Başlık (IdentityHero) + kimlik kartı
          (VibeCardHero) artık TEK sahne: ortak çerçeve, ortak atmosfer (tür rengi
          + vibe kartı sanatının bulanık sızıntısı — teknik: docs/design/teknik/
          progressive-blur-card-design.md, TEK katman backdrop-blur+gradient+mask,
          burada tüm sahnenin arka planına uygulandı). İki bileşen kendi
          çerçeve/arka planlarını bıraktı, sahneye devretti (bkz. taste.module.css
          → .identityPlate). "Your identity" rozetleri (IdentityBadges) bu sahnenin
          parçası değil — kendi bağımsız bölümü olarak sahnenin altında kalır. */}
      <div
        className={styles.identityPlate}
        style={{ '--identity-color': dominantGenreColor } as React.CSSProperties}
      >
        {/* 🔴 LCP ELEMANI — ölçüldü (lighthouse/10-08-2026/taste.json).
            Lighthouse'un `lcp-breakdown` düğümü tam olarak bu `img.plateArt`'ı
            gösteriyor: 378×755 px, sayfanın en büyük görünür boyaması. Sahne
            dekoru olması onu LCP olmaktan çıkarmıyor — tarayıcı "dekor" diye
            bir kavram tanımıyor, en büyük pikseli sayıyor.
            `priority` → lazy + düşük öncelik kalkar, görsel HTML ile birlikte
            keşfedilir; ölçülen 3.331 ms'lik `resourceLoadDelay` hedefi budur. */}
        <VibeCardArt
          id={vibeCardId}
          className={styles.plateArt}
          priority
          sizes="(min-width: 768px) 60vw, 100vw"
        />
        <div className={styles.plateBlurLayer} aria-hidden="true" />
        <IdentityHero identity={identity} dominantGenreColor={dominantGenreColor} />
        <VibeCardHero seed={user.id} vibeCardId={vibeCardId} />
      </div>

      <div className={styles.l3BentoGrid}>
        {!tasteProfile.hasL3 ? (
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
        ) : (
          <>
            {inferences.hasData && (
              <div className={styles.bentoAyna}>
                <h3 className={styles.bentoAynaTitle}>Ayna Tezatı</h3>
                <div className={styles.aynaColumns}>
                  <div className={styles.aynaSpotify}>
                    <h4 className={styles.aynaColLabel}>Algoritmanın Gözünden</h4>
                    <ul className={styles.aynaList}>
                      {inferences.spotifyLabels.map((lbl, idx) => (
                        <li key={idx} className={styles.aynaItem}>{lbl.replace(/_/g, ' ').toLowerCase()}</li>
                      ))}
                    </ul>
                  </div>
                  <div className={styles.aynaRosso}>
                    <h4 className={styles.aynaColLabel}>Gerçek DNA'n</h4>
                    <ul className={styles.aynaList}>
                      {tasteProfile.identityWords.slice(0, 3).map((w, idx) => (
                        <li key={idx} className={styles.aynaItemRosso}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className={styles.aynaAltMetin}>Algoritmalar seni etiketler; Rosso seni anlar.</p>
              </div>
            )}
            
            {curator.hasData && (
              <div className={styles.bentoCurator}>
                <h3 className={styles.bentoCuratorTitle}>Küratör Davranışı</h3>
                <div className={styles.curatorStatRow}>
                  <span className={styles.curatorPercent}>{curator.curationStrictnessPct}%</span>
                  <span className={styles.curatorLabel}>Eleme<br/>Oranı</span>
                </div>
                <p className={styles.curatorDesc}>
                  Eklediğin {curator.addedCount} parçaya karşılık {curator.removedCount} parçayı sildin.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* FAZ P6 — katmanlı kimlik + iki şerit (RPC-tabanlı, yeni motor) */}
      {tasteProfile.available && (
        <IdentityBadges
          words={tasteProfile.identityWords}
          blurb={tasteProfile.identityBlurb}
          coveragePct={tasteProfile.genreCoveragePct}
          isMature={tasteProfile.isMature}
        />
      )}

      {/* 2026-07-28 (Efendim onayı): FAZ A'da Tür DNA / Kronotip / Vibe küçük
          şeritli Triptych'e çevrilmişti — Efendim "eski tam-bölüm halleri iyiydi,
          geri döndür" dedi. Bug raporu bunları "3 dev kutu" sanıp küçültmüştü ama
          asıl devasa olan üstteki IdentityBadges'ti (o ayrıca kompaktlaştırıldı).
          Kronotip → Tür DNA tam-genişlik ayrı bölümler (1003d66 öncesi). */}
      <TwoStrips strips={topStrips} />
      <HeatmapChrono data={chronotype} />
      <GenreDNA
        data={genre}
        coveragePct={tasteProfile.genreCoveragePct}
        isMature={tasteProfile.isMature}
      />
      {/* Dönemsel Evrim bölümü kaldırıldı (2026-07-18, Efendim revizyonu:
          "yeterince anlamlı bir değer üretmiyor, Yıldız Sanatçılar ile
          yeterince ayrışmıyor"). Akış artık: kimlik özeti → Yıldız Sanatçılar.
          B2.4: bu bölüm en ağır sorguyu taşıdığı için Suspense ile ayrıca akar;
          fallback boş — LoyalArtists kendisi de veri azsa şerit göstermiyor,
          sayfa sonunda iskelet titremesi yaratmaya değmez. */}
      <Suspense fallback={null}>
        <LoyalArtistsSection userId={user.id} />
      </Suspense>

      {/* Efendim 2026-07-17: "verimi zaten yükledim, bu CTA'yı görmemeliyim."
          genre.available = en az 10 çalma + tür verisi işlendi — yeterli veri
          sinyali. Yalnız veri gerçekten YOKSA (yeni kullanıcı) bu bant görünür. */}
      {!genre.available && (
        <div className={styles.ctaBand}>
          <div className={styles.ctaBandLeft}>
            <p className={styles.ctaBandEyebrow}>Start</p>
            <p className={styles.ctaBandHeadline}>
              Upload listening history, discover your musical identity
            </p>
          </div>
          <Link href="/data" className={styles.ctaButton} aria-label="Go to data">
            Upload history
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2.5 7h9M9 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      )}
    </>
  )
}
