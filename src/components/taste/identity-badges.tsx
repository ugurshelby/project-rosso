'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { getIdentityWordMeaning, displayIdentityWord } from '@/lib/social/identity-word-meanings'
import { Compass, Infinity as InfinityIcon, Sparkles, ChevronRight, Layers } from 'lucide-react'
import styles from './identity-badges.module.css'

interface IdentityBadgesProps {
  words: string[]
  blurb?: string | null
  coveragePct?: number
  isMature?: boolean
  /**
   * Kişiye özel yorumlar (Katman D, AI): kimlik kelimesi → kullanıcının kendi sinyallerine
   * dayanan 1-2 cümle. Kelime için yorum yoksa elle küratlı `SHORT_ESSENCE` yedeği çizilir.
   */
  comments?: Record<string, string> | null
}

const SHORT_ESSENCE: Record<string, string> = {
  Deep: 'Genişlik değil derinlik; sevilen çekirdeğe sadakat.',
  Explorer: 'Sürekli yeni arayışı; kütüphane durmaksızın büyür.',
  Patient: 'Şarkıyı atlamadan sonuna kadar dinleme sabrı.',
  Skipper: 'Zaman kıymetli; sarmayan parçayı anında geçme.',
  'In the Flow': 'Kontrolü rastgele akışa ve akıntıya bırakma.',
  'In Control': 'Sırayı ve anı bizzat inşa etme iradesi.',
  Loyal: 'Yıllardır aynı omurgaya dönme; şarkılarla yaşlanma.',
  'Come and Go': 'Kökler sağlam, kapı açık; yeniyle eski bir arada.',
  'Always Forward': 'Nadir geri bakış; müzik daima ileri dönük.',
  Dawn: 'Müzik sabahın ilk uyanış sesi.',
  Midday: 'Günün ortasında, molalarda kurulan ritim.',
  Twilight: 'Akşamın çöküşüyle başlayan dinleme seansı.',
  'Night Owl': 'Şehir uyurken gecenin karanlığında beliren zevk.',
  Constant: 'Belirli bir saate bağlı değil; gün boyu kesintisiz eşlik.',
}

function getAxisIcon(axis?: string) {
  switch (axis) {
    case 'Behavior':
      return <Compass size={13} className={styles.axisIcon} aria-hidden />
    case 'Bond':
      return <InfinityIcon size={13} className={styles.axisIcon} aria-hidden />
    case 'Ritual':
      return <Sparkles size={13} className={styles.axisIcon} aria-hidden />
    default:
      return <Layers size={13} className={styles.axisIcon} aria-hidden />
  }
}

function getAxisLabel(axis?: string) {
  switch (axis) {
    case 'Behavior':
      return 'DAVRANIŞ · BEHAVIOR'
    case 'Bond':
      return 'İLİŞKİ · BOND'
    case 'Ritual':
      return 'RİTÜEL · RITUAL'
    default:
      return axis ?? 'KİMLİK'
  }
}

export function IdentityBadges({ words, blurb, coveragePct, isMature, comments }: IdentityBadgesProps) {
  const [openWord, setOpenWord] = useState<string | null>(null)

  if (!words || words.length === 0) return null

  const growing = isMature === false && (coveragePct ?? 0) < 90

  return (
    <section className={styles.section} aria-label="Müzikal Kimlik Boyutları">
      <header className={styles.header}>
        <div className={styles.eyebrowRow}>
          <span className={styles.eyebrow}>Müzikal Kimlik Sistemi</span>
          <span className={styles.eyebrowTag}>3 Temel Eksen</span>
        </div>
        <h3 className={styles.title}>Karakterinin 3 Taşı</h3>
        <p className={styles.hint}>
          Rosso dinleme alışkanlıklarını 3 felsefi eksende çözer. Derin anlamını ve arka planını görmek için karta dokun.
        </p>
      </header>

      <ul className={styles.badges}>
        {words.map((word) => {
          const meaning = getIdentityWordMeaning(word)
          const essence =
            comments?.[word] ?? SHORT_ESSENCE[word] ?? meaning?.meaning ?? 'Bu boyut kütüphaneni nasıl dinlediğini tanımlar.'

          return (
            <li key={word} className={styles.badgeItem}>
              <button
                type="button"
                className={styles.badge}
                onClick={() => setOpenWord(word)}
                aria-label={`${displayIdentityWord(word)} boyutu hakkında detaylı bilgi al`}
              >
                <span className={styles.badgeGlow} aria-hidden />
                
                {/* Top Row: Axis Label + Glyphs */}
                <div className={styles.badgeTopRow}>
                  <div className={styles.badgeAxisWrap}>
                    {getAxisIcon(meaning?.axis)}
                    <span className={styles.badgeAxis}>{getAxisLabel(meaning?.axis)}</span>
                  </div>
                  <div className={styles.badgeArrowWrap} aria-hidden>
                    <ChevronRight size={14} className={styles.badgeArrow} />
                  </div>
                </div>

                {/* Center: Luminous Word */}
                <div className={styles.badgeBody}>
                  <span className={styles.badgeWord}>{displayIdentityWord(word)}</span>
                  <p className={styles.badgeEssence}>{essence}</p>
                </div>

                <div className={styles.badgeFooter}>
                  <span className={styles.badgeExploreText}>Detayı gör</span>
                  <span className={styles.badgeExploreDot} aria-hidden />
                </div>
              </button>
            </li>
          )
        })}
      </ul>

      {blurb && <p className={styles.blurb}>{blurb}</p>}
      {growing && (
        <p className={styles.growing} role="status">
          Dinleme geçmişin ve kütüphanen işlendikçe kimliğin yeni katmanlarla derinleşir.
        </p>
      )}

      <Modal open={openWord !== null} onClose={() => setOpenWord(null)} title={openWord ?? ''}>
        {openWord && (() => {
          const meaning = getIdentityWordMeaning(openWord)
          return (
            <div className={styles.wordPanel}>
              <div className={styles.modalAxisBadge}>
                {getAxisIcon(meaning?.axis)}
                <span className={styles.modalAxisText}>{getAxisLabel(meaning?.axis)}</span>
              </div>
              <h4 className={styles.modalWordTitle}>{displayIdentityWord(openWord)}</h4>
              {comments?.[openWord] ? <p className={styles.wordPersonal}>{comments[openWord]}</p> : null}
              <p className={styles.wordMeaning}>
                {meaning?.meaning ?? 'Bu kelimenin edebi açıklaması henüz eklenmedi.'}
              </p>
              <div className={styles.modalFooterNote}>
                <span>Rosso Felsefi Kimlik Motoru · 2026</span>
              </div>
            </div>
          )
        })()}
      </Modal>
    </section>
  )
}
