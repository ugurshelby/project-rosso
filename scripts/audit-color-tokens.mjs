/**
 * Renk token denetimi — hardcoded hex taraması + WCAG kontrast ölçümü.
 * Çıktı: docs/design/rosso-kimligi/renk-denetim-raporu.json (git'e eklenir)
 *
 * Kullanım: node scripts/audit-color-tokens.mjs
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()

const SCAN_DIRS = [
  'src/components',
  'src/app',
  'apps/mobile/src/components',
  'apps/mobile/src/screens',
  'apps/mobile/src/lib',
]

const ALLOWLIST_FILES = new Set([
  'src/app/globals.css',
  'apps/mobile/src/theme/tokens.ts',
  'src/lib/genre-colors.ts',
  'src/lib/mood-tints.ts',
  'apps/mobile/src/lib/mood-tints.ts',
  'src/lib/error-page-theme.ts',
  'src/lib/cover-fallback.ts',
  'src/components/profile/ProfileHeader.tsx',
  'apps/mobile/src/lib/journey-palette.ts',
  'src/styles/marketing-theme.css',
])

const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g

function walk(dir, acc = []) {
  const abs = path.join(ROOT, dir)
  if (!statSync(abs, { throwIfNoEntry: false })?.isDirectory()) return acc
  for (const name of readdirSync(abs)) {
    if (name === 'node_modules' || name === '.next') continue
    const p = path.join(abs, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, acc)
    else if (/\.(css|tsx|ts|jsx|js)$/.test(name)) acc.push(path.relative(ROOT, p).replace(/\\/g, '/'))
  }
  return acc
}

function parseHex(hex) {
  let h = hex.slice(1)
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (h.length === 8) h = h.slice(0, 6)
  const n = parseInt(h, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function srgbToLinear(c) {
  const x = c / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(hex) {
  const { r, g, b } = parseHex(hex)
  const R = srgbToLinear(r)
  const G = srgbToLinear(g)
  const B = srgbToLinear(b)
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

function contrastRatio(fg, bg) {
  const L1 = relativeLuminance(fg)
  const L2 = relativeLuminance(bg)
  const lighter = Math.max(L1, L2)
  const darker = Math.min(L1, L2)
  return (lighter + 0.05) / (darker + 0.05)
}

function scanFile(rel) {
  const text = readFileSync(path.join(ROOT, rel), 'utf8')
  const matches = [...text.matchAll(HEX_RE)]
  const byHex = {}
  for (const m of matches) {
    const hex = m[0].toLowerCase()
    byHex[hex] = (byHex[hex] ?? 0) + 1
  }
  return { rel, total: matches.length, unique: Object.keys(byHex).length, byHex }
}

const files = [...new Set(SCAN_DIRS.flatMap((d) => walk(d)))]

const violations = []
const allowlisted = []

for (const rel of files) {
  if (rel.endsWith('.test.ts') || rel.endsWith('.test.tsx')) continue
  const result = scanFile(rel)
  if (result.total === 0) continue
  if (ALLOWLIST_FILES.has(rel)) {
    allowlisted.push(result)
  } else {
    violations.push(result)
  }
}

violations.sort((a, b) => b.total - a.total)

// Kanonik Deep Violet çiftleri — globals.css ölçüm notlarıyla uyumlu
const CONTRAST_PAIRS = [
  { fg: '#F4F4F5', bg: '#0A0910', label: 'text / bg', min: 4.5 },
  { fg: '#F4F4F5', bg: '#16141F', label: 'text / surface', min: 4.5 },
  { fg: '#F4F4F5', bg: '#1F1C2C', label: 'text / surface-hi', min: 4.5 },
  { fg: '#A5A0B5', bg: '#16141F', label: 'muted / surface', min: 4.5 },
  { fg: '#8B85A6', bg: '#16141F', label: 'faint / surface', min: 4.5 },
  { fg: '#8B85A6', bg: '#1F1C2C', label: 'faint / surface-hi', min: 4.5 },
  { fg: '#0A0910', bg: '#7C5CFF', label: 'on-accent / accent', min: 4.5 },
  { fg: '#0A0910', bg: '#9D84FF', label: 'on-accent / accent-hover', min: 4.5 },
  { fg: '#FFFFFF', bg: '#7C5CFF', label: 'white / accent (yasak)', min: 4.5 },
  { fg: '#FFFFFF', bg: '#9D84FF', label: 'white / accent-hover (yasak)', min: 4.5 },
  { fg: '#0A0910', bg: '#EF4444', label: 'error-on / error', min: 4.5 },
  { fg: '#0A0910', bg: '#F87171', label: 'error-on / error-hover', min: 4.5 },
  { fg: '#F4F4F5', bg: '#EF4444', label: 'text / error (yasak — dolu zemin)', min: 4.5 },
  { fg: '#0A0910', bg: '#10B981', label: 'on-dark / success', min: 4.5 },
  { fg: '#0A0910', bg: '#F59E0B', label: 'on-dark / warning', min: 4.5 },
]

const contrastReport = CONTRAST_PAIRS.map(({ fg, bg, label, min }) => {
  const ratio = contrastRatio(fg, bg)
  return {
    label,
    fg,
    bg,
    ratio: Math.round(ratio * 100) / 100,
    aaNormal: ratio >= min,
    aaLarge: ratio >= 3,
  }
})


/* ═══════════════════════════════════════════════════════════════════
   OKLCH ↔ HEX PARITY — 2026-08-10'da eklendi
   ═══════════════════════════════════════════════════════════════════
   🔴 NEDEN: Bu betik "0 ihlal" derken globals.css'teki OKLCH değerleri
   marka morunu **8,7 derece** kaydırmıştı (#7C5CFF → #625CFF, kırmızı
   kanalı 26 birim düşük). Betik yalnız hardcoded hex arıyordu;
   OKLCH dönüşümünün DOĞRULUĞUNU hiç kontrol etmiyordu.
   Yeşil rapor kanıt değildir — ölçtüğü şeye bak.

   Artık: OKLCH token'ları sRGB'ye çevrilip referans HEX ile
   karşılaştırılır. Kanal başına 2 birimden büyük fark = ihlal. */

