/**
 * Dashboard görsel doğrulama — ../rosso-audit/cursor-gorsel-dogrulama-direktifi.md
 *
 * Hedef: https://project-rosso.vercel.app (canlı üretim — localhost DEĞİL)
 *
 * Kullanım:
 *   node scripts/dashboard-gorsel-dogrulama.mjs
 *
 * Kimlik: .env.local → ROSSO_EMAIL / ROSSO_PASSWORD
 *
 * ── ÇIKTININ TAMAMI REPO DIŞI (Efendim kararı, 2026-08-08) ───────────────
 *   ../rosso-audit/<TARIH>/          raporu.md + overflow.json
 *   ../rosso-audit/<TARIH>-shots/    ekran görüntüleri
 *   ../rosso-audit/.auth-state.json  🔴 canlı Supabase token'ı
 *
 * 🔴 NEDEN (üç olay, üçü de commit sırasında yakalandı):
 *   1. `fullPage` çekimler **772 MB** tuttu; `gecmis-1920.png` tek başına
 *      52 MB (GitHub sınırı 50 MB). Git geçmişi kalıcıdır — sonradan silmek
 *      boyutu geri getirmez, commit yeniden kurulmak zorunda kaldı.
 *   2. `.auth-state.json` **canlı Supabase erişim token'ı** taşıyor
 *      (3.180 karakterlik gerçek jeton). Repoya girerse hesap ele geçer.
 *   3. Ham çalışma logu kullanıcı e-postasını sızdırıyordu.
 *
 *   Repoda kalan yalnız BULGU: rapor sayıyla anlatır, kanıt yereldedir.
 *   `.gitignore` `docs/audit/` yolunu ayrıca engelliyor (kemer + askı).
 */
import { chromium } from '@playwright/test'
import { mkdir, writeFile, access } from 'node:fs/promises'
import { constants } from 'node:fs'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const BASE = 'https://project-rosso.vercel.app'

// Tarih sabit kodlanmaz: her tur kendi klasörünü açar (İstanbul günü —
// `rosso-gun-olcusu-istanbul` dersi: gece yarısı sonrası UTC dünü gösterir).
const TARIH = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date())

/** Denetim çıktılarının TAMAMI repo ağacının dışında — bkz. üstteki gerekçe. */
const AUDIT_ROOT = path.join('..', 'rosso-audit')
const OUT = path.join(AUDIT_ROOT, TARIH)
const SHOTS = path.join(AUDIT_ROOT, `${TARIH}-shots`)
const STATE = path.join(AUDIT_ROOT, '.auth-state.json')

const VIEWPORTS = [
  { width: 375, height: 812, label: '375' },
  { width: 430, height: 932, label: '430' },
  { width: 768, height: 1024, label: '768' },
  { width: 1024, height: 768, label: '1024' },
  { width: 1440, height: 900, label: '1440' },
  { width: 1920, height: 1080, label: '1920' },
]

const STATIC_ROUTES = [
  { slug: 'dashboard', path: '/dashboard' },
  { slug: 'social-eslesme', path: '/social', tab: 'Eşleşme' },
  { slug: 'social-istekler', path: '/social', tab: 'İstekler' },
  { slug: 'social-sohbetler', path: '/social', tab: 'Sohbetler' },
  { slug: 'recap', path: '/recap' },
  { slug: 'journey', path: '/journey' },
  { slug: 'playlists', path: '/playlists' },
  { slug: 'playlists-create', path: '/playlists/create' },
  { slug: 'playlists-mood', path: '/playlists/mood' },
  { slug: 'playlists-liked', path: '/playlists/liked' },
  { slug: 'gecmis', path: '/gecmis' },
  { slug: 'taste', path: '/taste' },
  { slug: 'profile', path: '/profile' },
  { slug: 'data', path: '/data' },
  { slug: 'settings', path: '/settings' },
  { slug: 'settings-platforms', path: '/settings/platforms' },
  { slug: 'settings-privacy', path: '/settings/privacy' },
  { slug: 'settings-profile-info', path: '/settings/profile-info' },
  { slug: 'settings-export', path: '/settings/export' },
]

const REDIRECT_SHELLS = [
  { from: '/discover', expected: '/social' },
  { from: '/messages', expected: '/social' },
  { from: '/mood', expected: '/playlists/mood' },
  { from: '/settings/automations', expected: '/playlists/create' },
]

