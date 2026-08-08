'use client'

import Link from 'next/link'
import { useState, useTransition, useCallback } from 'react'
import { Sparkles, Heart, Music2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { DiscoverCandidate, MatchSlot } from '@/lib/social/discover'
import type { MatchFilters } from '@/lib/social/match-filters'
import { requestMatch, passCandidate } from '@/lib/social/discover-actions'
import { MatchFiltersPanel } from './match-filters-panel'
import styles from './social.module.css'

interface MatchTabProps {
  initialSlots: MatchSlot[]
  initialSuggestions: DiscoverCandidate[]
  initialFilters: MatchFilters
}

// FAZ SOCIAL S4 — Keşif client (Bento Grid + Swiss).
//   Eşleşme sekmesi: günlük 5 slot, büyük asimetrik Bento kartları.
//   Öneri sekmesi: havuz, kompakt kartlar.
//   Optimistic UI: useTransition + toast; aksiyon sonrası kart listeden düşer.
export function MatchTab({
  initialSlots,
  initialSuggestions,
  initialFilters,
}: MatchTabProps) {
  const [slots, setSlots] = useState<MatchSlot[]>(initialSlots)
  const [suggestions, setSuggestions] =
    useState<DiscoverCandidate[]>(initialSuggestions)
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
          toast('success', 'İstek gönderildi.')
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
          toast('info', 'Geçildi.')
        } else {
          toast('error', res.error)
        }
        setBusyId(null)
      })
    },
    [toast],
  )

  return (
    <div className={styles.page}>
      {/* Filtre paneli — sayfa başlığı artık /social'da (sekme şeridiyle). */}
      <div className={styles.headerTop}>
        <p className={styles.lede}>Müzik zevkin senin için eşleşmeler ve öneriler buluyor.</p>
        <MatchFiltersPanel initial={initialFilters} />
      </div>

      {/* ── Eşleşmeler (üst bölüm) ── */}
      <section id="panel-match" aria-label="Günlük eşleşmeler" className={styles.panel}>
        <h2 className={styles.sectionTitle}>Eşleşmeler</h2>
          {slots.length === 0 ? (
            <EmptyState
              icon={<Heart size={28} strokeWidth={1.25} aria-hidden />}
              title="Bugünlük eşleşme yok"
              body="Her gün en uyumlu 5 kişiyi burada gösteriyoruz. Yarın yeni yüzler için tekrar uğra."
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
      <section id="panel-suggest" aria-label="Öneriler" className={styles.panel}>
        <h2 className={styles.sectionTitle}>Öneriler</h2>
          {suggestions.length === 0 ? (
            <EmptyState
              icon={<Sparkles size={28} strokeWidth={1.25} aria-hidden />}
              title="Henüz öneri yok"
              body="Zevk profilin olgunlaştıkça daha fazla kişiyi burada göreceksin."
            />
          ) : (
            <div className={styles.grid}>
              {suggestions.map((cand) => (
                <SuggestionCard
                  key={cand.candidateId}
                  candidate={cand}
                  busy={pending && busyId === cand.candidateId}
                  onRequest={onRequest}
                  onPass={onPass}
                />
              ))}
            </div>
          )}
      </section>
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

// ── Uyum% + üç kulvar (Şu An / Değişmeyenler / Nadir Ortak) — hero vurgulu ──
// Üç kulvar AYRI hesaplanır (bkz. docs/plans/active/eslesme-motoru-uc-kulvar-plani.md),
// ortalama alınmaz; hangi kulvar bu adayı öne çıkardıysa (matchType) o vurgulanır.
function AffinityBlock({
  affinityPct,
  matchType,
  nowAffinityPct,
  evergreenAffinityPct,
  rareAffinityPct,
}: {
  affinityPct: number
  matchType?: 'now' | 'evergreen' | 'rare'
  nowAffinityPct?: number
  evergreenAffinityPct?: number
  rareAffinityPct?: number
}) {
  const hasLanes =
    nowAffinityPct != null && evergreenAffinityPct != null && rareAffinityPct != null

  return (
    <div className={styles.affinity}>
      <div className={styles.affinityMain}>
        <span className={styles.affinityValue}>{affinityPct}</span>
        <span className={styles.affinityUnit}>% uyum</span>
      </div>
      {hasLanes && (
        <div className={styles.overlaps}>
          <div className={styles.overlap}>
            <span
              className={styles.overlapValue}
              style={matchType === 'now' ? { color: 'var(--color-accent)' } : undefined}
            >
              {nowAffinityPct}
            </span>
            <span className={styles.overlapLabel}>Şu An</span>
          </div>
          <div className={styles.overlapDivider} aria-hidden="true" />
          <div className={styles.overlap}>
            <span
              className={styles.overlapValue}
              style={matchType === 'evergreen' ? { color: 'var(--color-accent)' } : undefined}
            >
              {evergreenAffinityPct}
            </span>
            <span className={styles.overlapLabel}>Değişmeyenler</span>
          </div>
          <div className={styles.overlapDivider} aria-hidden="true" />
          <div className={styles.overlap}>
            <span
              className={styles.overlapValue}
              style={matchType === 'rare' ? { color: 'var(--color-accent)' } : undefined}
            >
              {rareAffinityPct}
            </span>
            <span className={styles.overlapLabel}>Nadir Ortak</span>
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
        <span className={styles.requestedBadge}>İstek gönderildi</span>
      </div>
    )
  }
  return (
    <div className={styles.actions}>
      <Button
        variant="primary"
        size="sm"
        fullWidth
        loading={busy}
        onClick={() => onRequest(candidateId)}
        aria-label={`${displayName} ile tanış`}
      >
        Tanış
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        onClick={() => onPass(candidateId)}
        aria-label={`${displayName} kişisini geç`}
      >
        Geç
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
        matchType={slot.matchType}
        nowAffinityPct={slot.nowAffinityPct}
        evergreenAffinityPct={slot.evergreenAffinityPct}
        rareAffinityPct={slot.rareAffinityPct}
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
        <span className={styles.discoveryTag}>Keşif önerisi</span>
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
        <span className={styles.suggestAffinity}>
          <span className={styles.suggestAffinityValue}>
            {candidate.affinityPct}
          </span>
          <span className={styles.suggestAffinityUnit}>% uyum</span>
        </span>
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
