'use client'

import React from 'react'
import { Car, HeartHandshake, Compass, Moon, Sparkles, Activity, Sun, Sunset } from 'lucide-react'
import { LockedPreview } from '@/components/ui/locked-preview'
import styles from './l3-feature-cards.module.css'

interface L3FeatureCardsProps {
  isUnlocked?: boolean
  carSessionsCount?: number
  likedSongsCount?: number
  className?: string
}

/**
 * 1. Araba Sürüş Ritüeli (car_sessions)
 * Sol: İkon + Sürüş Modu, Sağ: 2 kutu (BPM + Toplam Süre). Tek satır künye.
 */
export function CarSessionsCard({ isUnlocked = false, sessionCount = 114 }: { isUnlocked?: boolean; sessionCount?: number }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <Car size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Araba Sürüş Ritüeli</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>{sessionCount} seans</span>
          <Activity size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.carLayout}>
        <div className={styles.carModeHero}>
          <span className={styles.carModeLabel}>Baskın Sürüş Modu</span>
          <span className={styles.carModeTitle}>Gece Otoyolu</span>
        </div>

        <div className={styles.carStatPair}>
          <div className={styles.carMiniBox}>
            <span className={styles.carMiniValue}>124 BPM</span>
            <span className={styles.carMiniLabel}>Seyir Temposu</span>
          </div>
          <div className={styles.carMiniBox}>
            <span className={styles.carMiniValue}>84.5h</span>
            <span className={styles.carMiniLabel}>Toplam Yol</span>
          </div>
        </div>
      </div>

      <div className={styles.cardImprint}>
        <span>Bluetooth & CarPlay seyir telemetrisi</span>
      </div>
    </div>
  )

  if (!isUnlocked) {
    return (
      <LockedPreview
        badgeLabel="Katman 3 · Teknik Kayıt ZIP’i ile Açılır"
        title="Araba Sürüş Ritüeli"
        description="Teknik log verileriyle araç içi dinlemelerin, gece sürüş seansların ve yol karakterin deşifre edilir."
        ctaText="Hesap Verilerini Yükle"
        href="/data"
      >
        {content}
      </LockedPreview>
    )
  }

  return <div className={styles.unlockedContainer}>{content}</div>
}

/**
 * 2. Beğeni Yolculuğu & Kütüphane Evrimi (liked_songs_events)
 * Dikey kronolojik timeline çizgisi (ince mor/beyaz cam hat), yanında şarkı rozetleri.
 */
export function LikedSongsTimelineCard({ isUnlocked = false, likedCount = 3005 }: { isUnlocked?: boolean; likedCount?: number }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <HeartHandshake size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Beğeni Yolculuğu</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>{likedCount.toLocaleString('tr-TR')} beğeni</span>
          <Sparkles size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.verticalTimeline}>
        <div className={styles.timelineSpine} aria-hidden="true" />

        <div className={styles.timelineItem}>
          <div className={styles.timelineDot} />
          <div className={styles.timelineBody}>
            <span className={styles.timelineYear}>2019</span>
            <div className={styles.songBadge}>
              <span className={styles.songBadgeTag}>İlk Beğeni</span>
              <span className={styles.songBadgeName}>The Less I Know The Better</span>
            </div>
          </div>
        </div>

        <div className={styles.timelineItem}>
          <div className={styles.timelineDot} />
          <div className={styles.timelineBody}>
            <span className={styles.timelineYear}>2022</span>
            <div className={styles.songBadge}>
              <span className={styles.songBadgeTag}>Zirve Büyüme</span>
              <span className={styles.songBadgeName}>+420 Yeni Parça</span>
            </div>
          </div>
        </div>

        <div className={styles.timelineItem}>
          <div className={`${styles.timelineDot} ${styles.timelineDotActive}`} />
          <div className={styles.timelineBody}>
            <span className={styles.timelineYear}>Bugün</span>
            <div className={styles.songBadge}>
              <span className={styles.songBadgeTag}>Tozlu Raflar</span>
              <span className={styles.songBadgeName}>48 unuttuğun eski favori</span>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.cardImprint}>
        <span>Kütüphane ekleme & beğeni evrimi</span>
      </div>
    </div>
  )

  if (!isUnlocked) {
    return (
      <LockedPreview
        badgeLabel="Katman 3 · Hesap Verisi ZIP’i ile Açılır"
        title="Beğeni Yolculuğu"
        description="Account Data ZIP'i ile kütüphanene ekleyip unuttuğun şarkılar ve beğeni kronolojin canlanır."
        ctaText="Hesap Verilerini Yükle"
        href="/data"
      >
        {content}
      </LockedPreview>
    )
  }

  return <div className={styles.unlockedContainer}>{content}</div>
}

/**
 * 3. Spotify vs Rosso — Algoritmik Çıkarımlar (Ayna Tezatı)
 * İki sütunlu cam panel; sol taraf "Spotify Algoritması (Kalıp)", sağ taraf "Rosso Karakteri (Gerçek)".
 */