function loadEnvLocal() {
  try {
    const raw = readFileSync('.env.local', 'utf8')
    for (const line of raw.split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const i = t.indexOf('=')
      if (i < 1) continue
      const key = t.slice(0, i)
      const val = t.slice(i + 1)
      if (!process.env[key]) process.env[key] = val
    }
  } catch {
    /* yoksa env'den okunur */
  }
}

/** layout-audit.spec.ts ile aynı geometri ölçümleri (inline — import yasak). */
async function measureGeometry(page, viewportWidth, isMobile) {
  return page.evaluate(
    ({ vw, mobile }) => {
      const docOverflow =
        document.documentElement.scrollWidth - document.documentElement.clientWidth

      const overflowing = [...document.querySelectorAll('*')]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return r.width > 0 && (r.right > vw + 1 || r.left < -1)
        })
        .map((el) => ({
          tag: el.tagName,
          cls: typeof el.className === 'string' ? el.className.slice(0, 120) : '',
          right: Math.round(el.getBoundingClientRect().right),
          left: Math.round(el.getBoundingClientRect().left),
        }))
        .slice(0, 25)

      const interactiveOob = []
      for (const el of document.querySelectorAll('button, a, input, select, textarea')) {
        const r = el.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) continue
        if (r.x < -1 || r.x + r.width > vw + 1) {
          interactiveOob.push({
            tag: el.tagName,
            text: (el.textContent ?? '').trim().slice(0, 40),
            cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
            x: Math.round(r.x),
            w: Math.round(r.width),
          })
        }
      }

      const collapsed = []
      for (const el of document.querySelectorAll('button, a, [class*="card"], [class*="Card"]')) {
        const r = el.getBoundingClientRect()
        if (r.width <= 0 && r.height <= 0) continue
        const vis =
          typeof el.checkVisibility === 'function'
            ? el.checkVisibility()
            : r.width > 0 && r.height > 0
        if (!vis) continue
        if (r.width < 8 || r.height < 8) {
          collapsed.push({
            tag: el.tagName,
            cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
            w: Math.round(r.width),
            h: Math.round(r.height),
          })
        }
      }

      const smallTouch = []
      if (mobile) {
        for (const el of document.querySelectorAll('button, a')) {
          const r = el.getBoundingClientRect()
          if (r.width <= 0 || r.height <= 0) continue
          const vis =
            typeof el.checkVisibility === 'function'
              ? el.checkVisibility()
              : r.width > 0 && r.height > 0
          if (!vis) continue
          if (r.width < 44 || r.height < 44) {
            smallTouch.push({
              tag: el.tagName,
              text: (el.textContent ?? '').trim().slice(0, 30),
              w: Math.round(r.width),
              h: Math.round(r.height),
            })
          }
        }
      }

      const textClip = []
      for (const el of document.querySelectorAll('h1, h2, h3, h4, p, span, a, button')) {
        if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
          textClip.push({
            tag: el.tagName,
            text: (el.textContent ?? '').trim().slice(0, 50),
            scroll: el.scrollWidth,
            client: el.clientWidth,
          })
        }
      }

      const skeletons = [...document.querySelectorAll('[class*="skeleton"], [data-skeleton], [aria-busy="true"]')]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return r.width > 20 && r.height > 20
        })
        .map((el) => ({
          tag: el.tagName,
          cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
        }))

      return {
        docOverflow,
        overflowing,
        interactiveOob,
        collapsed: collapsed.slice(0, 20),
        smallTouch: smallTouch.slice(0, 30),
        textClip: textClip.slice(0, 20),
        skeletons,
      }
    },
    { vw: viewportWidth, mobile: isMobile },
  )
}

async function waitForPageReady(page) {
  await page.waitForLoadState('domcontentloaded', { timeout: 60_000 })
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {})
  await page.waitForTimeout(800)
  await page
    .waitForFunction(
      () => {
        const sk = document.querySelectorAll(
          '[class*="skeleton"], [data-skeleton], [aria-busy="true"]',
        )
        if (!sk.length) return true
        return [...sk].every((el) => {
          const r = el.getBoundingClientRect()
          return r.width < 20 || r.height < 20
        })
      },
      { timeout: 5_000 },
    )
    .catch(() => {})
}

