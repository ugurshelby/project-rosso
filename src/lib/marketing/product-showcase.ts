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
    title: 'Yıllık rapor yetmez — her ay bir ayna',
    body: 'Wrapped bir yılı özetler. Rosso her ay sana bir kapak, bir hikâye ve o dönemdeki seni verir.',
    hook: 'Mayıs sende uykusuz bir indie ayıydı.',
    canvas: '#12060c',
    accent: '#fb7185',
  },
  {
    key: 'journey',
    module: 'Journey',
    eyebrow: 'Ömür boyu arşiv',
    title: 'Tüm geçmişin, tek yolculuk',
    body: 'Yıl yıl ilerlersin — kırılma anları, keşif patlamaları, o yılın yüzleri. Wrapped bir yılı anlatır; Journey seni.',
    hook: '2020\'de keşif patlaması — hikâyen Aspova ile başladı.',
    canvas: '#0c0814',
    accent: '#9d7aff',
  },
  {
    key: 'vibe',
    module: 'Vibe kartları',
    eyebrow: 'Sanatsal kimlik',
    title: 'Zevkin, bir görsele dönüşür',
    body: 'Dinleme alışkanlığından doğar — profil fotoğrafı değil, müziğinin kişisel yüzü. Paylaşınca insanlar seni hatırlar.',
    hook: 'Neon Drifter: gece yarısı synth\'ler, tekrar eden parçalar, senin ritmin.',
    canvas: '#0c0818',
    accent: '#c084fc',
  },
  {
    key: 'taste',
    module: 'Taste',
    eyebrow: 'Ruh hali ve karakter',
    title: 'Bugün nasılsın? Nasıl biri oldun?',
    body: 'Şu An son günlerinin nabzını tutar. Değişmeyenler yıllardır yanındaki sanatçıları. İki liste karışmaz — ikisi de sen.',
    hook: 'Gece Kurdu: çekirdeğin rock, bu hafta gece yarısı ambient.',
    canvas: '#100c08',
    accent: '#e8a04a',
  },
  {
    key: 'discover',
    module: 'Keşfet',
    eyebrow: 'Ortak frekans',
    title: 'Aynı müziği dinleyen insanlar',
    body: 'Şu An, Değişmeyenler ve nadir ortak sanatçılar — üç kulvarda uyum. Profil fotoğrafına değil, dinleme alışkanlığına bakılır.',
    hook: 'Selin ile %87: Khruangbin geceleri, Mac DeMarco sabahları.',
    canvas: '#100a06',
    accent: '#f59e0b',
  },
  {
    key: 'messages',
    module: 'Mesajlar',
    eyebrow: 'Konuşmaya giriş',
    title: 'Müzik kapıyı açar',
    body: 'Recap\'teki bir parça, profildeki bir liste — ortak zemin hazır gelir. Kelimeler sonra gelir.',
    hook: '"Mayıs recap\'indeki Khruangbin parçası çok iyiymiş."',
    canvas: '#0c0a10',
    accent: '#b794f6',
  },
  {
    key: 'profile',
    module: 'Profil',
    eyebrow: 'Sosyal yüz',
    title: 'Müziğinle tanıştıran profil',
    body: 'Vibe kartın, öne çıkan listen, dinleme izlerin — tek bakışta seni anlatır. İnsanlar önce senin sesini görür.',
    hook: 'Emre\'nin profilinde gece sürüşü listesi öne çıkıyor.',
    canvas: '#0e0812',
    accent: '#f472b6',
  },
  {
    key: 'playlists',
    module: 'Çalma listeleri',
    eyebrow: 'Kütüphanen',
    title: 'Listelerin tek yerde',
    body: 'Spotify listelerin, Rosso\'nun ürettiği aylık derlemeler ve detay sayfası — gerçek kapaklar, gerçek şarkı sırası.',
    hook: 'Mayıs - 2026 Rosso\'da üretildi; Gece sürüşü\'nde şarkıları tek tek görürsün.',
    canvas: '#0e0a08',
    accent: '#d4845a',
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

/** Journey vitrin mock verisi — gerçek parça kapakları (Spotify CDN). */
export const MOCK_JOURNEY = {
  activeYear: 2020,
  eraLabel: 'Keşif patlaması',
  breakYear: 2025,
  years: [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const,
  origin: {
    date: '12 Mart 2018',
    artist: 'Aspova',
    title: 'Öpünce geçer mi',
    cover:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0238eea5bdb0e0944cdf78d5eb',
  },
  genres: [
    { label: 'Hip-Hop', share: 48 },
    { label: 'Pop', share: 18 },
    { label: 'Soul', share: 8 },
    { label: 'Rock', share: 6 },
    { label: 'Trap', share: 6 },
    { label: 'Alternatif', share: 5 },
  ],
  discovery: { rate: 95, newArtists: 608, totalArtists: 641 },
  volume: {
    plays: 10_432,
    minutes: '415s 16dk',
    tracks: 1_930,
    artists: 641,
  },
  podium: [
    {
      rank: 1,
      title: 'Öpünce geçer mi',
      artist: 'Aspova',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0238eea5bdb0e0944cdf78d5eb',
    },
    {
      rank: 2,
      title: 'Mevsim Olmayan V',
      artist: 'Farazi V Kayra',
      cover:
        'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02ca6b924a83b88c57c1cdf0c8',
    },
    {
      rank: 3,
      title: 'Nude',
      artist: 'Aspova',
      cover:
        'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0247a5eb940967bc37b899f3bd',
    },
  ],
} as const

/** Taste vitrin mock verisi — gerçek parça kapakları (Spotify CDN). */
export const MOCK_TASTE = {
  identity: {
    name: 'Gece Kurdu',
    subtitle: 'Gece dinleyicisi · Hip-Hop çekirdek',
    blurb: 'Rock ve hip-hop omurganda; bu hafta gece yarısı ambient ve synth açılıyor.',
  },
  now: [
    {
      rank: 1,
      title: 'Midnight City',
      artist: 'M83',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c5649add07ed0050be9d36e3',
    },
    {
      rank: 2,
      title: 'Nightcall',
      artist: 'Kavinsky',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
    },
  ],
  evergreen: [
    {
      rank: 1,
      title: 'Lose Yourself',
      artist: 'Eminem',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2734ce841ba414c9a351dd5c610',
    },
    {
      rank: 2,
      title: 'Creep',
      artist: 'Radiohead',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2739293bb0a702b304d9029f1a6',
    },
  ],
} as const

/** Keşfet vitrin — vurgulanan kulvar. */
export type DiscoverHighlightLane = 'now' | 'evergreen' | 'rare'

/** Keşfet vitrin mock verisi. */
export const MOCK_DISCOVER = {
  headline: 'Frekansına yakın kişiler',
  slotLabel: '2 / 5',
  hero: {
    name: 'Selin',
    handle: 'selin.k',
    vibeArt: '/vibe-cards/quiet-minimalist.webp',
    affinity: 87,
    highlightLane: 'now' as DiscoverHighlightLane,
    lanes: { now: 92, evergreen: 84, rare: 71 },
    sharedRare: [
      {
        name: 'Khruangbin',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c8a11e48c91fef04f16fdb23',
      },
      {
        name: 'Mac DeMarco',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2737ccea217c86e9d69012f1c82',
      },
      {
        name: 'Men I Trust',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273d9194aa18b4b24d2fb77a750',
      },
    ],
    sharedArtists: 12,
    sharedTracks: 34,
    hint: 'Gece seansları · indie keşif',
  },
  others: [
    {
      name: 'Emre',
      handle: 'emre.v',
      affinity: 79,
      vibeArt: '/vibe-cards/light-chaser.webp',
      hint: 'Tame Impala · Aspova',
      lane: 'evergreen' as DiscoverHighlightLane,
    },
    {
      name: 'Deniz',
      handle: 'deniz.m',
      affinity: 74,
      vibeArt: '/vibe-cards/stormbearer.webp',
      hint: 'Radiohead · odak modu',
      lane: 'rare' as DiscoverHighlightLane,
    },
  ],
} as const

/** Mesajlar vitrin mock verisi. */
export const MOCK_MESSAGES = {
  dayLabel: 'Bugün',
  active: {
    name: 'Selin',
    handle: 'selin.k',
    vibeArt: '/vibe-cards/quiet-minimalist.webp',
    affinity: 87,
    mutual: [
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c8a11e48c91fef04f16fdb23',
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2737ccea217c86e9d69012f1c82',
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273d9194aa18b4b24d2fb77a750',
    ],
  },
  threads: [
    {
      handle: 'selin.k',
      vibeArt: '/vibe-cards/quiet-minimalist.webp',
      preview: 'Khruangbin parçası çok iyiymiş…',
      time: '22:14',
      unread: 1,
      active: true,
    },
    {
      handle: 'emre.v',
      vibeArt: '/vibe-cards/light-chaser.webp',
      preview: 'Gece sürüşü listesi tam benlik',
      time: 'Dün',
      unread: 0,
      active: false,
    },
    {
      handle: 'deniz.m',
      vibeArt: '/vibe-cards/stormbearer.webp',
      preview: 'Radiohead setin harika',
      time: 'Pzt',
      unread: 0,
      active: false,
    },
  ],
  messages: [
    {
      from: 'them' as const,
      time: '22:12',
      text: 'Mayıs recap\'indeki Khruangbin parçası çok iyiymiş — aynı frekanstayız galiba.',
      track: {
        title: 'Time (You and I)',
        artist: 'Khruangbin',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c8a11e48c91fef04f16fdb23',
      },
    },
    {
      from: 'me' as const,
      time: '22:14',
      text: 'Dinledim, playlist\'ine de baktım. Gece sürüşü listesi tam benlik.',
      playlist: {
        title: 'Gece sürüşü',
        meta: '42 parça',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
      },
    },
  ],
  typing: true,
  composer: 'Bir parça veya liste paylaş…',
} as const

/** Profil vitrin mock verisi. */
export const MOCK_PROFILE = {
  displayName: 'Emre V.',
  handle: 'emre.v',
  city: 'İstanbul',
  vibeTag: 'Gece Kurdu',
  avatarArt: '/vibe-cards/light-chaser.webp',
  vibeArt: '/vibe-cards/twilight-seeker.webp',
  vibeNarrative: 'Gece yarısı synth ve rock arasında duran bir dinleyici.',
  stats: [
    { label: 'Seri', value: '12 gün' },
    { label: 'Keşif', value: '%34' },
    { label: 'Tür', value: 'Hip-Hop' },
  ],
  genres: [
    { label: 'Hip-Hop', pct: 72 },
    { label: 'Indie', pct: 48 },
    { label: 'Rock', pct: 36 },
  ],
  topArtist: {
    name: 'Khruangbin',
    plays: '1.240 dinleme',
    cover:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c8a11e48c91fef04f16fdb23',
  },
  featured: {
    title: 'Gece sürüşü',
    meta: '42 parça · Spotify',
    schedule: 'Her Cuma',
    cover:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
  },
  recent: [
    {
      title: 'Midnight City',
      artist: 'M83',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c5649add07ed0050be9d36e3',
    },
    {
      title: 'Redbone',
      artist: 'Childish Gambino',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273429338688d3dc0040c83d0c3',
    },
    {
      title: 'Nightcall',
      artist: 'Kavinsky',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
    },
  ],
} as const

/** Çalma listeleri vitrin mock verisi — gerçek kapaklar (Spotify CDN). */
export const MOCK_PLAYLISTS = {
  headline: 'Çalma listelerin',
  library: [
    {
      id: 'gece',
      name: 'Gece sürüşü',
      trackCount: 42,
      platform: 'spotify',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
      active: true,
    },
    {
      id: 'mayis',
      name: 'Mayıs - 2026',
      trackCount: 28,
      platform: 'spotify',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0238eea5bdb0e0944cdf78d5eb',
      rossoGenerated: true,
    },
    {
      id: 'sabah',
      name: 'Sabah ritüeli',
      trackCount: 19,
      platform: 'spotify',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273d9194aa18b4b24d2fb77a750',
    },
    {
      id: 'odak',
      name: 'Odak modu',
      trackCount: 64,
      platform: 'spotify',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c5649add07ed0050be9d36e3',
    },
  ],
  detail: {
    name: 'Gece sürüşü',
    description: 'Gece yolu, synth ve lo-fi — haftalık güncellenir.',
    trackCount: 42,
    duration: '2s 18dk',
    platform: 'Spotify',
    cover:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
    playingRank: 1,
    tracks: [
      {
        rank: 1,
        title: 'Midnight City',
        artist: 'M83',
        duration: '4:03',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c5649add07ed0050be9d36e3',
      },
      {
        rank: 2,
        title: 'Nightcall',
        artist: 'Kavinsky',
        duration: '4:18',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273b2e21fcf37277aedb629ed65',
      },
      {
        rank: 3,
        title: 'Redbone',
        artist: 'Childish Gambino',
        duration: '5:26',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273429338688d3dc0040c83d0c3',
      },
      {
        rank: 4,
        title: 'Time (You and I)',
        artist: 'Khruangbin',
        duration: '5:42',
        cover:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c8a11e48c91fef04f16fdb23',
      },
    ],
  },
  transfer: {
    label: 'Taşıma kuyruğu',
    item: {
      name: 'Yaz günlüğü',
      trackCount: 12,
      from: 'YouTube',
      to: 'Spotify',
      cover:
        'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b2737ccea217c86e9d69012f1c82',
    },
  },
} as const
