/**
 * Rosso mobil ikon/splash üreteci — sıfır bağımlılık.
 *
 * Neden script: `assets/` boştu, APK Expo'nun varsayılan ikonuyla çıkıyordu
 * (2026-08-04 denetimi). Bir tasarım aracına bağlamak yerine üretimi
 * tekrarlanabilir kıldık: palet değişirse `npm run icons` yeniden üretir.
 *
 * Değerler `src/theme/tokens.ts` Deep Violet paletiyle AYNI — ikon uygulamanın
 * ilk göründüğü yüzeydir, palet dışına çıkarsa kimlik ilk temasta kırılır.
 *
 * Not: PNG'yi elle kodluyoruz (zlib + CRC32). Harici paket eklemek, yalnız
 * ikon üretmek için APK'ya girmeyen bir bağımlılık daha demek olurdu.
 */

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

// ── tokens.ts ile birebir ──
const BG = [0x0a, 0x09, 0x10] // colors.bg
const ACCENT = [0x7c, 0x5c, 0xff] // colors.accent
const ACCENT_HI = [0x9d, 0x84, 0xff] // colors.accentHover
const FG = [0xf4, 0xf4, 0xf5] // colors.textPrimary

// ── Minimal PNG kodlayıcı ──
const CRC_TABLE = (() => {
  const t = []
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const cr = Buffer.alloc(4)
  cr.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, cr])
}

function makePNG(w, h, draw) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0 // filter type: none
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = draw(x, y, w, h)
      const o = y * (w * 4 + 1) + 1 + x * 4
      raw[o] = r
      raw[o + 1] = g
      raw[o + 2] = b
      raw[o + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type: RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ── Çizim yardımcıları ──
const lerp = (a, b, t) => a + (b - a) * t
const mix = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t)),
]

/** Kenar yumuşatma için 3x3 örnekleme — "R" harfinin kenarları tırtıklı kalmasın. */
function supersample(x, y, w, h, test) {
  let hits = 0
  for (let sy = 0; sy < 3; sy++) {
    for (let sx = 0; sx < 3; sx++) {
      if (test(x + (sx + 0.5) / 3, y + (sy + 0.5) / 3, w, h)) hits++
    }
  }
  return hits / 9
}

/**
 * Rosso işareti: yuvarlatılmış kare içinde stilize "R".
 * Harf, geometrik dikdörtgen/daire testleriyle çizilir — font dosyası
 * gerektirmez, her boyutta aynı oranı korur.
 */
function markAlpha(fx, fy, w, h) {
  const u = fx / w
  const v = fy / h

  // Harf kutusu: ortada, %52 genişlik / %58 yükseklik
  const bx0 = 0.3,
    bx1 = 0.7,
    by0 = 0.24,
    by1 = 0.76
  if (u < bx0 || u > bx1 || v < by0 || v > by1) return false

  const lu = (u - bx0) / (bx1 - bx0) // 0..1 harf içi
  const lv = (v - by0) / (by1 - by0)

  const stem = 0.26 // dikey gövde kalınlığı
  const bowlBottom = 0.52 // "R"in yuvarlak kısmının bittiği yer

  // Dikey gövde (sol sütun)
  if (lu <= stem) return true

  // Üst kase (bowl): dış elips içinde, iç elips dışında
  if (lv <= bowlBottom) {
    const cx = stem,
      cy = bowlBottom / 2
    const rx = 0.74,
      ry = bowlBottom / 2
    const dx = (lu - cx) / rx,
      dy = (lv - cy) / ry
    const outer = dx * dx + dy * dy <= 1
    const irx = rx - stem,
      iry = ry - stem * 0.62
    const idx = (lu - cx) / irx,
      idy = (lv - cy) / iry
    const inner = irx > 0 && iry > 0 && idx * idx + idy * idy < 1
    return outer && !inner
  }

  // Alt bacak: kaseden sağ-alta uzanan çapraz
  const t = (lv - bowlBottom) / (1 - bowlBottom)
  const legCenter = stem + t * 0.52
  return Math.abs(lu - legCenter) <= stem * 0.62
}

/** Yuvarlatılmış kare maskesi (adaptif ikon dışındaki kullanımlar için). */
function roundedSquare(fx, fy, w, h, radiusRatio) {
  const r = w * radiusRatio
  const x = fx,
    y = fy
  const inX = x >= r && x <= w - r
  const inY = y >= r && y <= h - r
  if (inX || inY) return x >= 0 && x <= w && y >= 0 && y <= h
  const cx = x < r ? r : w - r
  const cy = y < r ? r : h - r
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

/**
 * Ana ikon çizimi.
 * @param rounded false ise tam kare (adaptif ikon foreground — Android kendi maskeler)
 */
function drawIcon(rounded) {
  return (x, y, w, h) => {
    const inside = rounded ? supersample(x, y, w, h, (fx, fy) => roundedSquare(fx, fy, w, h, 0.22)) : 1
    if (inside <= 0) return [0, 0, 0, 0]

    // Zemin: sol üstten sağ alta accent gradyanı (ışık tek yönlü — §3.2)
    const t = (x / w) * 0.5 + (y / h) * 0.5
    const base = mix(ACCENT_HI, ACCENT, t)

    // Harf
    const a = supersample(x, y, w, h, markAlpha)
    const rgb = a > 0 ? mix(base, FG, a) : base

    return [rgb[0], rgb[1], rgb[2], Math.round(255 * inside)]
  }
}

/** Splash: koyu zemin, ortada küçük işaret. */
function drawSplash(x, y, w, h) {
  // İşaret merkezde, genişliğin %28'i kadar
  const s = w * 0.28
  const ox = (w - s) / 2
  const oy = (h - s) / 2
  if (x >= ox && x < ox + s && y >= oy && y < oy + s) {
    const lx = x - ox,
      ly = y - oy
    const inside = supersample(lx, ly, s, s, (fx, fy) => roundedSquare(fx, fy, s, s, 0.22))
    if (inside > 0) {
      const t = (lx / s) * 0.5 + (ly / s) * 0.5
      const base = mix(ACCENT_HI, ACCENT, t)
      const a = supersample(lx, ly, s, s, markAlpha)
      const rgb = a > 0 ? mix(base, FG, a) : base
      return [rgb[0], rgb[1], rgb[2], Math.round(255 * inside)]
    }
  }
  return [BG[0], BG[1], BG[2], 255]
}

// ── Üretim ──
const outDir = path.join(__dirname, '..', 'assets')
fs.mkdirSync(outDir, { recursive: true })

const targets = [
  ['icon.png', 1024, 1024, drawIcon(true)],
  // Adaptif foreground: Android kendi maskesini uygular → köşe yuvarlatma YOK,
  // ve içerik güvenli alanda kalsın diye işaret zaten %52 genişlikte.
  ['adaptive-icon.png', 1024, 1024, drawIcon(false)],
  ['favicon.png', 96, 96, drawIcon(true)],
  ['splash.png', 1284, 1284, drawSplash],
]

for (const [name, w, h, draw] of targets) {
  const buf = makePNG(w, h, draw)
  fs.writeFileSync(path.join(outDir, name), buf)
  console.log(`  ${name.padEnd(20)} ${w}x${h}  ${(buf.length / 1024).toFixed(1)} kB`)
}

console.log('\nİkonlar üretildi: apps/mobile/assets/')
