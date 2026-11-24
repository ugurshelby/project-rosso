#!/usr/bin/env node
/**
 * Supabase'den üretilen TypeScript tiplerini `packages/shared-types/src/database.ts`
 * dosyasına yazar — ELLE KORUNAN satırları kaybetmeden.
 *
 * NEDEN VAR: `supabase gen types` çıktısı dosyanın TAMAMINI değiştirir ve
 * `export type Platform = 'spotify'` satırını her seferinde siler. 2026-09-18'de
 * bu iki kez yaşandı ve ikisinde de elle geri eklendi. Elle yapılan bir adım,
 * er ya da geç unutulur — bu yüzden koruma buraya, script'e gömüldü.
 *
 * KULLANIM:
 *   1) Tipleri üret (MCP `generate_typescript_types` veya supabase CLI) ve
 *      çıktıyı bir dosyaya kaydet.
 *   2) node scripts/db-tipleri-yaz.mjs <cikti-dosyasi>
 *
 * Girdi dosyası ya ham TS metni, ya da `{"types": "..."}` şeklinde JSON olabilir.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const HEDEF = path.resolve(__dirname, '../packages/shared-types/src/database.ts')

/** Üretilen dosyada bulunmayan ama korunması gereken satırlar. */
const KORUNANLAR = [
  {
    isaret: "export type Platform = 'spotify'",
    blok:
      '/** Rosso saf Spotify platformudur (project rules §4). Bu satır ELLE korunur:\n' +
      " * tip üretimi her çalıştığında siliniyor, `scripts/db-tipleri-yaz.mjs` geri ekler.\n" +
      ' */\n' +
      "export type Platform = 'spotify'\n",
  },
]

/** Korunan blokların ÖNÜNE ekleneceği çapa. */
const CAPA = 'export type Database = {'

function main() {
  const girdiYolu = process.argv[2]
  if (!girdiYolu) {
    console.error('Kullanim: node scripts/db-tipleri-yaz.mjs <uretilen-tipler-dosyasi>')
    process.exit(1)
  }

  const ham = fs.readFileSync(girdiYolu, 'utf8')

  let tipler
  try {
    const olarak = JSON.parse(ham)
    tipler = typeof olarak?.types === 'string' ? olarak.types : ham
  } catch {
    tipler = ham
  }

  const capaIndex = tipler.indexOf(CAPA)
  if (capaIndex < 0) {
    // Beklenmedik format — dosyayı BOZMA. Sessiz başarısızlık yerine gürültülü hata.
    console.error(`HATA: girdide "${CAPA}" bulunamadi. database.ts YAZILMADI.`)
    process.exit(1)
  }

  let eklenen = 0
  let sonuc = tipler
  for (const koruma of KORUNANLAR) {
    if (sonuc.includes(koruma.isaret)) continue
    const i = sonuc.indexOf(CAPA)
    sonuc = sonuc.slice(0, i) + koruma.blok + '\n' + sonuc.slice(i)
    eklenen += 1
  }

  fs.writeFileSync(HEDEF, sonuc, 'utf8')

  // Doğrulama: yazdıktan SONRA korunanların gerçekten dosyada olduğunu teyit et.
  const yazilan = fs.readFileSync(HEDEF, 'utf8')
  for (const koruma of KORUNANLAR) {
    if (!yazilan.includes(koruma.isaret)) {
      console.error(`HATA: korunan satir yazilamadi: ${koruma.isaret}`)
      process.exit(1)
    }
  }

  console.log(`✓ database.ts yazildi (${yazilan.split('\n').length} satir, ${eklenen} korunan blok geri eklendi)`)
}

main()
