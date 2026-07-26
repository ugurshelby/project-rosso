/**
 * build-test-playlists.mjs — Test profilleri için deterministik playlist üretimi.
 *
 * FAZ TEST-PLAYLIST (Efendim 2026-07-24 onayı, 2026-07-26 gece oturumunda uygulandı).
 *
 * NEDEN (plan 00 P1): test profilleri eşleşme motorunun girdisi. genre/taste/bio
 * dolu; TEK EKSİK playlist'ti (0/30 profilde playlist vardı). Eşleşme yüzeyi
 * `featured_playlist_id` okuyor — playlist'siz profil eksik görünüyor.
 *
 * §1.5 ÖLÇÜLEN GERÇEK (2026-07-26): Plan "test-fixtures/generate.mjs playlist
 * üretmiyor" diyordu ama generate.mjs'in {model}/user-0X çıktısı DİSKTE YOK
 * (kullanılmıyor, eski). Gerçek fixture'lar test-fixtures/erkek|kadin/{isim}/
 * altında (30 profil, her biri tracks.json 33 şarkı). Importer da var olmayan
 * docs/test-users/'a bakıyordu (ayrı düzeltme). Bu yüzden playlist üretimi
 * generate.mjs'e değil, importer'ın GERÇEKTEN okuduğu yola göre buraya yazıldı.
 *
 * TASARIM: Playlist içeriği profilin KENDİ tracks.json havuzundan türer (Rosso
 * felsefesi: "kullanıcının gerçek dinlemelerinin aynası", uydurma değil). Üretim
 * DETERMİNİSTİK (isim seed'li) — aynı profil her seed'de aynı playlist'i alır,
 * testte sabit doğrulanabilir. DB'ye dokunmaz; saf veri döndürür (§1.5: canlı
 * seed'den bağımsız birim testi mümkün).
 */

/** Basit deterministik PRNG (generate.mjs ile aynı mulberry32 ailesi). */
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** FNV-1a — string → uint32 tohum. */
function hashSeed(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Bir profil için playlist tanımları üretir (saf — DB'ye dokunmaz).
 *
 * @param {string} username  Seed anahtarı (deterministik üretim).
 * @param {Array<{title:string, artists:string[], genres?:string[]}>} tracks
 *        Profilin tracks.json havuzu.
 * @param {string} [platform='spotify']  Playlist platformu (profilin ana platformu).
 * @returns {Array<{name:string, description:string, is_public:boolean,
 *   is_featured:boolean, track_keys:string[]}>}
 *   track_keys = "title|artist0" (importer bunu gerçek tracks.id'ye çevirir).
 *   Tam olarak biri is_featured:true (featured_playlist_id ona atanır).
 */
export function buildProfilePlaylists(username, tracks, platform = 'spotify') {
  if (!Array.isArray(tracks) || tracks.length === 0) return []

  const rng = mulberry32(hashSeed(`playlist-${username}`))
  const keyOf = (t) => `${t.title.toLowerCase()}|${t.artists[0].toLowerCase()}`

  // Havuzu deterministik karıştır (Fisher-Yates, seed'li).
  const pool = [...tracks]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  // 1-2 playlist: küçük havuz (<12) → 1 playlist, aksi 2 (Efendim: "1-2 playlist").
  const count = pool.length >= 12 ? 2 : 1

  // Baskın tür → playlist adı (profilin karakterini yansıtır, jenerik değil).
  const genreFreq = {}
  for (const t of tracks) for (const g of t.genres ?? []) genreFreq[g] = (genreFreq[g] ?? 0) + 1
  const topGenre = Object.entries(genreFreq).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'karışık'

  const playlists = []

  // Playlist 1 (öne çıkan): baskın türden bir seçki — profilin imzası.
  const size1 = Math.min(pool.length, 8 + Math.floor(rng() * 5)) // 8-12 şarkı
  playlists.push({
    name: `${cap(topGenre)} Seçkisi`,
    description: `${cap(topGenre)} ağırlıklı favoriler — ${username} için otomatik derlendi (test profili).`,
    is_public: true,
    is_featured: true,
    track_keys: pool.slice(0, size1).map(keyOf),
  })

  // Playlist 2 (varsa): kalan havuzdan "karışık" bir liste.
  if (count === 2) {
    const rest = pool.slice(size1)
    const size2 = Math.min(rest.length, 6 + Math.floor(rng() * 5)) // 6-10 şarkı
    if (size2 >= 3) {
      playlists.push({
        name: 'Gündelik Karışık',
        description: `Ruh haline göre karışık dinlemeler (test profili).`,
        is_public: rng() < 0.5,
        is_featured: false,
        track_keys: rest.slice(0, size2).map(keyOf),
      })
    }
  }

  return playlists.map((p) => ({ ...p, platform }))
}

function cap(s) {
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1)
}
