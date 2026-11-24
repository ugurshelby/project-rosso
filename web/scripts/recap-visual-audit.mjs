import { chromium } from 'playwright'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const BASE = 'http://localhost:3847'
const OUT_DIR = 'C:\\Users\\ts\\.gemini\\antigravity-ide\\brain\\af274669-cec3-49bb-aa16-ab659814251f\\recap-audit'
mkdirSync(OUT_DIR, { recursive: true })

const VIEWPORTS = [
  { label: 'desktop', width: 1920, height: 1080, isMobile: false },
  { label: 'tablet', width: 1024, height: 1366, isMobile: false },
  { label: 'mobile', width: 430, height: 932, isMobile: true, hasTouch: true },
]

function loadEnv() {
  const raw = readFileSync('.env.local', 'utf8')
  const env = {}
  for (const line of raw.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 1) continue
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')
  }
  return env
}

async function run() {
  const env = loadEnv()
  const email = env.ROSSO_EMAIL
  const password = env.ROSSO_PASSWORD

  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  console.log('Edge browser launched.')

  const samples = [
    { type: 'monthly', label: 'August 2026', path: '/recap/August 2026' },
    { type: 'yearly', label: '2025', path: '/recap/2025' },
  ]

  for (const vp of VIEWPORTS) {
    console.log(`\n=== Starting viewport: ${vp.label} (${vp.width}x${vp.height}) ===`)
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
    })
    const page = await context.newPage()

    // Login
    console.log('Logging in...')
    await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
    await page.fill('input[type="email"]', email)
    await page.fill('input[type="password"]', password)
    await page.click('button[type="submit"]')
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 })
    console.log('Logged in successfully.')

    for (const sample of samples) {
      console.log(`\n--- Capturing ${sample.type}: ${sample.label} (${vp.label}) ---`)
      await page.goto(`${BASE}${sample.path}`, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(1500)

      // Find all story bar segments
      const segments = page.locator('button[aria-label$=". karta git"]')
      const count = await segments.count()
      console.log(`Found ${count} story segments for ${sample.label}`)

      for (let i = 0; i < count; i++) {
        const seg = segments.nth(i)
        await seg.click()
        await page.waitForTimeout(800)

        // Capture screenshot of the card stage or full viewport
        const filename = `${sample.type}_${vp.label}_card${i + 1}.png`
        const filepath = join(OUT_DIR, filename)
        await page.screenshot({ path: filepath, fullPage: false })
        console.log(`Saved: ${filename}`)
      }
    }

    await context.close()
  }

  await browser.close()
  console.log('\nAll recap screenshots successfully captured in:', OUT_DIR)
}

run().catch((err) => {
  console.error('Error running recap visual audit:', err)
  process.exit(1)
})
