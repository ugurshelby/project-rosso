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
    eyebrow: 'A seasonal mirror',
    title: 'A yearly report isn’t enough — a mirror every month',
    body: 'Wrapped sums up a year. Rosso gives you a cover, a story, and who you were in that season — every month.',
    hook: 'May was a sleepless indie month for you.',
    canvas: '#12060c',
    accent: '#fb7185',
  },
  {
    key: 'journey',
    module: 'Journey',
    eyebrow: 'A lifelong archive',
    title: 'Your whole history, one Journey',
    body: 'You move year by year — turning points, discovery bursts, the faces of that year. Wrapped tells a year; Journey tells you.',
    hook: 'A discovery burst in 2020 — your story started with Aspova.',
    canvas: '#0c0814',
    accent: '#9d7aff',
  },
  {
    key: 'vibe',
    module: 'Vibe kartları',
    eyebrow: 'Artistic identity',
    title: 'Your Taste becomes an image',
    body: 'It grows from how you listen — not a profile photo, but the personal face of your music. When you share it, people remember you.',
    hook: 'Neon Drifter: midnight synths, repeating tracks, your rhythm.',
    canvas: '#0c0818',
    accent: '#c084fc',
  },
  {
    key: 'taste',
    module: 'Taste',
    eyebrow: 'Mood and character',
    title: 'How are you today? Who have you become?',
    body: 'Right now keeps the pulse of your recent days. Constants are the artists who’ve been with you for years. The two lists never mix — both are you.',
    hook: 'Night Wolf: rock at your core, midnight ambient this week.',
    canvas: '#100c08',
    accent: '#e8a04a',
  },
  {
    key: 'playlists',
    module: 'Playlists',
    eyebrow: 'Your library',
    title: 'Your lists, in one place',
    body: 'Your Spotify lists, Rosso’s monthly mixes, and a detail page — real covers, real track order.',
    hook: 'May 2026 was made in Rosso; in Night drive you see every song.',
    canvas: '#0e0a08',
    accent: '#d4845a',
  },
  {
    key: 'discover',
    module: 'Discover',
    eyebrow: 'Shared frequency',
    title: 'People who listen to the same music',
    body: 'Right now, Constants, and rare shared artists — affinity across three lanes. It’s your listening habits that matter, not a profile photo.',
    hook: '87% with Selin: Mac DeMarco nights, Tame Impala mornings.',
    canvas: '#100a06',
    accent: '#f59e0b',
  },
  {
    key: 'messages',
    module: 'Messages',
    eyebrow: 'A way in',
    title: 'Music opens the door',
    body: 'A track from Recap, a list on a profile — the common ground is already there. The words come after.',
    hook: '"That Mac DeMarco track in the May Recap was so good."',
    canvas: '#0c0a10',
    accent: '#b794f6',
  },
  {
    key: 'profile',
    module: 'Profile',
    eyebrow: 'The social face',
    title: 'A profile that introduces you through music',
    body: 'Your vibe card, featured playlist, listening traces — they tell you at a glance. People see your sound first.',
    hook: 'Emre’s profile features the Night drive playlist.',
    canvas: '#0e0812',
    accent: '#f472b6',
  },
] as const

/** Vitrin profil fotoğrafları — vibe kartından ayrı (A-FAZ 0.1). */
export const MOCK_AVATARS = {
  selin: '/marketing/fixtures/avatars/selin.jpg',
  emre: '/marketing/fixtures/avatars/emre.jpg',
  deniz: '/marketing/fixtures/avatars/deniz.jpg',
  kaan: '/marketing/fixtures/avatars/kaan.jpg',
} as const

