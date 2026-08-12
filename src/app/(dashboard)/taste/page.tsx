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
import { getTasteProfile, getTopStrips } from '@/lib/analytics/taste-profile'
import { getLongTermTopTracks } from '@/lib/spotify/long-term-top'
import { getGenreColor } from '@/lib/genre-colors'
import { LoyalArtistsSection } from './loyal-artists-section'
import styles from './taste.module.css'

function getDominantGenreColor(genre: GenreDistribution): string {
  if (!genre.available || genre.genres.length === 0) return 'var(--color-accent)'
  return getGenreColor(genre.genres[0]!.genre)
}

// ── Musical Identity Algorithm ───────────────────────────────────────────────
const IDENTITY_NAMES: Record<string, Record<string, string>> = {
  'Jazz':         { night: 'Gece Caz Gezgini', morning: 'Sabah İmprovizasyoncusu', noon: 'Öğle Solisti', evening: 'Akşam Cazisti' },
  'Electronic':   { night: 'Gece Frekansçısı', morning: 'Sabah Sinyal Avcısı', noon: 'Öğle Dalga Yolcusu', evening: 'Akşam Devreci' },
  'Metal':        { night: 'Gece Çelik Ritmi', morning: 'Sabah Riff Avcısı', noon: 'Öğle Gürültücüsü', evening: 'Akşam Demir Sesi' },
  'Folk':         { night: 'Gece Hikâye Anlatıcısı', morning: 'Sabah Doğa Sesi', noon: 'Öğle Saz Gezgini', evening: 'Akşam Masalcısı' },
  'Alternative':  { night: 'Gece Yoldan Çıkan', morning: 'Sabah Sessiz İsyancı', noon: 'Öğle Kenardaki', evening: 'Akşam Farklısı' },
  'Classical':    { night: 'Gece Orkestra Dinleyicisi', morning: 'Sabah Senfoni Yolcusu', noon: 'Öğle Klasik Ruhu', evening: 'Akşam Maestrosu' },
  'Pop':          { night: 'Gece Pop Gezgini', morning: 'Sabah Melodi Avcısı', noon: 'Öğle Ritim Sürücüsü', evening: 'Akşam Parıltısı' },
  'Hip-Hop':      { night: 'Gece Ritim Avcısı', morning: 'Sabah Beat Koleksiyoncusu', noon: 'Öğle Flow Taşıyıcısı', evening: 'Akşam Kafiyecisi' },
  'R&B':          { night: 'Gece Soul Taşıyıcısı', morning: 'Sabah Groove Yolcusu', noon: 'Öğle Ruh Dinleyicisi', evening: 'Akşam Ritim Ruhu' },
  'Latin':        { night: 'Gece Latin Ateşi', morning: 'Sabah Cumbia Yolcusu', noon: 'Öğle Ritmo Dinleyicisi', evening: 'Akşam Salsa Ruhu' },
  'Blues':        { night: 'Gece Blues Gezgini', morning: 'Sabah Keder Yolcusu', noon: 'Öğle Derin Tonu', evening: 'Akşam Blues Taşıyıcısı' },
  'Rock':         { night: 'Gece Rock Yolcusu', morning: 'Sabah Gitar Avcısı', noon: 'Öğle Riff Dinleyicisi', evening: 'Akşam Distortion Ruhu' },
  'Indie':        { night: 'Gece Bağımsız Ruhu', morning: 'Sabah Lo-Fi Taşıyıcısı', noon: 'Öğle Sessiz İsyancı', evening: 'Akşam Indie Dinleyicisi' },
  'Soul':         { night: 'Gece Ruh Taşıyıcısı', morning: 'Sabah Sıcak Sesli', noon: 'Öğle Soul Koleksiyoncusu', evening: 'Akşam Derin Ruhu' },
  'Arabesque':    { night: 'Gece Arabesk Yolcusu', morning: 'Sabah Derin Hüzün', noon: 'Öğle Makam Dinleyicisi', evening: 'Akşam Melankolik Ruhu' },
  'Country':      { night: 'Gece Yol Dinleyicisi', morning: 'Sabah Kırsal Ruhu', noon: 'Öğle Toz Yolu Yolcusu', evening: 'Akşam Cowboy Sesi' },
}

const CHRONO_FALLBACK: Record<string, string> = {
  night: 'Gece Dinleyicisi', morning: 'Sabah Dinleyicisi', noon: 'Öğle Dinleyicisi', evening: 'Akşam Dinleyicisi',
}

const IDENTITY_DESCRIPTIONS: Record<string, string> = {
  'Gece':  'Gece saatlerinde dinlersin; sessizlikte ritim bulursun.',
  'Sabah': 'Güne müzikle başlarsın.',
  'Öğle':  'Günün ortasında müzik sana iyi gelir.',
  'Akşam': 'Günü kapatırken müzik yanındadır.',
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
    ? (IDENTITY_NAMES[nameMap]![chronoKey] ?? CHRONO_FALLBACK[chronoKey] ?? 'Müzik Gezgini')
    : (CHRONO_FALLBACK[chronoKey] ?? 'Müzik Gezgini')

  const subtitleParts: string[] = []
  if (topGenre) subtitleParts.push(topGenre)
  if (chronotype.available) subtitleParts.push(`Zirve ${chronotype.peakHourLabel}`)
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

  const prefix = chronoKey === 'night' ? 'Gece' : chronoKey === 'morning' ? 'Sabah' : chronoKey === 'noon' ? 'Öğle' : 'Akşam'
  const description = IDENTITY_DESCRIPTIONS[prefix] ?? 'Müzikal örüntülerin seni tanımlıyor.'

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
  const [tastePkg, yearRange, tasteProfile, topStrips] = await Promise.all([
    getTastePackage(user.id),
    getListeningYearRange(user.id),
    getTasteProfile(user.id),
    getTopStrips(user.id, 10),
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
        <h1 className={styles.emptyTitle}>Zevkin hazırlanıyor</h1>
        <p className={styles.emptyBody}>
          Müzik geçmişin analiz ediliyor. Birkaç dakika içinde burada olacak.
        </p>
        {longTermTop.ok && longTermTop.tracks.length > 0 && (
          <L1TastePreview tracks={longTermTop.tracks} />
        )}
        <Link href="/dashboard" className={styles.emptyLink}>← Panele dön</Link>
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
          → .identityPlate). "Kimliğin" rozetleri (IdentityBadges) bu sahnenin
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
            <p className={styles.ctaBandEyebrow}>Başlangıç</p>
            <p className={styles.ctaBandHeadline}>
              Dinleme geçmişini yükle, müzikal kimliğini keşfet
            </p>
          </div>
          <Link href="/data" className={styles.ctaButton} aria-label="Veri sayfasına git">
            Geçmişi yükle
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2.5 7h9M9 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      )}
    </>
  )
}
