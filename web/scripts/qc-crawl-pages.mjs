import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const BASE = 'http://localhost:3847'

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
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push({ page: page.url(), text: msg.text() })
    }
  })
  page.on('pageerror', (err) => {
    errors.push({ page: page.url(), text: err.message })
  })

  console.log('Logging in...')
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
  await page.fill('input[type="email"]', env.ROSSO_EMAIL)
  await page.fill('input[type="password"]', env.ROSSO_PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 })
  console.log('Logged in successfully.\n')

  const routes = [
    '/dashboard',
    '/playlists',
    '/playlists/mood',
    '/playlists/liked',
    '/journey',
    '/recap',
    '/taste',
    '/gecmis',
    '/settings',
    '/profile',
  ]

  const results = []

  for (const route of routes) {
    const start = Date.now()
    const response = await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    const elapsed = Date.now() - start
    const status = response ? response.status() : 'no-resp'
    const title = await page.title()
    console.log(`[${status}] ${route.padEnd(20)} (${elapsed}ms) - Title: "${title}"`)
    results.push({ route, status, elapsed, title })
  }

  await browser.close()

  console.log('\n=== QUALITY AUDIT SUMMARY ===')
  console.log(`Visited ${routes.length} main pages.`)
  if (errors.length === 0) {
    console.log('✅ ZERO console errors or unhandled page errors across all routes!')
  } else {
    console.warn(`⚠️ Found ${errors.length} console errors:`, errors)
  }
}

run().catch((err) => {
  console.error('Audit crawler error:', err)
  process.exit(1)
})
