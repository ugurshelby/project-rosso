'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Music2, Users, MessageCircle, MessageSquare, UserPlus, UserCheck, Settings2, RotateCw, Send } from 'lucide-react'
import type { PublicProfile } from '@/lib/social/profile'
import { CoverArt } from '@/components/media/cover-art'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { ReportBlockMenu } from '@/components/social/report-block-menu'
import {
  followUser,
  unfollowUser,
  sendComment,
  openConversation,
} from '@/lib/social/profile-actions'
import styles from './profile-hero-card.module.css'

interface ProfileHeroCardProps {
  profile: PublicProfile
}

// FAZ SOCIAL S3 — İki yüzlü flip profil kartı (EK A).
//   Fotoğraf her iki yüzde AYNI konum/boyutta sabit (kartın üst bölümü).
//   ÖN: müzik kimliği (identity + top-5 toggle + dinleme dakikası).
//   ARKA: sosyal (takipçi/takip + Takip Et + Message/Comment).
//   prefers-reduced-motion → flip animasyonu yok; buton yine iki yüzü değiştirir
//   ama anlık geçişle (CSS'te transition kapalı). Erişilebilirlik: aria-hidden
//   arka yüzde/ön yüzde flip durumuna göre; buton flip'i tetikler.
export function ProfileHeroCard({ profile }: ProfileHeroCardProps) {
  const [flipped, setFlipped] = useState(false)

  const displayName = profile.displayName ?? profile.username
  const avatarLabel = displayName.charAt(0).toUpperCase()

  return (
    <div className={styles.stage}>
      <div className={`${styles.card} ${flipped ? styles.flipped : ''}`}>
        {/* ── ÖN YÜZ — müzik kimliği ── */}
        <FrontFace
          profile={profile}
          displayName={displayName}
          avatarLabel={avatarLabel}
          hidden={flipped}
          onFlip={() => setFlipped(true)}
        />
        {/* ── ARKA YÜZ — sosyal ── */}
        <BackFace
          profile={profile}
          displayName={displayName}
          avatarLabel={avatarLabel}
          hidden={!flipped}
          onFlip={() => setFlipped(false)}
        />
      </div>
    </div>
  )
}

function Avatar({ url, label }: { url: string | null; label: string }) {
  return (
    <div className={styles.avatar}>
      {url ? (
        // Private bucket signed URL — Next Image gerekmez, doğrudan img.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className={styles.avatarImg} draggable={false} />
      ) : (
        <span className={styles.avatarFallback} aria-hidden="true">
          {label}
        </span>
      )}
    </div>
  )
}

