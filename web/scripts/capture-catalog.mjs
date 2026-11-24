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

  const tabs = ['artist', 'track', 'album']

  for (const vp of viewports) {
    for (const tab of tabs) {
      console.log(`Capturing ${tab} for ${vp.name}...`)
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.isMobile,
        deviceScaleFactor: 2,
      })
      const page = await context.newPage()
      const port = process.env.PORT || '3847'
      await page.goto(`http://localhost:${port}/preview-catalog?tab=${tab}`, { waitUntil: 'networkidle' })

      await page.waitForTimeout(600)

      await page.screenshot({
        path: path.join(outputDir, `${vp.name}_${tab}.png`),
        fullPage: false,
      })

      await context.close()
    }
  }

  await browser.close()
  console.log('All catalog screenshots captured successfully!')
}

run().catch((e) => {
  console.error('Error during capture:', e)
  process.exit(1)
})
