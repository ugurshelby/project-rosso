'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, useCallback } from 'react'
import { Sparkles, Heart, Music2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { DiscoverCandidate, MatchSlot } from '@/lib/social/discover'
import { requestMatch, passCandidate, dismissSuggestion } from '@/lib/social/discover-actions'
import { Modal } from '@/components/ui/modal'
import { MatchFiltersPanel } from '@/components/social/match-filters-panel'
import type { MatchFilters } from '@/lib/social/match-filters-shared'
import styles from './social.module.css'

interface MatchTabProps {
  initialSlots: MatchSlot[]
  initialSuggestions: DiscoverCandidate[]
  filters: MatchFilters
}

// FAZ SOCIAL S4 — Keşif client (Bento Grid + Swiss).
//   Eşleşme sekmesi: günlük 5 slot, büyük asimetrik Bento kartları.
//   Öneri sekmesi: havuz, kompakt kartlar.
//   Optimistic UI: useTransition + toast; aksiyon sonrası kart listeden düşer.
export function MatchTab({
  initialSlots,
  initialSuggestions,
  filters,
}: MatchTabProps) {
  const router = useRouter()
  const [slots, setSlots] = useState<MatchSlot[]>(initialSlots)
  const [suggestions, setSuggestions] =
    useState<DiscoverCandidate[]>(initialSuggestions)

  // Filtre uygulanınca sayfa tazelenir → sunucudan yeni paket gelir; oynanmış
  // yerel kopya ("Geç"/"Tanış") yeni prop'a eşitlenir (render sırasında ayarlama).
  const [oncekiSlots, setOncekiSlots] = useState(initialSlots)
  if (initialSlots !== oncekiSlots) {
    setOncekiSlots(initialSlots)
    setSlots(initialSlots)
  }
  const [oncekiOneriler, setOncekiOneriler] = useState(initialSuggestions)
  if (initialSuggestions !== oncekiOneriler) {
    setOncekiOneriler(initialSuggestions)
    setSuggestions(initialSuggestions)
  }
  const [pending, startTransition] = useTransition()
  const [busyId, setBusyId] = useState<string | null>(null)
  const { toast } = useToast()

  // "Tanış" — slot state 'requested' olur (kart kalır, buton kilitlenir).
  const onRequest = useCallback(
    (candidateId: string) => {
      setBusyId(candidateId)
      startTransition(async () => {
        const res = await requestMatch(candidateId)
        if (res.ok) {
          setSlots((prev) =>
            prev.map((s) =>
              s.candidateId === candidateId ? { ...s, state: 'requested' } : s,
            ),
          )
          toast('success', 'Request sent.')
        } else {
          toast('error', res.error)
        }
        setBusyId(null)
      })
    },
    [toast],
  )

  // "Geç" — aday hem slottan hem öneriden düşer.
  const onPass = useCallback(
    (candidateId: string) => {
      setBusyId(candidateId)
      startTransition(async () => {
        const res = await passCandidate(candidateId)
        if (res.ok) {
          setSlots((prev) => prev.filter((s) => s.candidateId !== candidateId))
          setSuggestions((prev) =>
            prev.filter((s) => s.candidateId !== candidateId),
          )
          toast('info', 'Passed.')
        } else {
          toast('error', res.error)
        }
        setBusyId(null)
      })
    },
    [toast],
  )

  /**
   * FAZ EŞLEŞME-V2 · FAZ 7 — öneri reddi.
   *
   * 🔴 İKİ SEBEPLE eşleşme "Geç"inden AYRI:
   *   1. Farklı tablo: `dismiss_suggestion` → `suggestion_passes`.
   *      Efendim: *"geçmişte eşleşmeyi reddettiğim biri burada
   *      çıkabilir sorun yok."* `match_passes`'e yazsaydı iki havuz
   *      birbirine karışırdı.
   *   2. **Kaza koruması**: Efendim *"elim çarpınca direkt gitmesin
   *      kazayla"* dedi → önce onay sorulur.
   */
  const [onayBekleyen, setOnayBekleyen] = useState<DiscoverCandidate | null>(null)

  const onSuggestionPass = useCallback((candidateId: string) => {
    const aday = suggestions.find((c) => c.candidateId === candidateId)
    if (aday) setOnayBekleyen(aday)
  }, [suggestions])

  const onayla = useCallback(() => {
    const aday = onayBekleyen
    if (!aday) return
    setOnayBekleyen(null)
    setBusyId(aday.candidateId)
    startTransition(async () => {
      const res = await dismissSuggestion(aday.candidateId)
      if (res.ok) {
        setSuggestions((prev) => prev.filter((s) => s.candidateId !== aday.candidateId))
        toast('info', 'Suggestion removed.')
      } else {
        toast('error', res.error)
      }
      setBusyId(null)
    })
  }, [onayBekleyen, toast])

  return (
    <div className={styles.page}>
      {/* Sayfa başlığı artık /social'da (sekme şeridiyle). */}
      <div className={styles.headerTop}>
        <p className={styles.lede}>Your music taste discovers matches and recommendations for you.</p>
        <MatchFiltersPanel initial={filters} onApplied={() => router.refresh()} />
      </div>

      {/* ── Eşleşmeler (üst bölüm) ── */}
      <section id="panel-match" aria-label="Daily matches" className={styles.panel}>
        <h2 className={styles.sectionTitle}>Matches</h2>
          {slots.length === 0 ? (
            <EmptyState
              icon={<Heart size={28} strokeWidth={1.25} aria-hidden />}
              title="No matches for today"
              body="We show the 5 most compatible listeners here every day. Check back tomorrow for fresh faces."
            />
          ) : (
            <div className={styles.bento}>
              {slots.map((slot) => (
                <MatchCard
                  key={slot.candidateId}
                  slot={slot}
                  busy={pending && busyId === slot.candidateId}
                  onRequest={onRequest}
                  onPass={onPass}
                />
              ))}
            </div>
          )}
      </section>

      {/* ── Öneriler (alt bölüm — kaydırınca gelir) ──
          Efendim kararı 2026-08-07: eşleşmeler bitince öneriler AYNI
          sekmede alt alta devam eder; ayrı sekme değil. */}
      <section id="panel-suggest" aria-label="Suggestions" className={styles.panel}>
        <h2 className={styles.sectionTitle}>Suggestions</h2>
          {suggestions.length === 0 ? (
            <EmptyState
              icon={<Sparkles size={28} strokeWidth={1.25} aria-hidden />}
              title="No suggestions yet"
              body="As your taste profile develops, you'll discover more people here."
            />
          ) : (
            <div className={styles.grid}>
              {suggestions.map((cand) => (
                <SuggestionCard
                  key={cand.candidateId}
                  candidate={cand}
                  busy={pending && busyId === cand.candidateId}
                  onRequest={onRequest}
                  onPass={onSuggestionPass}
                />
              ))}
            </div>
          )}
      </section>

      {/* FAZ 7 — kaza koruması. Efendim: "elim çarpınca direkt gitmesin."
          Native <dialog> kullanılıyor (focus trap + Escape tarayıcıdan). */}
      <Modal
        open={onayBekleyen !== null}
        onClose={() => setOnayBekleyen(null)}
        title="Remove this suggestion?"
      >
        <p className={styles.lede}>
          <strong>
            {onayBekleyen?.displayName ?? onayBekleyen?.username ?? 'This person'}
          </strong>{' '}
          won&apos;t be shown in your suggestions again. This won&apos;t affect your matches.
        </p>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={() => setOnayBekleyen(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onayla}>
            Remove
          </Button>
        </div>
      </Modal>
    </div>
  )
}

// ── Avatar (foto yoksa monogram) ─────────────────────────────────────────────
function Avatar({
  url,
  label,
  large,
}: {
  url: string | null
  label: string
  large?: boolean
}) {
  return (
    <div className={`${styles.avatar} ${large ? styles.avatarLarge : ''}`}>
      {url ? (
        // Private bucket signed URL — doğrudan img.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} className={styles.avatarImg} draggable={false} />
      ) : (
        <span className={styles.avatarFallback} aria-hidden="true">
          {label}
        </span>
      )}
    </div>
  )
}

/**
 * Uyum yüzdesi bloğu.
 *
 * ⚠ FAZ EŞLEŞME-V2 (2026-08-10): **üç kulvar şeridi KALDIRILDI.** Motor
 * artık tek skor üretiyor; "Şu An / Değişmeyenler / Nadir Ortak" üç
 * kolonu da aynı değeri taşıyordu, yani ekranda aynı sayı üç kez
 * yazılacaktı.
 *
 * 🔴 `affinityPct` **null olabilir**: ortak şarkı/sanatçı yoksa yüzde
 * HİÇ gösterilmez. Eski sistemde ortak noktası sıfır olan 351 çift
 * ortalama %45 uyum görüyordu — davranış sinyali tek başına konuşuyordu.
 * Bir sayı basmak (0 bile olsa) o yalanı sürdürürdü.
 */
function AffinityBlock({
  affinityPct,
  sharedTrackCount,
  sharedArtistCount,
}: {
  affinityPct: number | null
  sharedTrackCount?: number
  sharedArtistCount?: number
}) {
  // Yüzde yoksa neden yok olduğunu SÖYLE — boş kutu bırakma.
  if (affinityPct == null) {
    return (
      <div className={styles.affinity}>
        <p className={styles.bio}>Not enough in common yet.</p>
      </div>
    )
  }

  const ortak = (sharedTrackCount ?? 0) + (sharedArtistCount ?? 0)

  return (
    <div className={styles.affinity}>
      <div className={styles.affinityMain}>
        <span className={styles.affinityValue}>{affinityPct}</span>
        <span className={styles.affinityUnit}>% uyum</span>
      </div>
      {ortak > 0 && (
        <div className={styles.overlaps}>
          <div className={styles.overlap}>
            <span className={styles.overlapValue}>{sharedTrackCount ?? 0}</span>
            <span className={styles.overlapLabel}>Shared track</span>
          </div>
          <div className={styles.overlapDivider} aria-hidden="true" />
          <div className={styles.overlap}>
            <span className={styles.overlapValue}>{sharedArtistCount ?? 0}</span>
            <span className={styles.overlapLabel}>Shared artist</span>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Nadir ortak sanatçı chip'leri ────────────────────────────────────────────
function SharedRare({
  artists,
  artistCount,
  trackCount,
}: {
  artists: string[]
  artistCount?: number
  trackCount?: number
}) {
  const hasCounts = (artistCount ?? 0) > 0 || (trackCount ?? 0) > 0
  if (artists.length === 0 && !hasCounts) return null
  return (
    <div className={styles.rare}>
      {hasCounts && (
        <p className={styles.overlapCounts}>
          {artistCount ?? 0} ortak sanatçı · {trackCount ?? 0} ortak şarkı
        </p>
      )}
      {artists.length > 0 && (
        <>
          <span className={styles.rareLead}>
            <Music2 size={12} strokeWidth={1.75} aria-hidden />
            Ortak nadir
          </span>
          <ul className={styles.rareList}>
            {artists.slice(0, 3).map((artist) => (
              <li key={artist} className={styles.rareChip}>
                {artist}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

// ── Aksiyon butonları ────────────────────────────────────────────────────────
function CardActions({
  candidateId,
  displayName,
  requested,
  busy,
  onRequest,
  onPass,
}: {
  candidateId: string
  displayName: string
  requested?: boolean
  busy: boolean
  onRequest: (id: string) => void
  onPass: (id: string) => void
}) {
  if (requested) {
    return (
      <div className={styles.actions}>
        <span className={styles.requestedBadge}>Request sent</span>
      </div>
    )
  }
  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={styles.meetBtn}
        disabled={busy}
        onClick={() => onRequest(candidateId)}
        aria-label={`${displayName} ile tanış`}
      >
        {busy ? <Loader2 size={16} className={styles.spin} aria-hidden /> : 'Meet'}
      </button>
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        onClick={() => onPass(candidateId)}
        aria-label={`${displayName} kişisini geç`}
      >
        Pass
      </Button>
    </div>
  )
}

// ── Eşleşme kartı (büyük Bento hücresi) ──────────────────────────────────────
function MatchCard({
  slot,
  busy,
  onRequest,
  onPass,
}: {
  slot: MatchSlot
  busy: boolean
  onRequest: (id: string) => void
  onPass: (id: string) => void
}) {
  const name = slot.displayName ?? slot.username
  const monogram = name.charAt(0).toUpperCase()

  return (
    <article className={styles.matchCard}>
      <Link href={`/u/${slot.username}`} className={styles.matchTop} aria-label={`${name} profilini gör`}>
        <Avatar url={slot.avatarUrl} label={monogram} large />
        <div className={styles.matchIdentity}>
          <h2 className={styles.name}>
            {name}
            {slot.age != null && <span className={styles.age}>{slot.age}</span>}
          </h2>
          <p className={styles.handle}>@{slot.username}</p>
          {slot.bio && <p className={styles.bio}>{slot.bio}</p>}
        </div>
      </Link>

      <AffinityBlock
        affinityPct={slot.affinityPct}
        sharedTrackCount={slot.sharedTrackCount}
        sharedArtistCount={slot.sharedArtistCount}
      />

      <SharedRare
        artists={slot.sharedRare}
        artistCount={slot.sharedArtistCount}
        trackCount={slot.sharedTrackCount}
      />

      <CardActions
        candidateId={slot.candidateId}
        displayName={name}
        requested={slot.state === 'requested'}
        busy={busy}
        onRequest={onRequest}
        onPass={onPass}
      />
    </article>
  )
}

// ── Öneri kartı (kompakt) ────────────────────────────────────────────────────
function SuggestionCard({
  candidate,
  busy,
  onRequest,
  onPass,
}: {
  candidate: DiscoverCandidate
  busy: boolean
  onRequest: (id: string) => void
  onPass: (id: string) => void
}) {
  const name = candidate.displayName ?? candidate.username
  const monogram = name.charAt(0).toUpperCase()

  return (
    <article className={styles.suggestCard}>
      {candidate.source === 'contrast' && (
        <span className={styles.discoveryTag}>Discovery suggestion</span>
      )}
      <div className={styles.suggestTop}>
        <Link href={`/u/${candidate.username}`} className={styles.suggestPeer} aria-label={`${name} profilini gör`}>
          <Avatar url={candidate.avatarUrl} label={monogram} />
          <div className={styles.suggestIdentity}>
            <h2 className={styles.name}>
              {name}
              {candidate.age != null && (
                <span className={styles.age}>{candidate.age}</span>
              )}
            </h2>
            <p className={styles.handle}>@{candidate.username}</p>
          </div>
        </Link>
        {/* 🔴 `affinityPct` null olabilir (bkz. AffinityBlock'un başındaki not: ortak
            noktası yoksa yüzde HİÇ gösterilmez). Rozet eskiden koşulsuz basılıyordu;
            null gelince ekranda rakamsız, anlamsız bir "% uyum" kalıyordu — 14 öneri
            kartının 12'sinde (2026-08-14 kullanıcı testi, K-4). Yüzde yoksa rozet de
            YOK: ortak sayıları zaten hemen altta `SharedRare` gösteriyor. */}
        {candidate.affinityPct != null && (
          <span className={styles.suggestAffinity}>
            <span className={styles.suggestAffinityValue}>
              {candidate.affinityPct}
            </span>
            <span className={styles.suggestAffinityUnit}>% uyum</span>
          </span>
        )}
      </div>

      {candidate.bio && <p className={styles.bio}>{candidate.bio}</p>}

      <SharedRare
        artists={candidate.sharedRare}
        artistCount={candidate.sharedArtistCount}
        trackCount={candidate.sharedTrackCount}
      />

      <CardActions
        candidateId={candidate.candidateId}
        displayName={name}
        busy={busy}
        onRequest={onRequest}
        onPass={onPass}
      />
    </article>
  )
}

// ── Boş durum ────────────────────────────────────────────────────────────────
function EmptyState({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode
  title: string
  body: string
}) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true">
        {icon}
      </span>
      <h2 className={styles.emptyTitle}>{title}</h2>
      <p className={styles.emptyBody}>{body}</p>
    </div>
  )
}
