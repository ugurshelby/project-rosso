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
 *
 * 2026-08-11 gece oturumu — Efendim: "mevcut şu yıldırımlı elli vibe kartı
 * kullanılmasın ben onu sevmedim, playlistin türüne göre uygun vibe kart
 * eşleşmeleri olmalı" (`hand-blue-light-streak` = elindeki yıldırım/şimşek
 * görseli). 21 görselin TAMAMI tek tek incelendi, 10 mood'a en yakın atmosfer
 * eşleştirildi — hiçbiri tahmin değil.
 *
 *   gece3            sakin/kozmik/fırtına     → stormbearer
 *   gecesurus        hızlı/neon/şehir gecesi  → neon-drifter
 *   su_siralar       geçici/akış/merdiven     → cloud-spiral-staircase
 *   gunduz           sıcak/ateşli/enerjik     → firehearted
 *   sabah            alacakaranlık/yumuşak    → twilight-seeker
 *   odak             sade/minimal/dingin      → quiet-minimalist
 *   takinti          analog/plak/tekrar       → analog-collector
 *   dagittik_galiba  melankolik/mor-kırmızı   → purple-flower-red-background
 *   kesif            pastel/yeni gezegen      → pastel-pink-ringed-planet
 *   arsiv            anı/biriktirme/nostalji  → memory-collector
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

/** Web/mobil `<img>` veya `next/image` için genel yol. */
export function moodCoverSrc(moodKey: MoodKey): string {
  return `/vibe-cards/${MOOD_COVER_SLUG[moodKey]}.webp`
}
