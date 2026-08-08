/**
 * FAZ 0 — Landing/auth responsive audit (read-only).
 * Çıktı: ../rosso-audit/before/ + ../rosso-audit/faz0-overflow.json
 */
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const PORT = 3847
const BASE = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`

const VIEWPORTS = [320, 360, 375, 390, 414, 430, 480, 600, 768, 834, 1024, 1280, 1440, 1920, 2560]

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'pricing', path: '/pricing' },
  { name: 'blog', path: '/blog' },
  { name: 'blog-slug', path: '/blog/isrc-ile-eslestirme' },
  { name: 'help', path: '/help' },
  { name: 'privacy', path: '/privacy' },
  { name: 'login', path: '/login' },
  { name: 'register', path: '/register' },
  { name: 'forgot-password', path: '/forgot-password' },
  { name: 'update-password', path: '/update-password' },
]

const OVERFLOW_SCRIPT = `[...document.querySelectorAll('*')].filter(el => {
  const r = el.getBoundingClientRect();
  return r.right > document.documentElement.clientWidth + 1 || r.left < -1;
}).map(el => ({
  tag: el.tagName,
  cls: typeof el.className === 'string' ? el.className.slice(0, 120) : '',
  right: Math.round(el.getBoundingClientRect().right),
  left: Math.round(el.getBoundingClientRect().left),
  vw: document.documentElement.clientWidth
}))`

async function main() {
  const outDir = path.join('..', 'rosso-audit', 'before')
  await mkdir(outDir, { recursive: true })

  const browser = await chromium.launch()
  const overflowReport = {}

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp, height: Math.min(900, Math.round(vp * 1.8)) } })
    const page = await context.newPage()

    for (const { name, path: p } of PAGES) {
      const url = `${BASE}${p}`
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 })
        await page.waitForTimeout(250)
        const file = `${name}-${vp}.png`
        await page.screenshot({ path: path.join(outDir, file), fullPage: true })
        const overflow = await page.evaluate(OVERFLOW_SCRIPT)
        if (overflow.length) {
          overflowReport[`${name}@${vp}`] = overflow.slice(0, 15)
        }
      } catch (err) {
        overflowReport[`${name}@${vp}`] = { error: String(err) }
      }
    }
    await context.close()
  }

  await writeFile(
    path.join('..', 'rosso-audit', 'faz0-overflow.json'),
    JSON.stringify(overflowReport, null, 2),
    'utf8',
  )
  await browser.close()
  console.log('FAZ0 audit done. Overflow keys:', Object.keys(overflowReport).length)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