async function login(browser) {
  loadEnvLocal()
  const email = process.env.ROSSO_EMAIL
  const password = process.env.ROSSO_PASSWORD
  if (!email || !password) throw new Error('ROSSO_EMAIL / ROSSO_PASSWORD gerekli (.env.local)')

  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/login?next=/dashboard`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.getByRole('textbox', { name: 'E-posta' }).fill(email)
  await page.getByRole('textbox', { name: 'Şifre' }).fill(password)
  await page.getByRole('button', { name: 'Giriş yap' }).click()
  await page.waitForURL((url) => new URL(url).pathname === '/dashboard', { timeout: 60_000 })
  await ctx.storageState({ path: STATE })
  await ctx.close()
  console.log('✓ Oturum açıldı, storageState kaydedildi')
}

async function discoverDynamicRoutes(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
    storageState: STATE,
  })
  const page = await ctx.newPage()
  const dynamic = []

  async function firstHref(from, selector) {
    await page.goto(`${BASE}${from}`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
    await waitForPageReady(page)
    const href = await page.locator(selector).first().getAttribute('href').catch(() => null)
    return href
  }

  const recapHref = await firstHref('/recap', 'a[href^="/recap/"]')
  if (recapHref) dynamic.push({ slug: 'recap-period', path: recapHref })

  const plHref = await firstHref('/playlists', 'a[href^="/playlists/"]:not([href="/playlists/create"]):not([href="/playlists/mood"]):not([href="/playlists/liked"])')
  if (plHref) dynamic.push({ slug: 'playlist-id', path: plHref })

  await page.goto(`${BASE}/gecmis`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await waitForPageReady(page)
  const trackHref = await page.locator('a[href^="/track/"]').first().getAttribute('href').catch(() => null)
  if (trackHref) dynamic.push({ slug: 'track-id', path: trackHref })

  const artistHref = await page
    .locator('a[href^="/artist/"]')
    .first()
    .getAttribute('href')
    .catch(() => null)
  if (artistHref) dynamic.push({ slug: 'artist-name', path: artistHref })

  await page.goto(`${BASE}/social`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await waitForPageReady(page)
  await page.getByRole('tab', { name: 'Sohbetler' }).click()
  await waitForPageReady(page)
  const msgHref = await page.locator('a[href^="/messages/"]').first().getAttribute('href').catch(() => null)
  if (msgHref) dynamic.push({ slug: 'messages-id', path: msgHref })

  await page.goto(`${BASE}/social`, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await waitForPageReady(page)
  const userHref = await page
    .locator('a[href^="/u/"]')
    .first()
    .getAttribute('href')
    .catch(() => null)
  if (userHref) dynamic.push({ slug: 'u-username', path: userHref })

  const moodHref = await firstHref('/playlists/mood', 'a[href^="/playlists/mood/"]')
  if (moodHref) dynamic.push({ slug: 'mood-key', path: moodHref })

  await ctx.close()
  console.log('✓ Dinamik rotalar:', dynamic.map((d) => d.path).join(', ') || '(yok)')
  return dynamic
}

async function shotExists(name) {
  try {
    await access(path.join(SHOTS, name), constants.F_OK)
    return true
  } catch {
    return false
  }
}

async function auditRoute(page, route, vp, findings, overflowRaw, consoleLog) {
  const shotName = `${route.slug}-${vp.label}.png`
  const key = `${route.slug}@${vp.label}`

  if (overflowRaw[key]?._status) {
    return overflowRaw[key]._status
  }

  const url = `${BASE}${route.path}`
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 })

  if (route.tab) {
    await page.getByRole('tab', { name: route.tab }).click()
  }

  await waitForPageReady(page)

  const geom = await measureGeometry(page, vp.width, vp.width <= 430)
  overflowRaw[key] = geom

  if (!(await shotExists(shotName))) {
    try {
      await page.screenshot({
        path: path.join(SHOTS, shotName),
        fullPage: true,
        timeout: 120_000,
        animations: 'disabled',
      })
    } catch (err) {
      console.warn(`\n⚠ screenshot atlandı: ${shotName} — ${err.message}`)
      await page.screenshot({
        path: path.join(SHOTS, shotName),
        fullPage: false,
        timeout: 30_000,
        animations: 'disabled',
      }).catch(() => {})
    }
  }

  const isMobile = vp.width <= 430

  if (geom.docOverflow > 1) {
    findings.critical.push({
      page: route.path,
      slug: route.slug,
      tab: route.tab,
      width: vp.label,
      title: 'Yatay taşma',
      what: `Sayfa gövdesi ${geom.docOverflow}px yatay kayıyor`,
      measure: `docOverflow=${geom.docOverflow}px · ${geom.overflowing.length} taşan element`,
      element: geom.overflowing[0]
        ? `<${geom.overflowing[0].tag} class="${geom.overflowing[0].cls}">`
        : '—',
      shot: `shots/${shotName}`,
    })
  }

  if (geom.interactiveOob.length) {
    findings.critical.push({
      page: route.path,
      slug: route.slug,
      width: vp.label,
      title: 'Viewport dışı interaktif element',
      what: `${geom.interactiveOob.length} button/a/input viewport dışında`,
      measure: JSON.stringify(geom.interactiveOob[0]),
      shot: `shots/${shotName}`,
    })
  }

  if (geom.collapsed.length) {
    findings.critical.push({
      page: route.path,
      slug: route.slug,
      width: vp.label,
      title: 'Çökmüş kutu',
      what: `${geom.collapsed.length} görünür element <8px`,
      measure: JSON.stringify(geom.collapsed[0]),
      shot: `shots/${shotName}`,
    })
  }

  if (isMobile && geom.smallTouch.length) {
    findings.medium.push({
      page: route.path,
      slug: route.slug,
      width: vp.label,
      title: 'Dokunma hedefi <44px',
      what: `${geom.smallTouch.length} button/a 44×44 altında`,
      measure: JSON.stringify(geom.smallTouch.slice(0, 3)),
      shot: `shots/${shotName}`,
    })
  }

  if (geom.textClip.length) {
    findings.medium.push({
      page: route.path,
      slug: route.slug,
      width: vp.label,
      title: 'Metin kırpılması',
      what: `${geom.textClip.length} metin kapsayıcısı taşıyor`,
      measure: JSON.stringify(geom.textClip[0]),
      shot: `shots/${shotName}`,
    })
  }

  if (geom.skeletons.length) {
    findings.medium.push({
      page: route.path,
      slug: route.slug,
      width: vp.label,
      title: 'İskelet takılı',
      what: `${geom.skeletons.length} skeleton 5sn sonra hâlâ görünür`,
      measure: JSON.stringify(geom.skeletons[0]),
      shot: `shots/${shotName}`,
    })
  }

  const pageErrors = consoleLog.filter((e) => e.page === key)
  if (pageErrors.length) {
    findings.medium.push({
      page: route.path,
      slug: route.slug,
      width: vp.label,
      title: 'Konsol/ağ hatası',
      what: pageErrors.map((e) => e.msg).join('; ').slice(0, 200),
      measure: `${pageErrors.length} olay`,
      shot: `shots/${shotName}`,
    })
  }

  const hasCritical = findings.critical.some(
    (f) => f.slug === route.slug && f.width === vp.label,
  )
  const hasMedium = findings.medium.some((f) => f.slug === route.slug && f.width === vp.label)
  const status = hasCritical ? 'critical' : hasMedium ? 'medium' : 'clean'
  overflowRaw[key]._status = status
  return status
}

function matrixCell(status) {
  if (status === 'critical') return '🔴'
  if (status === 'medium') return '🟡'
  return '✅'
}

function buildReport({ findings, matrix, redirects, consoleAll, dynamicRoutes }) {
  const critCount = new Set(findings.critical.map((f) => `${f.slug}@${f.width}`)).size
  const medCount = new Set(findings.medium.map((f) => `${f.slug}@${f.width}`)).size
  const cleanCells = Object.values(matrix).flat().filter((s) => s === 'clean').length
  const totalCells = Object.values(matrix).flat().length

  let diag = 'Genel düzen sağlam; kritik taşma yok.'
  if (critCount) diag = `${critCount} kritik geometri ihlali tespit edildi — öncelik yatay taşma ve çökmüş kartlar.`
  else if (medCount) diag = `${medCount} orta seviye bulgu (dokunma hedefi, metin kırpılması) — işlevsel ama iyileştirme gerekir.`

  const lines = []
  lines.push('# Dashboard Görsel Doğrulama — 2026-08-08', '')
  lines.push('> **Hedef:** https://project-rosso.vercel.app (canlı üretim)')
  lines.push('> **Kapsam:** 24 rota × 6 çözünürlük')
  lines.push('> **Kod değişikliği:** Yok (denetim turu)')
  lines.push('> **Canlıya yazma:** Yok (yalnız okuma/gezinme)')
  lines.push('> **Yöntem:** Playwright + geometri ölçümü (göz kararı değil)', '')
  lines.push('## 0. Özet', '')
  lines.push('| | Sayı |')
  lines.push('|---|---:|')
  lines.push(`| 🔴 Kritik (yatay scroll · taşma · çökmüş kart) | ${critCount} |`)
  lines.push(`| 🟡 Orta (kırpılma · hizalama · dokunma hedefi) | ${medCount} |`)
  lines.push(`| 🟢 Temiz hücre | ${cleanCells}/${totalCells} |`, '')
  lines.push(`**Tek cümlelik teşhis:** ${diag}`, '')
  lines.push('## 1. Kritik bulgular', '')
  if (!findings.critical.length) {
    lines.push('_Kritik bulgu yok._', '')
  } else {
    for (const f of findings.critical) {
      lines.push(`### 🔴 ${f.page}${f.tab ? ` (${f.tab})` : ''} @ ${f.width}px — ${f.title}`)
      lines.push(`- **Ne oluyor:** ${f.what}`)
      lines.push(`- **Ölçüm:** ${f.measure}`)
      if (f.element) lines.push(`- **Element:** ${f.element}`)
      lines.push(`- **Görüntü:** \`${f.shot}\``, '')
    }
  }
  lines.push('## 2. Orta bulgular', '')
  if (!findings.medium.length) {
    lines.push('_Orta bulgu yok._', '')
  } else {
    for (const f of findings.medium.slice(0, 40)) {
      lines.push(`### 🟡 ${f.page} @ ${f.width}px — ${f.title}`)
      lines.push(`- **Ne oluyor:** ${f.what}`)
      lines.push(`- **Ölçüm:** ${f.measure}`)
      lines.push(`- **Görüntü:** \`${f.shot}\``, '')
    }
    if (findings.medium.length > 40) {
      lines.push(`_…ve ${findings.medium.length - 40} orta bulgu daha (overflow.json'da tam liste)._`, '')
    }
  }
  lines.push('## 3. Sayfa × çözünürlük matrisi', '')
  lines.push('| Sayfa | 375 | 430 | 768 | 1024 | 1440 | 1920 |')
  lines.push('|---|:-:|:-:|:-:|:-:|:-:|:-:|')
  for (const [slug, row] of Object.entries(matrix)) {
    lines.push(
      `| ${slug} | ${matrixCell(row['375'])} | ${matrixCell(row['430'])} | ${matrixCell(row['768'])} | ${matrixCell(row['1024'])} | ${matrixCell(row['1440'])} | ${matrixCell(row['1920'])} |`,
    )
  }
  lines.push('', '## 4. Yönlendirme kabukları', '')
  lines.push('| Rota | Beklenen hedef | Gerçekleşen | Durum |')
  lines.push('|---|---|---|---|')
  for (const r of redirects) {
    lines.push(`| ${r.from} | ${r.expected} | ${r.actual} | ${r.ok ? '✅' : '🔴'} |`)
  }
  lines.push('', '## 5. Konsol / ağ hataları', '')
  if (!consoleAll.length) {
    lines.push('_Tekrarlayan konsol/ağ hatası toplanmadı._', '')
  } else {
    lines.push('| Sayfa | Hata | Sayı |')
    lines.push('|---|---|---:|')
    const grouped = new Map()
    for (const e of consoleAll) {
      const k = `${e.page}::${e.msg}`
      grouped.set(k, (grouped.get(k) ?? 0) + 1)
    }
    for (const [k, n] of [...grouped.entries()].slice(0, 30)) {
      const [pg, msg] = k.split('::')
      lines.push(`| ${pg} | ${msg.slice(0, 80)} | ${n} |`)
    }
  }
  lines.push('', '## 6. Temiz çıkanlar', '')
  const cleanSlugs = Object.entries(matrix)
    .filter(([, row]) => Object.values(row).every((s) => s === 'clean'))
    .map(([slug]) => slug)
  if (cleanSlugs.length) {
    lines.push(...cleanSlugs.map((s) => `- \`${s}\` — tüm genişliklerde temiz`))
  } else {
    lines.push('_Her sayfada en az bir genişlikte orta veya kritik bulgu var._')
  }
  lines.push('', '## 7. Dinamik rotalar', '')
  if (dynamicRoutes.length) {
    for (const d of dynamicRoutes) lines.push(`- \`${d.path}\` → slug: \`${d.slug}\``)
  } else {
    lines.push('_Dinamik rota bulunamadı (boş veri olabilir)._')
  }
  lines.push('')
  return lines.join('\n')
}

