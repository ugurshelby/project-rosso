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

export const CONTENT_VERSION = 2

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
    heading: 'Welcome to Rosso',
    summary: 'Your profile is ready. Next: get to know your music.',
    slides: [
      {
        title: 'Connect Spotify first',
        body:
          'Once you connect, your playlists and recently played tracks will be here. ' +
          'Rosso never shares anything on your behalf.',
        href: '/settings',
        cta: 'Connect Spotify',
      },
    ],
  },

  2: {
    heading: 'Spotify is connected',
    summary: 'Your playlists and recent listening are now in Rosso.',
    slides: [
      {
        title: 'Your playlists are ready',
        body: 'Browse your lists, inspect tracks, and mark the ones you like.',
        href: '/playlists',
        cta: 'See my playlists',
      },
      {
        title: 'You can bring your history too',
        body:
          'If you request your Streaming History file from Spotify, your listening ' +
          'history opens all the way back: Recap, Taste, and Journey.',
        href: '/data',
        cta: 'How do I download it?',
      },
    ],
  },

  3: {
    heading: 'Your history is open',
    summary: 'Your listening history is processed — Rosso can tell your story now.',
    slides: [
      {
        title: 'Your Recaps are ready',
        body: 'Monthly and yearly summaries; they show who you were in each period.',
        href: '/recap',
        cta: 'See my Recaps',
      },
      {
        title: 'Taste',
        body: 'Your genre map, listening rhythm, and identity card live here.',
        href: '/taste',
        cta: 'See my Taste',
      },
      {
        title: 'Your listening history',
        body: 'Explore any time range by track, artist, or album.',
        href: '/gecmis',
        cta: 'See my history',
      },
    ],
  },

  4: {
    heading: 'The full archive is open',
    summary: 'Both files are processed — you’re in Rosso’s deepest layer.',
    slides: [
      {
        title: 'Your like journey',
        body:
          'What you liked and when, what you missed, and what’s been sitting ' +
          'on the dusty shelf are finally visible.',
        href: '/playlists',
        cta: 'Discover',
      },
      {
        title: 'Playlist timeline',
        body: 'See how each list grew, and when each track was added.',
        href: '/playlists',
        cta: 'See my playlists',
      },
      {
        title: 'What runs in the background',
        body:
          'These files also feed Recap and the recommendation engine. They aren’t shared ' +
          'with anyone — they only deepen your experience.',
      },
    ],
  },
}

/** Ara durum bantları (plan §P0.3) — panel değil, ince bilgi şeridi. */
export const PHASE_BANNERS = {
  processing: {
    title: 'Your file is being processed',
    body: 'This can take a little while. New sections will open on their own when it’s done.',
  },
  partialPhase4: {
    title: 'One more file is needed',
    body:
      'When both Account Data and Technical Log files are processed, ' +
      'the like journey and playlist timeline open.',
    href: '/data',
    cta: 'Upload file',
  },
  failed: {
    title: 'The file couldn’t be processed',
    body: 'Something went wrong during upload. You can try uploading the file again.',
    href: '/data',
    cta: 'Try again',
  },
} as const
