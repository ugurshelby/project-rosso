// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync, type Dirent } from 'node:fs'
import { join } from 'node:path'

/**
 * Doğrulama Kapısı — admin client bundle'ında sır sızıntısı (2026-08-13).
 *
 * Web tarafında bu nöbetçi vardı (`src/lib/security/bundle-secrets.test.ts`),
 * **admin'de yoktu** — oysa admin daha tehlikeli sırlar taşıyor:
 *
 *   • `SUPABASE_SERVICE_ROLE_KEY` — RLS'i tamamen bypass eder, tüm veriye
 *     sınırsız okuma/yazma yetkisi verir
 *   • `ADMIN_PIN` — ikinci savunma katmanının tamamı
 *   • `ADMIN_SESSION_SECRET` — oturum jetonlarını imzalayan anahtar;
 *     sızarsa saldırgan kendine geçerli admin oturumu üretir
 *   • `WORKER_SHARED_SECRET` — worker'ın iç uçlarını açar
 *
 * Next `NEXT_PUBLIC_` öneki olmayan env'leri client'a inline ETMEZ; bu test
 * o garantiyi her build'de otomatik doğrular. Bir gün biri bu değeri
 * yanlışlıkla bir client bileşenine taşırsa (ör. `'use client'` dosyasında
 * `process.env.ADMIN_PIN`), build yeşil kalır ama bu test kırmızı yanar.
 */

const STATIC_DIR = join(process.cwd(), '.next', 'static')

/**
 * ⚠ `.next/static` CANLI bir dizindir — `next dev` veya paralel bir build
 * test koşarken onu yeniden yazabilir. `readdirSync` ile `readFileSync`
 * ARASINDA kaybolan dosya `ENOENT` fırlatır ve nöbetçi, kodla ilgisi
 * olmayan bir sebeple kırılır (2026-08-25 kararsızlık avında kanıtlandı).
 * Kaybolan girdi atlanır: artık var olmayan dosya kullanıcıya da gitmez.
 */
function collectJsFiles(dir: string): string[] {
  const out: string[] = []
  let entries: Dirent[]
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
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
    { label: 'ADMIN_SESSION_SECRET', value: process.env.ADMIN_SESSION_SECRET },
    { label: 'WORKER_SHARED_SECRET', value: process.env.WORKER_SHARED_SECRET },
    { label: 'ADMIN_PIN', value: process.env.ADMIN_PIN },
  ]
  return candidates
    .filter(
      (c): c is { label: string; value: string } =>
        // 8 karakter eşiği: PIN kısa olabilir ama "1234" gibi bir değer
        // rastgele JS içinde de geçeceği için yanlış alarm üretirdi.
        typeof c.value === 'string' && c.value.length >= 8
    )
    .map((c) => ({ label: c.label, value: c.value }))
}

describe('admin client bundle secret leak guard', () => {
  it('sunucuya özel sırları client JS\'ine gömmez', () => {
    if (!existsSync(STATIC_DIR)) {
      // Build yok — bu test yalnızca build sonrası anlamlı.
      return
    }

    const secrets = forbiddenSecrets()
    if (secrets.length === 0) {
      // Sır env'leri set değil — değer bazlı tarama yapılamaz.
      return
    }

    const leaks: string[] = []
    let taranan = 0
    const files = collectJsFiles(STATIC_DIR)
    for (const file of files) {
      let content: string
      try {
        content = readFileSync(file, 'utf8')
      } catch {
        continue // yukarıdaki yarış — dosya listelendikten sonra kayboldu
      }
      taranan++
      for (const secret of secrets) {
        if (content.includes(secret.value)) {
          leaks.push(`${secret.label} sızdı → ${file.replace(process.cwd(), '')}`)
        }
      }
    }

    /*
     * ⚠ İki durum ayırt edilir (bkz. web tarafındaki ikiz test):
     *   dizin BOŞ → derleme sürüyor, sınanacak çıktı yok, atla.
     *   dosya vardı ama okunamadı → gerçek arıza, kır.
     */
    if (files.length === 0) return
    expect(
      taranan,
      `${files.length} JS dosyası listelendi ama hiçbiri okunamadı`
    ).toBeGreaterThan(0)
    expect(leaks).toEqual([])
  })
})