function FrontFace({
  profile,
  displayName,
  avatarLabel,
  hidden,
  onFlip,
}: {
  profile: PublicProfile
  displayName: string
  avatarLabel: string
  hidden: boolean
  onFlip: () => void
}) {
  const [mode, setMode] = useState<'artists' | 'tracks'>('artists')

  return (
    <section
      className={`${styles.face} ${styles.front}`}
      aria-hidden={hidden}
      inert={hidden}
    >
      <button
        type="button"
        className={styles.flipBtn}
        onClick={onFlip}
        aria-label="Kartı çevir — sosyal bilgiler"
      >
        <RotateCw size={16} strokeWidth={1.5} />
      </button>

      <Avatar url={profile.avatarUrl} label={avatarLabel} />

      <h1 className={styles.name}>{displayName}</h1>
      <p className={styles.handle}>@{profile.username}</p>

      {profile.identityWords.length > 0 && (
        <ul className={styles.identityWords} aria-label="Müzikal kimlik">
          {profile.identityWords.slice(0, 4).map((word) => (
            <li key={word} className={styles.identityWord}>
              {word}
            </li>
          ))}
        </ul>
      )}

      {/* Top-5 toggle: sanatçı / şarkı */}
      {(profile.topArtists.length > 0 || profile.topTracks.length > 0) && (
        <div className={styles.top}>
          <div className={styles.toggle} role="tablist" aria-label="Top-5 türü">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'artists'}
              className={`${styles.toggleBtn} ${mode === 'artists' ? styles.toggleActive : ''}`}
              onClick={() => setMode('artists')}
            >
              Sanatçılar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'tracks'}
              className={`${styles.toggleBtn} ${mode === 'tracks' ? styles.toggleActive : ''}`}
              onClick={() => setMode('tracks')}
            >
              Şarkılar
            </button>
          </div>

          {mode === 'artists' ? (
            <ol className={styles.topList}>
              {profile.topArtists.map((artist, i) => (
                <li key={artist} className={styles.topRow}>
                  <span className={styles.topRank}>{String(i + 1).padStart(2, '0')}</span>
                  <CoverArt
                    kind="artist"
                    id={artist}
                    size={32}
                    rounded
                    alt=""
                    fallback={<Music2 size={14} strokeWidth={1.5} />}
                  />
                  <span className={styles.topName}>{artist}</span>
                </li>
              ))}
              {profile.topArtists.length === 0 && (
                <li className={styles.topEmpty}>Henüz yeterli veri yok.</li>
              )}
            </ol>
          ) : (
            <ol className={styles.topList}>
              {profile.topTracks.map((track, i) => (
                <li key={`${track.rank}-${track.title}`} className={styles.topRow}>
                  <span className={styles.topRank}>{String(i + 1).padStart(2, '0')}</span>
                  <CoverArt
                    kind="track"
                    id={track.trackId ?? track.title ?? ''}
                    size={32}
                    rounded
                    alt=""
                    fallback={<Music2 size={14} strokeWidth={1.5} />}
                  />
                  <span className={styles.topInfo}>
                    <span className={styles.topName}>{track.title ?? '—'}</span>
                    <span className={styles.topSub}>{track.artist ?? '—'}</span>
                  </span>
                </li>
              ))}
              {profile.topTracks.length === 0 && (
                <li className={styles.topEmpty}>Henüz yeterli veri yok.</li>
              )}
            </ol>
          )}
        </div>
      )}

      {/* Son 1 yıl dinleme dakikası */}
      <div className={styles.metric}>
        <span className={styles.metricValue}>
          {profile.listeningMinutes != null
            ? profile.listeningMinutes.toLocaleString('tr-TR')
            : '—'}
        </span>
        <span className={styles.metricLabel}>dakika · son 1 yıl</span>
      </div>
    </section>
  )
}

function BackFace({
  profile,
  displayName,
  avatarLabel,
  hidden,
  onFlip,
}: {
  profile: PublicProfile
  displayName: string
  avatarLabel: string
  hidden: boolean
  onFlip: () => void
}) {
  return (
    <section
      className={`${styles.face} ${styles.back}`}
      aria-hidden={hidden}
      inert={hidden}
    >
      <button
        type="button"
        className={styles.flipBtn}
        onClick={onFlip}
        aria-label="Kartı çevir — müzik kimliği"
      >
        <RotateCw size={16} strokeWidth={1.5} />
      </button>

      <Avatar url={profile.avatarUrl} label={avatarLabel} />

      <h2 className={styles.name}>{displayName}</h2>
      <p className={styles.handle}>@{profile.username}</p>

      {profile.bio && <p className={styles.bio}>{profile.bio}</p>}

      {/* Takipçi / takip sayıları */}
      <div className={styles.counts}>
        <div className={styles.count}>
          <span className={styles.countValue}>
            {profile.followerCount.toLocaleString('tr-TR')}
          </span>
          <span className={styles.countLabel}>Takipçi</span>
        </div>
        <div className={styles.countDivider} aria-hidden="true" />
        <div className={styles.count}>
          <span className={styles.countValue}>
            {profile.followingCount.toLocaleString('tr-TR')}
          </span>
          <span className={styles.countLabel}>Takip</span>
        </div>
      </div>

      <ProfileActions profile={profile} displayName={displayName} />
    </section>
  )
}

