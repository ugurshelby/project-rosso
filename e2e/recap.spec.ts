import { test, expect } from '@playwright/test'

/**
 * Recap akışı (Faz 8.6).
 * Recap dinleme verisi + oturum gerektirir; oturumsuz erişim login'e
 * yönlendirilmeli. Period switch authenticated render testinde (test DB)
 * genişletilir.
 */

test.describe('recap', () => {
  test('recap route is protected when signed out', async ({ page }) => {
    await page.goto('/recap')
    await expect(page).toHaveURL(/\/login/)
  })

  test('taste route is protected when signed out', async ({ page }) => {
    await page.goto('/taste')
    await expect(page).toHaveURL(/\/login/)
  })
})
