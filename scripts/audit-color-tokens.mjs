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
}

const outPath = path.join(ROOT, 'docs/design/rosso-kimligi/renk-denetim-raporu.json')
writeFileSync(outPath, JSON.stringify(report, null, 2))

console.log(`Renk denetimi tamamlandı → ${path.relative(ROOT, outPath)}`)
console.log(`İhlal dosyası: ${report.summary.violationFiles}, toplam hex: ${report.summary.violationHexCount}`)
console.log(`Kontrast başarısız (kanonik çiftler): ${report.contrastFailures.length}`)
