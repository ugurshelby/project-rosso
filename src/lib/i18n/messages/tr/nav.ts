import type { Catalog } from '../types'

/**
 * Ürün terimleri (Recap, Journey, Taste) çevrilmez: hem ürünün kimliği hem
 * pazarlama/onboarding metinleriyle tutarlılık. Çevrilenler: Home, Social,
 * Playlists, History, Settings, Profile, Data.
 */
export const nav: Catalog['nav'] = {
  home: 'Ana sayfa',
  social: 'Sosyal',
  journey: 'Journey',
  playlists: 'Çalma listeleri',
  recap: 'Recap',
  history: 'Geçmiş',
  listeningHistory: 'Dinleme geçmişi',
  taste: 'Taste',
  data: 'Veri',
  settings: 'Ayarlar',
  profile: 'Profil',
}