/** Mock kapaklar — public/vibe-cards (1:1 vibe görselleri). */
export const MOCK_COVERS = {
  recap: '/vibe-cards/night-melancholist.webp',
  journeyA: '/vibe-cards/twilight-terraced-hills-monolith.webp',
  journeyB: '/vibe-cards/memory-collector.webp',
  journeyC: '/vibe-cards/firehearted.webp',
  vibeA: '/vibe-cards/neon-drifter.webp',
  vibeB: '/vibe-cards/synthwave-romantic.webp',
  vibeC: '/vibe-cards/stormbearer.webp',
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
  eraLabel: 'Discovery burst',
  breakYear: 2025,
  years: [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const,
  /* İlk dinleme — vitrinin duygusal çapası. A-FAZ 5: kapak doğrulanmış
     CDN kümesine çekildi (podyum ve login kolajıyla aynı kaynak). */
  origin: {
    date: 'March 12, 2018',
    artist: 'Tame Impala',
    title: 'The Less I Know The Better',
    cover:
      'https://i.scdn.co/image/ab67616d0000b2734806a1c10aa685b1b936158b',
  },
  genres: [
    { label: 'Hip-Hop', share: 48 },
    { label: 'Pop', share: 18 },
    { label: 'Soul', share: 8 },
    { label: 'Rock', share: 6 },
    { label: 'Trap', share: 6 },
    { label: 'Alternative', share: 5 },
  ],
  discovery: { rate: 95, newArtists: 608, totalArtists: 641 },
  volume: {
    plays: 10_432,
    minutes: '415h 16m',
    tracks: 1_930,
    artists: 641,
  },
  /* A-FAZ 5 (2026-08-02) — E5 "niche parçalar":
     Podyum niş Türkçe rap parçalarıyla doluydu; vitrin bir tanıtım yüzeyi,
     ziyaretçinin ilk saniyede TANIDIĞI bir şey görmesi gerekiyor. Ayrıca
     "Mevsim Olmayan V" tam da I-FAZ 0'daki seri-öneki sorununun örneğiydi
     — mockup'ta bile o hatayı sergilememeli.

     Kapaklar Taste vitrini ve login kolajıyla AYNI doğrulanmış Spotify
     CDN kümesinden — üç yüzey tek görsel dünya. */
  podium: [
    {
      rank: 1,
      title: 'Midnight City',
      artist: 'M83',
      cover:
        'https://i.scdn.co/image/ab67616d0000b27362100064780b1d919a95fcf4',
    },
    {
      rank: 2,
      title: 'Nightcall',
      artist: 'Kavinsky',
      cover:
        'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
    },
    {
      rank: 3,
      title: 'Creep',
      artist: 'Radiohead',
      cover:
        'https://i.scdn.co/image/ab67616d0000b273ec548c00d3ac2f10be73366d',
    },
  ],
} as const

/** Taste vitrin mock verisi — gerçek parça kapakları (Spotify CDN). */
export const MOCK_TASTE = {
  identity: {
    name: 'Night Wolf',
    subtitle: 'Night listener · Hip-Hop core',
    blurb: 'Rock and hip-hop in your backbone; this week midnight ambient and synth open up.',
  },
  /* A-FAZ 3 (2026-08-02) — E4 "taste mockup zayıf, gerçek taste zenginliği
     yok": panellerde büyük vibe kartları vardı ama ürünün asıl imzası olan
     Tür DNA hiç görünmüyordu. Kompakt şerit olarak eklendi.
     Renkler `getGenreColor` ile üründeki tam karşılığından alınır —
     mockup'ta ayrı palet İCAT EDİLMEZ. */
  genreStrip: [
    { label: 'Hip-Hop', share: 34 },
    { label: 'Rock', share: 22 },
    { label: 'Electronic', share: 17 },
    { label: 'Pop', share: 14 },
    { label: 'Alternative', share: 13 },
  ],
  now: [
    {
      rank: 1,
      title: 'Midnight City',
      artist: 'M83',
      cover:
        'https://i.scdn.co/image/ab67616d0000b27362100064780b1d919a95fcf4',
    },
    {
      rank: 2,
      title: 'Nightcall',
      artist: 'Kavinsky',
      cover:
        'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
    },
  ],
  evergreen: [
    {
      rank: 1,
      title: 'Lose Yourself',
      artist: 'Eminem',
      cover:
        'https://i.scdn.co/image/ab67616d0000b273eab40fc794b88b9d1e012578',
    },
    {
      rank: 2,
      title: 'Creep',
      artist: 'Radiohead',
      cover:
        'https://i.scdn.co/image/ab67616d0000b273ec548c00d3ac2f10be73366d',
    },
  ],
} as const

/** Keşfet vitrin — vurgulanan kulvar. */
export type DiscoverHighlightLane = 'now' | 'evergreen' | 'rare'

/** Keşfet vitrin mock verisi. */
export const MOCK_DISCOVER = {
  headline: 'People close to your frequency',
  slotLabel: '2 / 5',
  filterChips: ['Right now', 'Constants', 'Rare overlap', 'All'] as const,
  activeFilter: 'Right now' as const,
  hero: {
    name: 'Selin',
    handle: 'selin.k',
    avatar: MOCK_AVATARS.selin,
    affinity: 87,
    highlightLane: 'now' as DiscoverHighlightLane,
    lanes: { now: 92, evergreen: 84, rare: 71 },
    sharedRare: [
      {
        name: 'Mac DeMarco',
        cover:
          'https://i.scdn.co/image/ab67616d0000b273ec6e9c13eeed14eedbd5f7c9',
      },
      {
        name: 'Tame Impala',
        cover:
          'https://i.scdn.co/image/ab67616d0000b2734806a1c10aa685b1b936158b',
      },
      {
        name: 'Radiohead',
        cover:
          'https://i.scdn.co/image/ab67616d0000b273ec548c00d3ac2f10be73366d',
      },
    ],
    sharedArtists: 12,
    sharedTracks: 34,
    hint: 'Night sessions · indie discovery',
  },
  others: [
    {
      name: 'Emre',
      handle: 'emre.v',
      affinity: 79,
      avatar: MOCK_AVATARS.emre,
      hint: 'Tame Impala · Aspova',
      lane: 'evergreen' as DiscoverHighlightLane,
    },
    {
      name: 'Deniz',
      handle: 'deniz.m',
      affinity: 74,
      avatar: MOCK_AVATARS.deniz,
      hint: 'Radiohead · focus mode',
      lane: 'rare' as DiscoverHighlightLane,
    },
    {
      name: 'Kaan',
      handle: 'kaan.p',
      affinity: 71,
      avatar: MOCK_AVATARS.kaan,
      hint: 'Night synth · indie',
      lane: 'now' as DiscoverHighlightLane,
    },
  ],
} as const

/** Mesajlar vitrin mock verisi. */
export const MOCK_MESSAGES = {
  dayLabel: 'Today',
  active: {
    name: 'Selin',
    handle: 'selin.k',
    avatar: MOCK_AVATARS.selin,
    affinity: 87,
    mutual: [
      'https://i.scdn.co/image/ab67616d0000b273ec6e9c13eeed14eedbd5f7c9',
      'https://i.scdn.co/image/ab67616d0000b2734806a1c10aa685b1b936158b',
      'https://i.scdn.co/image/ab67616d0000b273ec548c00d3ac2f10be73366d',
    ],
  },
  threads: [
    {
      handle: 'selin.k',
      name: 'Selin',
      avatar: MOCK_AVATARS.selin,
      preview: 'That Mac DeMarco track was so good…',
      time: '22:14',
      unread: 1,
      active: true,
    },
    {
      handle: 'emre.v',
      name: 'Emre',
      avatar: MOCK_AVATARS.emre,
      preview: 'The Night drive playlist is so me',
      time: 'Yesterday',
      unread: 0,
      active: false,
    },
    {
      handle: 'deniz.m',
      name: 'Deniz',
      avatar: MOCK_AVATARS.deniz,
      preview: 'Your Radiohead set is great',
      time: 'Mon',
      unread: 0,
      active: false,
    },
  ],
  messages: [
    {
      from: 'them' as const,
      time: '22:12',
      text: 'That Mac DeMarco track in the May Recap was so good — I think we’re on the same frequency.',
      track: {
        title: 'Chamber Of Reflection',
        artist: 'Mac DeMarco',
        cover:
          'https://i.scdn.co/image/ab67616d0000b273ec6e9c13eeed14eedbd5f7c9',
      },
    },
    {
      from: 'me' as const,
      time: '22:14',
      text: 'I listened, and I looked at your playlist too. The Night drive list is so me.',
      playlist: {
        title: 'Night drive',
        meta: '42 tracks',
        cover:
          'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
      },
    },
  ],
  typing: true,
  composer: 'Share a track or a playlist…',
} as const

/** Profil vitrin mock verisi. */
export const MOCK_PROFILE = {
  displayName: 'Emre V.',
  handle: 'emre.v',
  city: 'İstanbul',
  vibeTag: 'Night Wolf',
  avatar: MOCK_AVATARS.emre,
  vibeArt: '/vibe-cards/twilight-seeker.webp',
  vibeNarrative: 'A listener who sits between midnight synth and rock.',
  stats: [
    { label: 'Streak', value: '12 days' },
    { label: 'Discovery', value: '34%' },
    { label: 'Tür', value: 'Hip-Hop' },
  ],
  genres: [
    { label: 'Hip-Hop', pct: 72 },
    { label: 'Indie', pct: 48 },
    { label: 'Rock', pct: 36 },
  ],
  topArtist: {
    name: 'Mac DeMarco',
    plays: '1,240 plays',
    cover:
      'https://i.scdn.co/image/ab67616d0000b273ec6e9c13eeed14eedbd5f7c9',
  },
  featured: {
    title: 'Night drive',
    meta: '42 tracks · Spotify',
    schedule: 'Every Friday',
    cover:
      'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
  },
  recent: [
    {
      title: 'Midnight City',
      artist: 'M83',
      cover:
        'https://i.scdn.co/image/ab67616d0000b27362100064780b1d919a95fcf4',
    },
    {
      title: 'Dracula',
      artist: 'Tame Impala',
      cover:
        'https://i.scdn.co/image/ab67616d0000b2734806a1c10aa685b1b936158b',
    },
    {
      title: 'Nightcall',
      artist: 'Kavinsky',
      cover:
        'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
    },
  ],
} as const

/** Çalma listeleri vitrin mock verisi — gerçek kapaklar (Spotify CDN). */
export const MOCK_PLAYLISTS = {
  headline: 'Your playlists',
  library: [
    {
      id: 'gece',
      name: 'Night drive',
      trackCount: 42,
      platform: 'spotify',
      cover:
        'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
      active: true,
    },
    {
      id: 'mayis',
      name: 'May 2026',
      trackCount: 28,
      platform: 'spotify',
      cover:
        'https://i.scdn.co/image/ab67616d0000b27347a5eb940967bc37b899f3bd',
      rossoGenerated: true,
    },
    {
      id: 'sabah',
      name: 'Morning ritual',
      trackCount: 19,
      platform: 'spotify',
      cover:
        'https://i.scdn.co/image/ab67616d0000b273ec6e9c13eeed14eedbd5f7c9',
    },
    {
      id: 'odak',
      name: 'Focus mode',
      trackCount: 64,
      platform: 'spotify',
      cover:
        'https://i.scdn.co/image/ab67616d0000b27362100064780b1d919a95fcf4',
    },
  ],
  detail: {
    name: 'Night drive',
    description: 'Night road, synth and lo-fi — updated weekly.',
    trackCount: 42,
    duration: '2h 18m',
    platform: 'Spotify',
    cover:
      'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
    playingRank: 1,
    tracks: [
      {
        rank: 1,
        title: 'Midnight City',
        artist: 'M83',
        duration: '4:03',
        cover:
          'https://i.scdn.co/image/ab67616d0000b27362100064780b1d919a95fcf4',
      },
      {
        rank: 2,
        title: 'Nightcall',
        artist: 'Kavinsky',
        duration: '4:18',
        cover:
          'https://i.scdn.co/image/ab67616d0000b2731c08bca073e89ae32c68ffaa',
      },
      {
        rank: 3,
        title: 'Dracula',
        artist: 'Tame Impala',
        duration: '5:26',
        cover:
          'https://i.scdn.co/image/ab67616d0000b2734806a1c10aa685b1b936158b',
      },
      {
        rank: 4,
        title: 'Chamber Of Reflection',
        artist: 'Mac DeMarco',
        duration: '5:42',
        cover:
          'https://i.scdn.co/image/ab67616d0000b273ec6e9c13eeed14eedbd5f7c9',
      },
    ],
  },
  transfer: {
    label: 'Transfer queue',
    item: {
      name: 'Summer diary',
      trackCount: 12,
      from: 'YouTube',
      to: 'Spotify',
      cover:
        'https://i.scdn.co/image/ab67616d0000b273ec548c00d3ac2f10be73366d',
    },
  },
} as const