function ProfileActions({
  profile,
  displayName,
}: {
  profile: PublicProfile
  displayName: string
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [pending, startTransition] = useTransition()
  const [following, setFollowing] = useState(profile.isFollowing)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentBody, setCommentBody] = useState('')

  const messageIsUnlocked = profile.isMutual

  if (profile.isSelf) {
    return (
      <div className={styles.actions}>
        <a href="/profile" className={`${styles.action} ${styles.actionPrimary}`}>
          <Settings2 size={16} strokeWidth={1.5} />
          Profili Düzenle
        </a>
      </div>
    )
  }

  function onToggleFollow() {
    startTransition(async () => {
      const res = following
        ? await unfollowUser(profile.userId)
        : await followUser(profile.userId)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      setFollowing(!following)
      // Takip karşılıklı hale geldiyse sohbet arka planda açıldı; kart yenilensin.
      router.refresh()
    })
  }

  function onMessage() {
    startTransition(async () => {
      const res = await openConversation(profile.userId)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      router.push(`/messages/${res.data.conversationId}`)
    })
  }

  function onSendComment() {
    const body = commentBody.trim()
    if (!body) return
    startTransition(async () => {
      const res = await sendComment(profile.userId, body)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      setCommentOpen(false)
      setCommentBody('')
      toast('success', 'Tanışma mesajın gönderildi.')
    })
  }

  return (
    <>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.action} ${styles.actionPrimary}`}
          onClick={onToggleFollow}
          disabled={pending}
          aria-label={following ? 'Takibi bırak' : 'Takip et'}
        >
          {following ? (
            <>
              <UserCheck size={16} strokeWidth={1.5} />
              Takip Ediliyor
            </>
          ) : (
            <>
              <UserPlus size={16} strokeWidth={1.5} />
              Takip Et
            </>
          )}
        </button>
        <button
          type="button"
          className={`${styles.action} ${styles.actionSecondary}`}
          onClick={messageIsUnlocked ? onMessage : () => setCommentOpen(true)}
          disabled={pending}
          aria-label={messageIsUnlocked ? 'Mesaj gönder' : 'Tanışma mesajı gönder'}
        >
          {messageIsUnlocked ? (
            <>
              <MessageCircle size={16} strokeWidth={1.5} />
              Mesaj
            </>
          ) : (
            <>
              <MessageSquare size={16} strokeWidth={1.5} />
              Tanış
            </>
          )}
        </button>
      </div>

      {!messageIsUnlocked && (
        <p className={styles.hint}>
          <Users size={12} strokeWidth={1.5} />
          Karşılıklı takip mesajı açar.
        </p>
      )}

      <div className={styles.moderation}>
        <ReportBlockMenu
          targetUserId={profile.userId}
          targetType="profile"
          targetName={displayName}
          onBlocked={() => router.push('/discover')}
        />
      </div>

      {/* Tanışma (comment) modalı */}
      <Modal
        open={commentOpen}
        onClose={() => setCommentOpen(false)}
        title={`${displayName} ile tanış`}
      >
        <p className={styles.commentHint}>
          Kısa, saygılı bir tanışma mesajı yaz. Karşı taraf kabul ederse sohbet açılır.
        </p>
        <textarea
          className={styles.commentInput}
          value={commentBody}
          onChange={(e) => setCommentBody(e.target.value.slice(0, 500))}
          rows={4}
          maxLength={500}
          placeholder="Ortak dinlediğiniz bir sanatçıdan bahsedebilirsin…"
          aria-label="Tanışma mesajı"
        />
        <div className={styles.commentActions}>
          <span className={styles.commentCount}>{commentBody.length}/500</span>
          <Button
            variant="primary"
            onClick={onSendComment}
            loading={pending}
            disabled={commentBody.trim().length === 0 || pending}
          >
            <Send size={15} strokeWidth={1.5} />
            Gönder
          </Button>
        </div>
      </Modal>
    </>
  )
}
