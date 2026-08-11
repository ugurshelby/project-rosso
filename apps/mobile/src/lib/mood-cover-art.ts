import type { MoodKey } from './mood'

/**
 * Mood kapakları — web `src/lib/analytics/mood-cover-art.ts` portu.
 *
 * 2026-08-11 gece oturumu (Efendim, ekran görüntüsüyle yakaladı): mobil
 * mood detay ekranında kapak HİÇ YOKTU (yalnız eyebrow/title/tagline metni).
 * Web'in playlist-hero mimarisine taşınırken mobilin de aynı sözlüğü
 * kullanması gerekiyor — `MOOD_COVER_SLUG` web'den BİREBİR kopyalandı
 * (mobil web'in `server-only` olmayan bir modülünü import edemez, `recap-
 * cover.ts` ile aynı gerekçe).
 */
export const MOOD_COVER_SLUG: Record<MoodKey, string> = {
  gece3: 'stormbearer',
  gecesurus: 'neon-drifter',
  su_siralar: 'cloud-spiral-staircase',
  gunduz: 'firehearted',
  sabah: 'twilight-seeker',
  odak: 'quiet-minimalist',
  takinti: 'analog-collector',
  dagittik_galiba: 'purple-flower-red-background',
  kesif: 'pastel-pink-ringed-planet',
  arsiv: 'memory-collector',
}

/** Tam URL — `EXPO_PUBLIC_WEB_BASE` üzerinden `public/vibe-cards/` dosyaları
 * (`recap-cover.ts`'teki `recapCoverArtUri` ile aynı desen — `webBase`
 * DIŞARIDAN gelir, `web-base.ts` burada import EDİLMEZ: o modül
 * `react-native` (Alert/Linking) içe aktarıyor ve testte Flow syntax'lı
 * `.js.flow` dosyasına takılıp derlemeyi kırıyordu, ölçüldü). */
export function moodCoverUri(moodKey: MoodKey, webBase: string): string {
  const base = webBase.replace(/\/$/, '')
  return `${base}/vibe-cards/${MOOD_COVER_SLUG[moodKey]}.webp`
}
