import type { MoodKey } from './mood'

/**
 * Mood kapakları — üretilmiş SVG yerine GERÇEK sanat eseri (2026-08-11,
 * Efendim: "mood sayfasında gösterilen her playlistte kapak görseli olarak
 * bizim ürettiğimiz svg görselleri yerine vibe görselleri kullanılsın").
 *
 * Kaynak: `/vibe-cards/*.webp` — Efendim'in temin ettiği 21 sanat eseri
 * (bkz. `vibe-cards/data.ts`). Vibe Kartı ("dinleyici arketipi", `/taste`)
 * ile Mood kapağı ("an", `/playlists/mood`) AYRI özellikler — burada yalnız
 * görsel havuzu paylaşılıyor, veri modeli paylaşılmıyor. Bu yüzden ayrı bir
 * eşleştirme tablosu: mood_key → dosya adı, `VibeCardId` union'una dokunmadan.
 *
 * Eşleştirme mantığı (atmosfer benzerliği, görsel incelenerek seçildi):
 *   gece3            sakin/kozmik    → ringed-planets-moons-space
 *   gecesurus        hızlı/elektrik  → hand-blue-light-streak
 *   su_siralar       geçici/akış     → cloud-spiral-staircase
 *   gunduz           sıcak/enerjik   → warm-sunset-lake-cactus
 *   sabah            yumuşak/pastel  → pastel-valley-river-blossoms
 *   odak             berrak/minimal  → floating-moss-flower-island
 *   dagittik_galiba  melankolik      → purple-flower-red-background
 */
export const MOOD_COVER_SLUG: Record<MoodKey, string> = {
  gece3: 'ringed-planets-moons-space',
  gecesurus: 'hand-blue-light-streak',
  su_siralar: 'cloud-spiral-staircase',
  gunduz: 'warm-sunset-lake-cactus',
  sabah: 'pastel-valley-river-blossoms',
  odak: 'floating-moss-flower-island',
  dagittik_galiba: 'purple-flower-red-background',
}

/** Web/mobil `<img>` veya `next/image` için genel yol. */
export function moodCoverSrc(moodKey: MoodKey): string {
  return `/vibe-cards/${MOOD_COVER_SLUG[moodKey]}.webp`
}
