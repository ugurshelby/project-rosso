/**
 * FAZ 0 CSS envanter — marketing + auth + marketing components
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const TARGETS = [
  'src/app/(marketing)',
  'src/app/(auth)',
  'src/components/marketing',
  'src/styles/marketing-theme.css',
  'src/styles/marketing-surfaces.css',
]

function walk(dir, acc = []) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return acc
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, acc)
    else if (/\.(css|tsx|ts)$/.test(name)) acc.push(p)
  }
  return acc
}

function analyzeFile(rel) {
  const abs = path.join(ROOT, rel)
  const text = readFileSync(abs, 'utf8')
  const lines = text.split('\n').length
  const media = (text.match(/@media\s*\(/g) ?? []).length
  const hex = (text.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).length
  const fixedPx = (text.match(/\b\d+px\b/g) ?? []).length
  const vh100 = (text.match(/\b100vh\b/g) ?? []).length
  const dvh100 = (text.match(/\b100dvh\b/g) ?? []).length
  return { rel, lines, media, hex, fixedPx, vh100, dvh100 }
}

const files = []
for (const t of TARGETS) {
  const abs = path.join(ROOT, t)
  const st = statSync(abs, { throwIfNoEntry: false })
  if (!st) continue
  if (st.isDirectory()) {
    for (const f of walk(abs)) files.push(path.relative(ROOT, f))
  } else files.push(t)
}

const rows = files.map(analyzeFile).sort((a, b) => b.lines - a.lines)
console.log(JSON.stringify(rows, null, 2))