const OKLCH_REFERANS = {
  '--bg': '#0A0910',
  '--surface': '#16141F',
  '--surface-hi': '#1F1C2C',
  '--border': '#2A2637',
  '--text': '#F4F4F5',
  '--muted': '#A5A0B5',
  '--faint': '#8B85A6',
  '--accent': '#7C5CFF',
  '--accent-hover': '#9D84FF',
}

function oklchToRgb(L, C, H) {
  const h = (H * Math.PI) / 180
  const a = C * Math.cos(h)
  const b2 = C * Math.sin(h)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b2
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b2
  const s_ = L - 0.0894841775 * a - 1.291485548 * b2
  const l = l_ ** 3, m = m_ ** 3, s2 = s_ ** 3
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s2
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s2
  const b3 = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s2
  const f = (x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055
    return Math.round(Math.max(0, Math.min(1, v)) * 255)
  }
  return { r: f(r), g: f(g), b: f(b3) }
}

const cssKaynak = readFileSync(path.join(ROOT, 'src/app/globals.css'), 'utf8')
const parityIhlalleri = []
for (const [token, refHex] of Object.entries(OKLCH_REFERANS)) {
  const m = cssKaynak.match(
    new RegExp(`${token}:\\s*oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`),
  )
  if (!m) continue
  const got = oklchToRgb(Number(m[1]) / 100, Number(m[2]), Number(m[3]))
  const ref = parseHex(refHex)
  const fark = Math.max(
    Math.abs(got.r - ref.r), Math.abs(got.g - ref.g), Math.abs(got.b - ref.b),
  )
  if (fark > 2) {
    parityIhlalleri.push({
      token, refHex,
      uretilen: '#' + [got.r, got.g, got.b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase(),
      maxKanalFarki: fark,
    })
  }
}

const report = {
  generatedAt: new Date().toISOString().slice(0, 10),
  summary: {
    filesScanned: files.length,
    violationFiles: violations.length,
    violationHexCount: violations.reduce((s, v) => s + v.total, 0),
    allowlistedFiles: allowlisted.length,
  },
  topViolations: violations.slice(0, 25),
  contrast: contrastReport,
  contrastFailures: contrastReport.filter((c) => !c.aaNormal && c.label.includes('yasak') === false),
  oklchParityIhlalleri: parityIhlalleri,
}

const outPath = path.join(ROOT, 'docs/design/rosso-kimligi/renk-denetim-raporu.json')
writeFileSync(outPath, JSON.stringify(report, null, 2))

console.log(`Renk denetimi tamamlandı → ${path.relative(ROOT, outPath)}`)
console.log(`İhlal dosyası: ${report.summary.violationFiles}, toplam hex: ${report.summary.violationHexCount}`)
console.log(`Kontrast başarısız (kanonik çiftler): ${report.contrastFailures.length}`)
console.log(`OKLCH↔HEX parity ihlali: ${parityIhlalleri.length}`)
for (const i of parityIhlalleri) {
  console.error(
    `  🔴 ${i.token}: ${i.refHex} beklenirken ${i.uretilen} üretiliyor ` +
      `(kanal farkı ${i.maxKanalFarki})`,
  )
}
if (parityIhlalleri.length > 0) process.exitCode = 1
