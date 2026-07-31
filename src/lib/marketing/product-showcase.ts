/**
 * Landing scrolly vitrin — modül sahneleri ve mock veri.
 */

export type ShowcaseScene = {
  key: string
  module: string
  eyebrow: string
  title: string
  body: string
  /** Kısa vurucu cümle — editorial panelde vurgu. */
  hook: string
  canvas: string
  accent: string
}

export const SHOWCASE_SCENES: readonly ShowcaseScene[] = [
  {
    key: 'recap',
    module: 'Recap',
    eyebrow: 'Dönemsel ayna',
    title: 'Her ay bir kapak, bir özet',
    body: 'Story ritminde ilerler — ne dinlediğin değil, o ay kim olduğun öne çıkar.',
    hook: 'Mayıs sende uykusuz bir indie ayıydı.',
    canvas: '#12060c',
    accent: '#fb7185',
  },
  {
    key: 'journey',
    module: 'Journey',
    eyebrow: 'Ömür boyu arşiv',
    title: 'Yıllar üst üste, tek yolculuk',
    body: 'Wrapped bir yılı anlatır. Journey ise tüm geçmişini — yıl yıl, iz iz.',
    hook: '2019\'dan bugüne; her yıl kendi rengiyle.',
    canvas: '#060c14',
    accent: '#38bdf8',
  },
  {
    key: 'vibe',
    module: 'Vibe kartları',
    eyebrow: 'Müzik kimliği',
    title: 'Dinleme alışkanlığından kart',
    body: 'Veriden üretilen görsel kimlik — paylaşınca seni tanıyorlar.',
    hook: 'Neon Drifter: gece, synth, tekrar.',
    canvas: '#0c0818',
    accent: '#c084fc',
  },
  {
    key: 'taste',
    module: 'Taste',
    eyebrow: 'Kimlik katmanı',
    title: 'Bugün nasılsın? Nasıl biri oldun?',
    body: 'Şu An ruh hali ile Değişmeyenler karakter — iki zaman, tek insan.',
    hook: 'Gece Kurdu: çekirdeğin rock, bugün ambient.',
    canvas: '#0a1008',
    accent: '#a3e635',
  },
  {
    key: 'discover',
    module: 'Keşfet',
    eyebrow: 'Sosyal frekans',
    title: 'Müziğin üzerinden insan bul',
    body: 'Eşleşme skoru dinleme verisinden gelir — yüzeysel profil değil.',
    hook: 'Selin ile %87: Khruangbin, Mac DeMarco, gece seansları.',
    canvas: '#100a06',
    accent: '#f59e0b',
  },
  {
    key: 'messages',
    module: 'Mesajlar',
    eyebrow: 'Ortak dil',
    title: 'Sohbet müzikle başlar',
    body: 'Ortak parça ve sanatçı konuşmayı açar — önce frekans, sonra kelime.',
    hook: '"Mayıs recap\'indeki parça çok iyiymiş."',
    canvas: '#080c10',
    accent: '#67e8f9',
  },
  {
    key: 'profile',
    module: 'Profil',
    eyebrow: 'Kimlik yüzeyi',
    title: 'Müzik kartvizitin',
    body: 'Vibe kartı, öne çıkan liste, dinleme izleri — tek bakışta sen.',
    hook: 'Emre: gece sürüşü listesi profilinde duruyor.',
    canvas: '#0e0812',
    accent: '#f472b6',
  },
  {
    key: 'playlists',
    module: 'Çalma listeleri',
    eyebrow: 'Kütüphane',
    title: 'Listelerin platformlar arası',
    body: 'Spotify, YouTube Music, Apple Music — taşı, düzenle, kaybetme.',
    hook: 'Sabah ritüeli Spotify\'da, akşam YouTube\'da.',
    canvas: '#06100e',
    accent: '#2dd4bf',
  },
] as const

/** Mock kapaklar — public/vibe-cards (1:1 vibe görselleri). */
export const MOCK_COVERS = {
  recap: '/vibe-cards/night-melancholist.webp',
  journeyA: '/vibe-cards/twilight-terraced-hills-monolith.webp',
  journeyB: '/vibe-cards/memory-collector.webp',
  journeyC: '/vibe-cards/firehearted.webp',
  vibeA: '/vibe-cards/neon-drifter.webp',
  vibeB: '/vibe-cards/synthwave-romantic.webp',
  vibeC: '/vibe-cards/stormbearer.webp',
  tasteNow: '/vibe-cards/hand-blue-light-streak.webp',
  tasteCore: '/vibe-cards/analog-collector.webp',
  discoverA: '/vibe-cards/quiet-minimalist.webp',
  discoverB: '/vibe-cards/light-chaser.webp',
  playlistA: '/vibe-cards/pastel-valley-river-blossoms.webp',
  playlistB: '/vibe-cards/warm-sunset-lake-cactus.webp',
  playlistC: '/vibe-cards/cloud-spiral-staircase.webp',
  playlistD: '/vibe-cards/purple-flower-red-background.webp',
  profileVibe: '/vibe-cards/twilight-seeker.webp',
  profilePlaylist: '/vibe-cards/ringed-planets-moons-space.webp',
} as const
