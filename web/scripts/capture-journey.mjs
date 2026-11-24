import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const outputDir = 'C:/Users/ts/.gemini/antigravity-ide/brain/4a4b5ed2-21d2-48df-b6cd-bf4bdd98cc6e/scratch/screenshots'
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true })
}

async function run() {
  console.log('Launching browser...')
  let browser
  try {
    browser = await chromium.launch({ headless: true })
  } catch (err) {
    console.log('Default chromium launch failed, trying msedge/chrome channel...', err.message)
    try {
      browser = await chromium.launch({ channel: 'msedge', headless: true })
    } catch {
      browser = await chromium.launch({ channel: 'chrome', headless: true })
    }
  }

  const viewports = [
    { name: 'mobile_390x844', width: 390, height: 844, isMobile: true },
    { name: 'tablet_820x1180', width: 820, height: 1180, isMobile: true },
    { name: 'desktop_1440x900', width: 1440, height: 900, isMobile: false },
  ]

  for (const vp of viewports) {
    console.log(`Capturing for ${vp.name}...`)
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      deviceScaleFactor: 2,
    })
    const page = await context.newPage()
    await page.goto('http://localhost:3848/preview-journey', { waitUntil: 'networkidle' })

    // Wait 1.5s for initial motion animations to settle
    await page.waitForTimeout(1500)

    // Top / Hero screenshot
    await page.screenshot({
      path: path.join(outputDir, `${vp.name}_top.png`),
      fullPage: false,
    })

    // Scroll to the first year (2021)
    const year2021 = page.locator('[data-year="2021"]')
    if (await year2021.count() > 0) {
      await year2021.scrollIntoViewIfNeeded()
      await page.waitForTimeout(800)

      // Capture Solar Orbit
      await page.screenshot({
        path: path.join(outputDir, `${vp.name}_orbit.png`),
        fullPage: false,
      })

      // Click Daylight Arc tab
      const daylightTab = year2021.locator('button', { hasText: 'Daylight Arc' })
      if (await daylightTab.count() > 0) {
        await daylightTab.click()
        await page.waitForTimeout(600)
        await page.screenshot({
          path: path.join(outputDir, `${vp.name}_daylight.png`),
          fullPage: false,
        })
      }

      // Click Obsessions tab
      const obsessionsTab = year2021.locator('button', { hasText: 'Obsessions' })
      if (await obsessionsTab.count() > 0) {
        await obsessionsTab.click()
        await page.waitForTimeout(600)
        await page.screenshot({
          path: path.join(outputDir, `${vp.name}_obsessions.png`),
          fullPage: false,
        })
      }
    }

    await context.close()
  }

  await browser.close()
  console.log('All screenshots captured successfully!')
}

run().catch((e) => {
  console.error('Error during capture:', e)
  process.exit(1)
})
