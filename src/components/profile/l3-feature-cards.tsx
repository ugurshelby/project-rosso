'use client'

import React from 'react'
import { Car, HeartHandshake, Compass, Moon, Sparkles, Activity } from 'lucide-react'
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

      <div className={styles.metricGrid}>
        <div className={styles.metricBox}>
          <span className={styles.metricValue}>Gece Otoyolu</span>
          <span className={styles.metricLabel}>Baskın Sürüş Modu</span>
        </div>
        <div className={styles.metricBox}>
          <span className={styles.metricValue}>124 BPM</span>
          <span className={styles.metricLabel}>Ortalama Seyir Temposu</span>
        </div>
        <div className={styles.metricBox}>
          <span className={styles.metricValue}>84.5 Saat</span>
          <span className={styles.metricLabel}>Toplam Yol Dinlemesi</span>
        </div>
      </div>

      <p className={styles.cardNote}>
        Teknik log kayıtlarından Bluetooth/CarPlay bağlantı süreleri ve sürüş dinleme ritimleri analiz edilir.
      </p>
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
 */
export function LikedSongsTimelineCard({ isUnlocked = false, likedCount = 3005 }: { isUnlocked?: boolean; likedCount?: number }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <HeartHandshake size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Beğeni Yolculuğu & Kütüphane</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>{likedCount.toLocaleString('tr-TR')} beğeni</span>
          <Sparkles size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.timelinePreview}>
        <div className={styles.timelineNode}>
          <span className={styles.nodeYear}>2019</span>
          <span className={styles.nodeTrack}>İlk Beğenilen: The Less I Know The Better</span>
        </div>
        <div className={styles.timelineNode}>
          <span className={styles.nodeYear}>2022</span>
          <span className={styles.nodeTrack}>En Hızlı Kütüphane Büyümesi: +420 Şarkı</span>
        </div>
        <div className={styles.timelineNode}>
          <span className={styles.nodeYear}>Bugün</span>
          <span className={styles.nodeTrack}>Tozlu Raflar: 48 unuttuğun eski favori</span>
        </div>
      </div>

      <p className={styles.cardNote}>
        Şarkıları kütüphanene ne zaman eklediğin, hangilerini çıkardığın ve zaman içindeki beğeni evrimin.
      </p>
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
 * 3. Spotify vs Rosso — Algoritmik Çıkarımlar (Inferences)
 */
export function InferencesComparisonCard({ isUnlocked = false }: { isUnlocked?: boolean }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <Compass size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Spotify vs Rosso: Çıkarımlar</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>Inferences.json</span>
          <Compass size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.contrastGrid}>
        <div className={styles.contrastBoxSpotify}>
          <span className={styles.contrastHeader}>Spotify Algoritması Seni Nasıl Görüyor?</span>
          <p className={styles.contrastText}>
            “Reklam Hedefleme: 25-34 Yaş / Pop & Workout / Haftasonu Parti Dinleyicisi”
          </p>
        </div>
        <div className={styles.contrastBoxRosso}>
          <span className={styles.contrastHeader}>Rosso DNA’sı Gerçekte Kim Olduğunu Söylüyor:</span>
          <p className={styles.contrastText}>
            “Gece Melankoli & 150+ Alt Tür Gezgini / Synthwave & Derin Elektronik Sadakati”
          </p>
        </div>
      </div>

      <p className={styles.cardNote}>
        Spotify’ın sana reklam satmak için çıkardığı etiketler ile Rosso’nun müzikal zevk haritası arasındaki uçurum.
      </p>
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
 * 4. Sessiz Küratör & Daylist Mood İmzaları (Sound Capsule / Daylist)
 */
export function SilentCuratorCard({ isUnlocked = false }: { isUnlocked?: boolean }) {
  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardTop}>
        <div className={styles.iconBadge}>
          <Moon size={16} className={styles.iconAccent} aria-hidden="true" />
          <span className={styles.cardTitle}>Sessiz Küratör & Daylist İmzaları</span>
        </div>
        <div className={styles.metaStatWrap}>
          <span className={styles.metaStat}>Saatlik Algoritmik İzler</span>
          <Moon size={13} className={styles.topRightIcon} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.daylistGrid}>
        <div className={styles.daylistSegment}>
          <span className={styles.segmentTime}>08:00 – 11:30</span>
          <span className={styles.segmentTitle}>Lo-Fi Morning Solitude</span>
        </div>
        <div className={styles.daylistSegment}>
          <span className={styles.segmentTime}>14:00 – 17:00</span>
          <span className={styles.segmentTitle}>Deep Focus Synthesizer</span>
        </div>
        <div className={styles.daylistSegment}>
          <span className={styles.segmentTime}>23:00 – 02:30</span>
          <span className={styles.segmentTitle}>Liminal Night Wanderer</span>
        </div>
      </div>

      <p className={styles.cardNote}>
        Günün her evresinde algoritmaların ruh hâline göre ürettiği daylist başlıkları ve müzikal duygu haritan.
      </p>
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
