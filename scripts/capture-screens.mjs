/**
 * capture-screens.mjs — Rosso'nun tüm sayfalarının ekran görüntüsünü alır.
 *
 * Amaç: Cursor'un UI/metin kalitesi çalışması için görsel referans üretmek
 * (bkz. docs/superpowers/specs/2026-07-10-cursor-ui-metin-kalitesi-spec.md).
 *
 * SALT OKUMA: hiçbir form gönderilmez, hiçbir veri değiştirilmez.
 * Yalnız giriş yapılır ve sayfalar gezilir.
 *
 * Kullanım:
 *   ROSSO_EMAIL=... ROSSO_PASSWORD=... node scripts/capture-screens.mjs
 *
 * Opsiyonel:
 *   ROSSO_BASE_URL=https://project-rosso.vercel.app   (varsayılan)
 *   ROSSO_ADMIN_PIN=...        verilirse /admin sayfaları da çekilir
 *   ROSSO_ONLY=desktop|mobile  tek genişlik
 *
 * Çıktı: docs/superpowers/reports/screens/{desktop|mobile}/{ad}.png
 */
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// .env.local'i ortama yükle (zaten tanımlıysa üzerine yazmaz).
// Değerler ASLA loglanmaz.
try {
  const raw = await readFile(join(ROOT, '.env.local'), 'utf8')
  for (const line of raw.split('\n')) {
    const m = line.trim().match(/^([A-Z0-9_]+)\s*=\s*(.*)$/)
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
    }
  }
} catch {
  // .env.local yoksa sorun değil — ortam değişkenleri doğrudan verilmiş olabilir.
}

const BASE = process.env.ROSSO_BASE_URL ?? 'https://project-rosso.vercel.app'
const EMAIL = process.env.ROSSO_EMAIL
const PASSWORD = process.env.ROSSO_PASSWORD
const ADMIN_PIN = process.env.ROSSO_ADMIN_PIN
const ONLY = process.env.ROSSO_ONLY

if (!EMAIL || !PASSWORD) {
  console.error('HATA: ROSSO_EMAIL ve ROSSO_PASSWORD gerekli (.env.local veya ortam değişkeni).')
  process.exit(1)
}

// Dinamik rotalar için canlıdan alınmış gerçek örnekler.
const SAMPLE_USERNAME = 'Ferzan'
const SAMPLE_PLAYLIST = '06f993b7-1275-4a59-bd77-39f57a366d0b'

/** [dosya adı, yol, giriş gerekli mi] */
const PUBLIC_PAGES = [
  ['landing', '/'],
  ['pricing', '/pricing'],
  ['blog', '/blog'],
  ['help', '/help'],
  ['privacy', '/privacy'],
  ['login', '/login'],
  ['register', '/register'],
  ['forgot-password', '/forgot-password'],
]

const AUTH_PAGES = [
  ['dashboard', '/dashboard'],
  ['taste', '/taste'],
  ['recap', '/recap'],
  ['playlists', '/playlists'],
  ['playlist-detay', `/playlists/${SAMPLE_PLAYLIST}`],
  ['migrate', '/migrate'],
  ['discover', '/discover'],
  ['messages', '/messages'],
  ['profile', '/profile'],
  ['public-profile', `/u/${SAMPLE_USERNAME}`],
  ['data', '/data'],
  ['settings', '/settings'],
  ['settings-platforms', '/settings/platforms'],
  ['settings-privacy', '/settings/privacy'],
  ['settings-export', '/settings/export'],
  ['settings-automations', '/settings/automations'],
  ['settings-profile-info', '/settings/profile-info'],
]

const ADMIN_PAGES = [
  ['admin', '/admin'],
  ['admin-users', '/admin/users'],
  ['admin-jobs', '/admin/jobs'],
  ['admin-system', '/admin/system'],
  ['admin-platform-sync', '/admin/platform-sync'],
]

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
].filter((v) => !ONLY || v.name === ONLY)

/** Sayfa yerleşene kadar bekle — ağ sussun, animasyonlar bitsin. */
async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {})
  await page.waitForTimeout(1200) // lazy görseller + geçişler
}

