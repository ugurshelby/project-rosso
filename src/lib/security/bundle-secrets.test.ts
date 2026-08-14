// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Doğrulama Kapısı: server-only sırlar client bundle'ında ASLA görünmez.
 *
 * Production build çıktısındaki client'a giden JS dosyalarını (`.next/static`)
 * tarar; `SUPABASE_SERVICE_ROLE_KEY` ve Apple ES256 private key'in gerçek
 * değerleri varsa bulunmamalı. Build yoksa test atlanır (CI'da `next build`
 * sonrası koşar; lokalde build yoksa gürültü yapmaz).
 *
 * Not: `NEXT_PUBLIC_*` olmayan env değişkenleri Next tarafından client'a
 * inline edilmez; bu test o garantiyi otomatik doğrular.
 */

const STATIC_DIR = join(process.cwd(), '.next', 'static')

function collectJsFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectJsFiles(full))
    else if (entry.name.endsWith('.js')) out.push(full)
  }
  return out
}

/** Sızması yasak sır değerleri — yalnızca anlamlı uzunlukta olanlar. */
function forbiddenSecrets(): { label: string; value: string }[] {
  const candidates: { label: string; value: string | undefined }[] = [
    { label: 'SUPABASE_SERVICE_ROLE_KEY', value: process.env.SUPABASE_SERVICE_ROLE_KEY },
    { label: 'APPLE_PRIVATE_KEY', value: process.env.APPLE_PRIVATE_KEY },
  ]
  return candidates
    .filter((c): c is { label: string; value: string } => typeof c.value === 'string' && c.value.length >= 16)
    .map((c) => ({ label: c.label, value: c.value }))
}

describe('client bundle secret leak guard', () => {
  /**
   * ⏱ 30sn timeout — bu test yüzlerce `.next/static/**.js` dosyasını diskten
   * okuyup tarıyor. Tek başına ~2,3sn sürüyor ama tam paket koşusunda (76 dosya,
   * paralel I/O) vitest'in 5sn varsayılanını aşıp **yanlış alarm** veriyordu
   * (2026-08-14: `git stash` ile ölçüldü — kod değil ortam kaynaklı).
   * Yanlış alarm veren nöbetçi güvenilmez olur: gerçek bir sızıntıyı da
   * "yine o test" diye geçiştirtir.
   */
  it('does not embed server-only secrets in client JS', { timeout: 30_000 }, () => {
    if (!existsSync(STATIC_DIR)) {
      // Build yok — bu test yalnızca build sonrası anlamlı (CI'da garanti).
      return
    }

    const secrets = forbiddenSecrets()
    if (secrets.length === 0) {
      // Sır env'leri set değil — değer bazlı tarama yapılamaz.
      return
    }

    const files = collectJsFiles(STATIC_DIR)
    const leaks: string[] = []

    for (const file of files) {
      const content = readFileSync(file, 'utf8')
      for (const secret of secrets) {
        if (content.includes(secret.value)) {
          leaks.push(`${secret.label} leaked into ${file.replace(process.cwd(), '')}`)
        }
      }
    }

    expect(leaks).toEqual([])
  })
})
