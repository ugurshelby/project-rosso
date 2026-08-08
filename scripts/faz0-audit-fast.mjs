/**
 * FAZ 0 — hızlı taşma + temsili ekran görüntüsü (tüm viewport'lar taşma, 6 genişlik tam sayfa).
 */
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const BASE = 'http://localhost:3847'
const ALL_VP = [320, 360, 375, 390, 414, 430, 480, 600, 768, 834, 1024, 1280, 1440, 1920, 2560]
const SHOT_VP = [320, 390, 768, 1024, 1440, 2560]
const PAGES = [
  ['home', '/'],
  ['pricing', '/pricing'],
  ['blog', '/blog'],
  ['blog-slug', '/blog/isrc-ile-eslestirme'],
  ['help', '/help'],
  ['privacy', '/privacy'],
  ['login', '/login'],
  ['register', '/register'],
  ['forgot-password', '/forgot-password'],
  ['update-password', '/update-password'],
]

const OVERFLOW = `(() => {
  const vw = document.documentElement.clientWidth;
  return [...document.querySelectorAll('*')].filter(el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && (r.right > vw + 1 || r.left < -1);
  }).map(el => ({
    tag: el.tagName,
    cls: typeof el.className === 'string' ? el.className.slice(0, 100) : '',
    right: Math.round(el.getBoundingClientRect().right),
    left: Math.round(el.getBoundingClientRect().left),
    vw
  }));
})()`

async function main() {
  const outDir = path.join('..', 'rosso-audit', 'before')
  await mkdir(outDir, { recursive: true })
  const browser = await chromium.launch({ headless: true })
  const overflow = {}

  for (const vp of ALL_VP) {
    const ctx = await browser.newContext({ viewport: { width: vp, height: 800 } })
    const page = await ctx.newPage()
    for (const [name, p] of PAGES) {
      await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 30_000 })
      await page.waitForTimeout(150)
      const items = await page.evaluate(OVERFLOW)
      if (items.length) overflow[`${name}@${vp}`] = items.slice(0, 12)
      if (SHOT_VP.includes(vp)) {
        await page.screenshot({ path: path.join(outDir, `${name}-${vp}.png`), fullPage: true })
      }
    }
    await ctx.close()
  }

  await writeFile(path.join('..', 'rosso-audit', 'faz0-overflow.json'), JSON.stringify(overflow, null, 2))
  await browser.close()
  console.log('done', Object.keys(overflow).length, 'overflow cases')
}

main().catch((e) => { console.error(e); process.exit(1) })