export function InferencesComparisonCard({ isUnlocked = false }: { isUnlocked?: boolean }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <Compass size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Spotify vs Rosso</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>Ayna Tezatı</span>
          <Compass size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.contrastDualPanel}>
        <div className={styles.contrastSideLeft}>
          <div className={styles.contrastSideHeader}>
            <span className={styles.contrastSourceTag}>Spotify</span>
            <span className={styles.contrastSourceSub}>Reklam Algoritması</span>
          </div>
          <p className={styles.contrastSideText}>
            25-34 Pop, Workout & Hafta Sonu Parti Dinleyicisi
          </p>
        </div>

        <div className={styles.contrastDivider} aria-hidden="true" />

        <div className={styles.contrastSideRight}>
          <div className={styles.contrastSideHeader}>
            <span className={styles.contrastSourceTagRosso}>Rosso DNA</span>
            <span className={styles.contrastSourceSub}>Müzik Karakteri</span>
          </div>
          <p className={styles.contrastSideTextRosso}>
            Gece Melankolisi, 150+ Alt Tür & Synthwave Sadakati
          </p>
        </div>
      </div>

      <div className={styles.cardImprint}>
        <span>Inferences.json ticari profil tezatı</span>
      </div>
    </div>
  )

  if (!isUnlocked) {
    return (
      <LockedPreview
        badgeLabel="Katman 3 · Inferences Verisi ile Açılır"
        title="Spotify vs Rosso — Çıkarımlar"
        description="Spotify'ın ticari reklam algoritmasının senin hakkında uydurduğu tahminler ile gerçek müzik kimliğinin karşılaştırması."
        ctaText="Hesap Verilerini Yükle"
        href="/data"
      >
        {content}
      </LockedPreview>
    )
  }

  return <div className={styles.unlockedContainer}>{content}</div>
}

/**
 * 4. Sessiz Küratör & Gün Ritmi
 * 3 zaman dilimi (Sabah / Öğle / Gece) yatay cam haplar halinde dizilsin, daylist duygu etiketleri parlayan badge olarak yer alsın.
 */
export function SilentCuratorCard({ isUnlocked = false }: { isUnlocked?: boolean }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <Moon size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Sessiz Küratör & Gün Ritmi</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>Daylist İmzaları</span>
          <Sparkles size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.daylistHorizontalPills}>
        <div className={styles.daylistPill}>
          <div className={styles.daylistPillHeader}>
            <Sun size={12} className={styles.daylistIcon} aria-hidden="true" />
            <span className={styles.daylistTime}>08:00 – 11:30</span>
          </div>
          <div className={styles.daylistBadge}>
            Lo-Fi Solitude
          </div>
        </div>

        <div className={styles.daylistPill}>
          <div className={styles.daylistPillHeader}>
            <Sunset size={12} className={styles.daylistIcon} aria-hidden="true" />
            <span className={styles.daylistTime}>14:00 – 17:00</span>
          </div>
          <div className={styles.daylistBadge}>
            Deep Focus Synth
          </div>
        </div>

        <div className={styles.daylistPill}>
          <div className={styles.daylistPillHeader}>
            <Moon size={12} className={styles.daylistIconAccent} aria-hidden="true" />
            <span className={styles.daylistTime}>23:00 – 02:30</span>
          </div>
          <div className={`${styles.daylistBadge} ${styles.daylistBadgeGlow}`}>
            Liminal Night
          </div>
        </div>
      </div>

      <div className={styles.cardImprint}>
        <span>Saatlik algoritmik duygu imzaları</span>
      </div>
    </div>
  )

  if (!isUnlocked) {
    return (
      <LockedPreview
        badgeLabel="Katman 3 · Daylist & Kapsül ile Açılır"
        title="Sessiz Küratör & Daylist"
        description="Günün farklı saatlerinde Spotify algoritmalarının senin için ürettiği mikro-mood kapsülleri."
        ctaText="Hesap Verilerini Yükle"
        href="/data"
      >
        {content}
      </LockedPreview>
    )
  }

  return <div className={styles.unlockedContainer}>{content}</div>
}

/**
 * Tüm L3 kartlarını grid olarak render eden birleşik vitrin
 */
export function L3FeatureCardsGrid({
  isUnlocked = false,
  carSessionsCount,
  likedSongsCount,
  className,
}: L3FeatureCardsProps) {
  return (
    <div className={[styles.grid, className ?? ''].filter(Boolean).join(' ')}>
      <CarSessionsCard isUnlocked={isUnlocked} sessionCount={carSessionsCount} />
      <LikedSongsTimelineCard isUnlocked={isUnlocked} likedCount={likedSongsCount} />
      <InferencesComparisonCard isUnlocked={isUnlocked} />
      <SilentCuratorCard isUnlocked={isUnlocked} />
    </div>
  )
}
