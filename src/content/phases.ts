import type { Phase } from '@/lib/phase/read'

/**
 * P0.5 — Faz metinleri tek yerde.
 *
 * Ton: Rosso dili — "Spotify sana ne dinlediğini gösterir, Rosso bunu dinleyen
 * insanı anlatır." Jargon yok, abartı yok, kullanıcıya ne kazandığını söyler.
 *
 * ⚠ Metin değişirse `CONTENT_VERSION` artırılmalı — panel yeniden gösterilir.
 * ⚠ `href` yalnız VAR OLAN rotalara işaret etmeli (plan §P0.5: kırık link yasak).
 */

export const CONTENT_VERSION = 1

export interface PhaseSlide {
  title: string
  body: string
  href?: string
  cta?: string
}

export interface PhaseContent {
  /** Panel başlığı — faza girildiğinde görünür. */
  heading: string
  /** Tek cümlelik özet. */
  summary: string
  slides: PhaseSlide[]
}

export const PHASE_CONTENT: Record<Phase, PhaseContent> = {
  1: {
    heading: 'Rosso’ya hoş geldin',
    summary: 'Profilin hazır. Sıra müziğini tanımaya geldi.',
    slides: [
      {
        title: 'Önce Spotify’ı bağla',
        body:
          'Bağladığın anda çalma listelerin ve son dinlediklerin burada olacak. ' +
          'Rosso hiçbir şeyi senin adına paylaşmaz.',
        href: '/settings',
        cta: 'Spotify’ı bağla',
      },
    ],
  },

  2: {
    heading: 'Spotify bağlandı',
    summary: 'Artık çalma listelerin ve güncel dinlemelerin Rosso’da.',
    slides: [
      {
        title: 'Çalma listelerin hazır',
        body: 'Listelerini görüntüle, şarkıları incele, beğendiklerini işaretle.',
        href: '/playlists',
        cta: 'Listelerime bak',
      },
      {
        title: 'Geçmişini de getirebilirsin',
        body:
          'Spotify’dan “Streaming History” dosyanı istersen yıllar öncesine kadar ' +
          'uzanan dinleme geçmişin açılır: Recap, Zevkin ve Journey.',
        href: '/data',
        cta: 'Nasıl indirilir?',
      },
    ],
  },

  3: {
    heading: 'Geçmişin açıldı',
    summary: 'Dinleme geçmişin işlendi — Rosso artık seni anlatabiliyor.',
    slides: [
      {
        title: 'Recap’lerin hazır',
        body: 'Aylık ve yıllık özetler; hangi dönemde kim olduğunu gösterir.',
        href: '/recap',
        cta: 'Recap’lerime bak',
      },
      {
        title: 'Zevkin',
        body: 'Tür haritan, dinleme ritmin ve kimlik kartın burada.',
        href: '/taste',
        cta: 'Zevkimi gör',
      },
      {
        title: 'Dinleme geçmişin',
        body: 'Şarkı, sanatçı ve albüm bazında istediğin zaman aralığını incele.',
        href: '/gecmis',
        cta: 'Geçmişime bak',
      },
    ],
  },

  4: {
    heading: 'Tam arşiv açıldı',
    summary: 'İki dosyan da işlendi — Rosso’nun en derin katmanındasın.',
    slides: [
      {
        title: 'Beğeni yolculuğun',
        body:
          'Neyi ne zaman beğendiğin, gözden kaçırdıkların ve tozlu raflarda ' +
          'kalanlar artık görünür.',
        href: '/playlists',
        cta: 'Keşfet',
      },
      {
        title: 'Çalma listelerinin zaman çizgisi',
        body: 'Her listenin nasıl büyüdüğünü, hangi şarkının ne zaman eklendiğini gör.',
        href: '/playlists',
        cta: 'Listelerime bak',
      },
      {
        title: 'Arka planda çalışanlar',
        body:
          'Bu dosyalar Recap ve öneri motorunu da besliyor. Kimseyle paylaşılmaz, ' +
          'yalnız senin deneyimini zenginleştirir.',
      },
    ],
  },
}

/** Ara durum bantları (plan §P0.3) — panel değil, ince bilgi şeridi. */
export const PHASE_BANNERS = {
  processing: {
    title: 'Dosyan işleniyor',
    body: 'Bu biraz sürebilir. Bittiğinde yeni bölümler kendiliğinden açılacak.',
  },
  partialPhase4: {
    title: 'Bir dosya daha gerekiyor',
    body:
      'Account Data ve Technical Log dosyalarının ikisi de işlendiğinde ' +
      'beğeni yolculuğu ve çalma listesi zaman çizgisi açılır.',
    href: '/data',
    cta: 'Dosya yükle',
  },
  failed: {
    title: 'Dosya işlenemedi',
    body: 'Yükleme sırasında bir sorun oldu. Dosyayı tekrar yüklemeyi deneyebilirsin.',
    href: '/data',
    cta: 'Tekrar dene',
  },
} as const