async function shoot(page, dir, name, path) {
  const url = `${BASE}${path}`
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    await settle(page)

    // Giriş duvarına çarptık mı?
    if (new URL(page.url()).pathname.startsWith('/login') && path !== '/login') {
      console.log(`  ⚠  ${name.padEnd(24)} → /login'e yönlendi (oturum yok?)`)
      return false
    }

    await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true })
    console.log(`  ✓  ${name}`)
    return true
  } catch (err) {
    console.log(`  ✗  ${name.padEnd(24)} ${String(err).slice(0, 70)}`)
    return false
  }
}

// Not: form <label> yerine WaveInput bileşeni kullanıyor → getByLabel çalışmaz.
// name/type nitelikleri en sağlam seçici.
async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('input[name="email"]', { timeout: 20_000 })
  await page.fill('input[name="email"]', EMAIL)
  await page.fill('input[name="password"]', PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30_000 })
  await settle(page)
}

// PIN butonu `disabled={pin.length !== 6}` — React state dolmadan tıklanamaz.
// fill() onChange'i tetiklemiyor; input'a odaklanıp tuş tuş yazmak gerekiyor.
async function unlockAdmin(page) {
  await page.goto(`${BASE}/admin/verify`, { waitUntil: 'networkidle' })
  const input = page.locator('input[type="password"]')
  await input.waitFor({ timeout: 20_000 })
  await input.click()
  await input.pressSequentially(ADMIN_PIN, { delay: 80 })
  await page.waitForTimeout(500)

  const submit = page.locator('button[type="submit"]')
  if (await submit.isDisabled()) {
    throw new Error('PIN girildi ama buton hâlâ devre dışı (PIN 6 rakam olmalı)')
  }
  await submit.click()
  await page.waitForTimeout(3000)
}

async function main() {
  console.log(`Hedef: ${BASE}`)
  console.log(`Genişlikler: ${VIEWPORTS.map((v) => v.name).join(', ')}\n`)

  const browser = await chromium.launch()
  let ok = 0
  let fail = 0

  for (const vp of VIEWPORTS) {
    const dir = join(ROOT, 'docs/superpowers/reports/screens', vp.name)
    await mkdir(dir, { recursive: true })
    console.log(`\n── ${vp.name} (${vp.width}px) ──`)

    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      locale: 'tr-TR',
      colorScheme: 'dark',
    })
    const page = await ctx.newPage()

    console.log(' herkese açık:')
    for (const [name, path] of PUBLIC_PAGES) {
      ;(await shoot(page, dir, name, path)) ? ok++ : fail++
    }

    console.log(' giriş yapılıyor…')
    try {
      await login(page)
      console.log(' ✓ giriş başarılı\n oturumlu sayfalar:')
      for (const [name, path] of AUTH_PAGES) {
        ;(await shoot(page, dir, name, path)) ? ok++ : fail++
      }
    } catch (err) {
      console.log(` ✗ GİRİŞ BAŞARISIZ: ${String(err).slice(0, 90)}`)
      console.log('   → oturumlu sayfalar (17 adet) ÇEKİLEMEDİ')
      fail++
    }

    // Admin ayrı bir kapı — giriş başarılıysa bile PIN takılabilir.
    if (!ADMIN_PIN) {
      console.log(' (ROSSO_ADMIN_PIN yok → admin sayfaları atlandı)')
    } else {
      try {
        console.log(' admin PIN giriliyor…')
        await unlockAdmin(page)
        console.log(' admin sayfaları:')
        for (const [name, path] of ADMIN_PAGES) {
          ;(await shoot(page, dir, name, path)) ? ok++ : fail++
        }
      } catch (err) {
        console.log(` ✗ ADMIN PIN BAŞARISIZ: ${String(err).slice(0, 90)}`)
        console.log('   → yalnız admin sayfaları (5 adet) çekilemedi; diğerleri sağlam')
        fail++
      }
    }

    await ctx.close()
  }

  await browser.close()
  console.log(`\nBitti. ${ok} başarılı, ${fail} atlandı/başarısız.`)
  console.log('Çıktı: docs/superpowers/reports/screens/')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
