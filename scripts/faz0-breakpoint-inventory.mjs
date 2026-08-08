/**
 * FAZ 0 breakpoint envanteri — marketing/auth kapsamı
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const DIRS = ['src/app/(marketing)', 'src/app/(auth)', 'src/components/marketing', 'src/styles/marketing-surfaces.css', 'src/styles/marketing-theme.css']

function collectFiles() {
  const out = []
  for (const d of DIRS) {
    const abs = path.join(ROOT, d)
    const st = statSync(abs, { throwIfNoEntry: false })
    if (!st) continue
    if (st.isFile()) { out.push(abs); continue }
    const walk = (dir) => {
      for (const n of readdirSync(dir)) {
        const p = path.join(dir, n)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(css|tsx)$/.test(n)) out.push(p)
      }
    }
    walk(abs)
  }
  return out
}

const bpMap = new Map()
const re = /@media\s*\(([^)]+)\)/g
for (const file of collectFiles()) {
  const text = readFileSync(file, 'utf8')
  let m
  while ((m = re.exec(text))) {
    const cond = m[1].trim()
    if (cond.includes('prefers-reduced-motion') || cond.includes('prefers-color-scheme')) continue
    const key = cond.replace(/\s+/g, ' ')
    const rel = path.relative(ROOT, file)
    if (!bpMap.has(key)) bpMap.set(key, new Set())
    bpMap.get(key).add(rel)
  }
}

const rows = [...bpMap.entries()]
  .map(([cond, files]) => ({ condition: cond, fileCount: files.size, files: [...files].sort() }))
  .sort((a, b) => b.fileCount - a.fileCount)

console.log(JSON.stringify(rows, null, 2))
