/**
 * build-test-playlists.selftest.mjs — buildProfilePlaylists() saf doğrulaması.
 *
 * Vitest yalnız src/** kapsıyor (config bilinçli sınır); bu betik scripts/
 * altındaki saf fonksiyonu node ile bağımsız doğrular — DB'ye DOKUNMAZ (§1.5:
 * canlı seed'den bağımsız). Çalıştır: `node scripts/lib/build-test-playlists.selftest.mjs`
 */
import { buildProfilePlaylists } from './build-test-playlists.mjs'

let pass = 0
let fail = 0
function check(name, cond) {
  if (cond) { pass++; console.log(`  ✓ ${name}`) }
  else { fail++; console.error(`  ✗ ${name}`) }
}

// 33 şarkılık gerçekçi havuz (test-fixtures profillerinin boyutu).
const bigPool = Array.from({ length: 33 }, (_, i) => ({
  title: `Track ${i}`,
  artists: [`Artist ${i % 7}`],
  genres: i % 3 === 0 ? ['hip-hop', 'rap'] : i % 3 === 1 ? ['indie rock'] : ['pop'],
}))

const p = buildProfilePlaylists('alp_cetin', bigPool)

check('büyük havuz → 2 playlist', p.length === 2)
check('tam olarak 1 öne çıkan (featured)', p.filter((x) => x.is_featured).length === 1)
check('öne çıkan ilk sırada', p[0].is_featured === true)
check('baskın tür adda (hip-hop → "Hip-hop Seçkisi")', p[0].name.toLowerCase().includes('hip-hop'))
check('öne çıkanda 8-12 şarkı', p[0].track_keys.length >= 8 && p[0].track_keys.length <= 12)
check('track_keys "title|artist" formatında', /^.+\|.+$/.test(p[0].track_keys[0]))
check('platform varsayılan spotify', p[0].platform === 'spotify')
check('name/description dolu', p.every((x) => x.name && x.description))

// Determinizm: aynı seed → aynı çıktı.
const p2 = buildProfilePlaylists('alp_cetin', bigPool)
check('deterministik (aynı username → aynı liste)', JSON.stringify(p) === JSON.stringify(p2))
const pOther = buildProfilePlaylists('zeynep_koc', bigPool)
check('farklı username → farklı sıralama', JSON.stringify(p) !== JSON.stringify(pOther))

// Küçük havuz → 1 playlist.
const smallPool = bigPool.slice(0, 8)
const ps = buildProfilePlaylists('mini', smallPool)
check('küçük havuz (<12) → 1 playlist', ps.length === 1)
check('küçük havuzda öne çıkan var', ps[0]?.is_featured === true)

// Boş havuz → boş.
check('boş havuz → boş dizi', buildProfilePlaylists('bos', []).length === 0)

// Platform parametresi.
const pApple = buildProfilePlaylists('x', bigPool, 'apple')
check('platform parametresi geçiyor', pApple.every((x) => x.platform === 'apple'))

// track_keys havuzdan geliyor (uydurma değil).
const poolKeys = new Set(bigPool.map((t) => `${t.title.toLowerCase()}|${t.artists[0].toLowerCase()}`))
check('tüm track_keys havuzdan (uydurma yok)', p.every((pl) => pl.track_keys.every((k) => poolKeys.has(k))))

console.log(`\n${pass} geçti, ${fail} başarısız.`)
process.exit(fail === 0 ? 0 : 1)
