'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Music2, Users, MessageCircle, MessageSquare, UserPlus, UserCheck,
  Send, ChevronLeft, ChevronRight, Clock,
} from 'lucide-react'
import type { PublicProfile } from '@/lib/social/profile'
import { CoverArt } from '@/components/media/cover-art'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { ReportBlockMenu } from '@/components/social/report-block-menu'
import { ShareButton } from '@/components/social/share-button'
import {
  followUser, unfollowUser, sendComment, openConversation,
} from '@/lib/social/profile-actions'
import styles from './public-profile-view.module.css'

/**
 * Zengin public profil sayfası (/u/[username]) — flip kart yerine tam sayfa.
 * Kaydırılabilir foto galerisi + kimlik + top şarkı/sanatçı + dinleme + tür.
 * Aksiyon butonları YALNIZ başkasının profilinde (isSelf değilse) görünür.
 */
export function PublicProfileView({ profile }: { profile: PublicProfile }) {
  const displayName = profile.displayName ?? profile.username

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <Gallery photos={profile.photoUrls} name={displayName} />

        <div className={styles.heroBody}>
          <div className={styles.heroHead}>
            <h1 className={styles.name}>{displayName}</h1>
            <p className={styles.handle}>@{profile.username}</p>
            <div className={styles.metaRow}>
              {profile.age != null && <span className={styles.metaChip}>{profile.age}</span>}
              {profile.gender && <span className={styles.metaChip}>{profile.gender}</span>}
              {profile.dominantGenre && (
                <span className={`${styles.metaChip} ${styles.metaChipAccent}`}>{profile.dominantGenre}</span>
              )}
            </div>
          </div>

          {profile.bio && <p className={styles.bio}>{profile.bio}</p>}

          <div className={styles.counts}>
            <span className={styles.count}><strong>{profile.followerCount.toLocaleString('tr-TR')}</strong> Takipçi</span>
            <span className={styles.countDot} aria-hidden>·</span>
            <span className={styles.count}><strong>{profile.followingCount.toLocaleString('tr-TR')}</strong> Takip</span>
          </div>

          {/* Aksiyonlar — takip/mesaj yalnız başkasının profilinde; paylaş her zaman */}
          {profile.isSelf ? (
            <div className={styles.actions}>
              <ShareButton username={profile.username} displayName={displayName} />
            </div>
          ) : (
            <ProfileActions profile={profile} displayName={displayName} />
          )}
        </div>
      </div>

      {/* ── İçerik kartları ── */}
      <div className={styles.grid}>
        {profile.identityWords.length > 0 && (
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Müzikal Kimlik</h2>
            <ul className={styles.identityWords}>
              {profile.identityWords.slice(0, 5).map((w) => (
                <li key={w} className={styles.identityWord}>{w}</li>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Dinleme</h2>
          <div className={styles.metric}>
            <Clock size={18} strokeWidth={1.5} className={styles.metricIcon} />
            <span className={styles.metricValue}>
              {profile.listeningMinutes != null
                ? profile.listeningMinutes.toLocaleString('tr-TR')
                : '—'}
            </span>
            <span className={styles.metricLabel}>dakika · son 1 yıl</span>
          </div>
        </section>

        {profile.topArtists.length > 0 && (
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>En Çok Dinlenen Sanatçılar</h2>
            <ol className={styles.list}>
              {profile.topArtists.map((artist, i) => (
                <li key={artist} className={styles.listRow}>
                  <span className={styles.rank}>{String(i + 1).padStart(2, '0')}</span>
                  <CoverArt kind="artist" id={artist} size={36} rounded alt=""
                    fallback={<Music2 size={15} strokeWidth={1.5} />} />
                  <span className={styles.listName}>{artist}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {profile.topTracks.length > 0 && (
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>En Çok Dinlenen Şarkılar</h2>
            <ol className={styles.list}>
              {profile.topTracks.map((track) => (
                <li key={`${track.rank}-${track.title}`} className={styles.listRow}>
                  <span className={styles.rank}>{String(track.rank).padStart(2, '0')}</span>
                  <CoverArt kind="track" id={track.trackId ?? track.title ?? ''} size={36} rounded alt=""
                    fallback={<Music2 size={15} strokeWidth={1.5} />} />
                  <span className={styles.listInfo}>
                    <span className={styles.listName}>{track.title ?? '—'}</span>
                    <span className={styles.listSub}>{track.artist ?? '—'}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {profile.topGenres.length > 0 && (
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Tür Haritası</h2>
            <div className={styles.genreBars}>
              {profile.topGenres.map(({ genre, weight }) => {
                const max = profile.topGenres[0]?.weight || 1
                const pct = Math.round((weight / max) * 100)
                return (
                  <div key={genre} className={styles.genreRow}>
                    <span className={styles.genreLabel}>{genre}</span>
                    <span className={styles.genreTrack} aria-hidden>
                      <span className={styles.genreFill} style={{ width: `${pct}%` }} />
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

/* ── Kaydırılabilir foto galerisi ── */
function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const [idx, setIdx] = useState(0)
  const startX = useRef<number | null>(null)
  const has = photos.length > 0
  const count = photos.length

  function go(next: number) {
    setIdx(((next % count) + count) % count)
  }
  function onTouchStart(e: React.TouchEvent) { startX.current = e.touches[0]?.clientX ?? null }
  function onTouchEnd(e: React.TouchEvent) {
    if (startX.current == null) return
    const dx = (e.changedTouches[0]?.clientX ?? 0) - startX.current
    if (Math.abs(dx) > 40) go(dx < 0 ? idx + 1 : idx - 1)
    startX.current = null
  }

  return (
    <div className={styles.gallery}>
      <div
        className={styles.galleryFrame}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {has ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photos[idx]} alt={`${name} fotoğraf ${idx + 1}`} className={styles.galleryImg} draggable={false} />
        ) : (
          <span className={styles.galleryFallback} aria-hidden>{name.charAt(0).toUpperCase()}</span>
        )}

        {count > 1 && (
          <>
            <button type="button" className={`${styles.navBtn} ${styles.navPrev}`} onClick={() => go(idx - 1)} aria-label="Önceki fotoğraf">
              <ChevronLeft size={20} />
            </button>
            <button type="button" className={`${styles.navBtn} ${styles.navNext}`} onClick={() => go(idx + 1)} aria-label="Sonraki fotoğraf">
              <ChevronRight size={20} />
            </button>
            <div className={styles.dots} role="tablist" aria-label="Fotoğraflar">
              {photos.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === idx}
                  aria-label={`Fotoğraf ${i + 1}`}
                  className={`${styles.dot} ${i === idx ? styles.dotActive : ''}`}
                  onClick={() => setIdx(i)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ── Aksiyonlar (takip/tanış/mesaj/engelle-bildir) ── */
function ProfileActions({ profile, displayName }: { profile: PublicProfile; displayName: string }) {
  const router = useRouter()
  const { toast } = useToast()
  const [pending, startTransition] = useTransition()
  const [following, setFollowing] = useState(profile.isFollowing)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentBody, setCommentBody] = useState('')

  const messageIsUnlocked = profile.isMutual

  function onToggleFollow() {
    startTransition(async () => {
      const res = following ? await unfollowUser(profile.userId) : await followUser(profile.userId)
      if (!res.ok) { toast('error', res.error); return }
      setFollowing(!following)
      router.refresh()
    })
  }
  function onMessage() {
    startTransition(async () => {
      const res = await openConversation(profile.userId)
      if (!res.ok) { toast('error', res.error); return }
      router.push(`/messages/${res.data.conversationId}`)
    })
  }
  function onSendComment() {
    const body = commentBody.trim()
    if (!body) return
    startTransition(async () => {
      const res = await sendComment(profile.userId, body)
      if (!res.ok) { toast('error', res.error); return }
      setCommentOpen(false); setCommentBody('')
      toast('success', 'Tanışma mesajın gönderildi.')
    })
  }

  return (
    <>
      <div className={styles.actions}>
        <button type="button" className={`${styles.action} ${styles.actionPrimary}`}
          onClick={onToggleFollow} disabled={pending}
          aria-label={following ? 'Takibi bırak' : 'Takip et'}>
          {following ? <><UserCheck size={16} strokeWidth={1.5} />Takip Ediliyor</>
                     : <><UserPlus size={16} strokeWidth={1.5} />Takip Et</>}
        </button>
        <button type="button" className={`${styles.action} ${styles.actionSecondary}`}
          onClick={messageIsUnlocked ? onMessage : () => setCommentOpen(true)} disabled={pending}
          aria-label={messageIsUnlocked ? 'Mesaj gönder' : 'Tanışma mesajı gönder'}>
          {messageIsUnlocked ? <><MessageCircle size={16} strokeWidth={1.5} />Mesaj</>
                             : <><MessageSquare size={16} strokeWidth={1.5} />Tanış</>}
        </button>
        <ShareButton username={profile.username} displayName={displayName} variant="ghost" />
        <ReportBlockMenu
          targetUserId={profile.userId}
          targetType="profile"
          targetName={displayName}
          onBlocked={() => router.push('/discover')}
        />
      </div>

      {!messageIsUnlocked && (
        <p className={styles.hint}><Users size={12} strokeWidth={1.5} />Karşılıklı takip mesajı açar.</p>
      )}

      <Modal open={commentOpen} onClose={() => setCommentOpen(false)} title={`${displayName} ile tanış`}>
        <p className={styles.commentHint}>Kısa, saygılı bir tanışma mesajı yaz. Karşı taraf kabul ederse sohbet açılır.</p>
        <textarea className={styles.commentInput} value={commentBody}
          onChange={(e) => setCommentBody(e.target.value.slice(0, 500))}
          rows={4} maxLength={500} placeholder="Ortak dinlediğiniz bir sanatçıdan bahsedebilirsin…"
          aria-label="Tanışma mesajı" />
        <div className={styles.commentActions}>
          <span className={styles.commentCount}>{commentBody.length}/500</span>
          <Button variant="primary" onClick={onSendComment} loading={pending}
            disabled={commentBody.trim().length === 0 || pending}>
            <Send size={15} strokeWidth={1.5} />Gönder
          </Button>
        </div>
      </Modal>
    </>
  )
}
