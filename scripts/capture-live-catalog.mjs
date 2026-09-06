import { chromium } from 'playwright'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const BASE = 'http://localhost:3847'
const outputDir = 'C:/Users/ts/.gemini/antigravity-ide/brain/4a4b5ed2-21d2-48df-b6cd-bf4bdd98cc6e/scratch/screenshots'

if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true })
}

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
  let browser
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true })
  } catch {
    browser = await chromium.launch({ headless: true })
  }

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  })
  const page = await context.newPage()

  console.log('Logging in...')
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
  await page.fill('input[type="email"]', env.ROSSO_EMAIL)
  await page.fill('input[type="password"]', env.ROSSO_PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 })
  console.log('Logged in successfully.\n')

  // Go to gecmis tab=albums
  console.log('Visiting /gecmis?tab=albums...')
  await page.goto(`${BASE}/gecmis?tab=albums`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)

  // Find first album link
  const albumLinks = await page.$$('a[href^="/album/"]')
  console.log(`Found ${albumLinks.length} album links.`)
  if (albumLinks.length > 0) {
    const href = await albumLinks[0].getAttribute('href')
    console.log('Navigating to first album:', href)
    await page.goto(`${BASE}${href}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(outputDir, 'live_album_desktop.png') })

    // Mobile view of the same album
    const mContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      storageState: await context.storageState(),
    })
    const mPage = await mContext.newPage()
    await mPage.goto(`${BASE}${href}`, { waitUntil: 'networkidle' })
    await mPage.waitForTimeout(1000)
    await mPage.screenshot({ path: path.join(outputDir, 'live_album_mobile.png') })
    await mContext.close()
  }

  // Go to gecmis tracks tab
  console.log('Visiting /gecmis?tab=tracks...')
  await page.goto(`${BASE}/gecmis?tab=tracks`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1000)
  const trackLinks = await page.$$('a[href^="/track/"]')
  console.log(`Found ${trackLinks.length} track links.`)
  if (trackLinks.length > 0) {
    const href = await trackLinks[0].getAttribute('href')
    console.log('Navigating to first track:', href)
    await page.goto(`${BASE}${href}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(outputDir, 'live_track_desktop.png') })
  }

  // Find artist link
  const artistLinks = await page.$$('a[href^="/artist/"]')
  console.log(`Found ${artistLinks.length} artist links.`)
  if (artistLinks.length > 0) {
    const href = await artistLinks[0].getAttribute('href')
    console.log('Navigating to first artist:', href)
    await page.goto(`${BASE}${href}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: path.join(outputDir, 'live_artist_desktop.png') })
  }

  await browser.close()
  console.log('Live catalog screenshots done!')
}

run().catch((e) => {
  console.error('Error during live catalog capture:', e)
  process.exit(1)
})