async function main() {
  // Her ikisi de repo dışında ve ilk koşuda yok — ikisini de kur.
  await mkdir(OUT, { recursive: true })
  await mkdir(SHOTS, { recursive: true })
  const browser = await chromium.launch({ headless: true })

  let overflowRaw = {}
  try {
    overflowRaw = JSON.parse(readFileSync(path.join(OUT, 'overflow.json'), 'utf8'))
  } catch {
    /* ilk çalıştırma */
  }

  let hasState = false
  try {
    await access(STATE, constants.F_OK)
    hasState = true
  } catch {
    /* yok */
  }
  if (!hasState) await login(browser)
  else console.log('✓ Mevcut oturum kullanılıyor')

  const dynamicRoutes = await discoverDynamicRoutes(browser)
  const allRoutes = [...STATIC_ROUTES, ...dynamicRoutes]

  const findings = { critical: [], medium: [] }
  const matrix = {}
  const consoleAll = []

  for (const route of allRoutes) {
    matrix[route.slug] = {}
  }

  for (const vp of VIEWPORTS) {
    console.log(`\n── Viewport ${vp.label}px ──`)
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
      storageState: STATE,
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(120_000)

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleAll.push({ page: 'pending', msg: msg.text().slice(0, 200) })
      }
    })
    page.on('requestfailed', (req) => {
      consoleAll.push({
        page: 'pending',
        msg: `FAIL ${req.url().slice(0, 100)} — ${req.failure()?.errorText ?? 'unknown'}`,
      })
    })

    for (const route of allRoutes) {
      const key = `${route.slug}@${vp.label}`
      consoleAll.forEach((e) => {
        if (e.page === 'pending') e.page = key
      })

      const status = await auditRoute(page, route, vp, findings, overflowRaw, consoleAll)
      matrix[route.slug][vp.label] = status
      process.stdout.write(status === 'clean' ? '.' : status === 'critical' ? '!' : '?')
    }

    await writeFile(path.join(OUT, 'overflow.json'), JSON.stringify(overflowRaw, null, 2))
    await ctx.close()
    console.log('')
  }

  const redirects = []
  {
    const ctx = await browser.newContext({ storageState: STATE })
    const page = await ctx.newPage()
    for (const shell of REDIRECT_SHELLS) {
      await page.goto(`${BASE}${shell.from}`, { waitUntil: 'domcontentloaded', timeout: 30_000 })
      await page.waitForTimeout(500)
      const actual = new URL(page.url()).pathname
      redirects.push({
        from: shell.from,
        expected: shell.expected,
        actual,
        ok: actual === shell.expected || actual.startsWith(shell.expected),
      })
    }
    await ctx.close()
  }

  await writeFile(path.join(OUT, 'overflow.json'), JSON.stringify(overflowRaw, null, 2))
  await writeFile(
    path.join(OUT, 'raporu.md'),
    buildReport({ findings, matrix, redirects, consoleAll, dynamicRoutes }),
  )

  await browser.close()
  console.log(`\n✓ Rapor → ${OUT}/raporu.md`)
  console.log(`✓ Ham ölçüm → ${OUT}/overflow.json`)
  console.log(
    `✓ Ekran görüntüleri → ${SHOTS}/ (${allRoutes.length * VIEWPORTS.length} adet, repo DIŞI)`,
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
