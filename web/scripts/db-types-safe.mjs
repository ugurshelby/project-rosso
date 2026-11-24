#!/usr/bin/env node
/**
 * db:types fail-safe sarmalayıcı — 2026-07-18 gece oturumu (Fable görev dosyası #5).
 *
 * ESKİ script: `npx supabase gen types ... > database.ts`
 * SORUN (en az 3 kez yaşandı): komut başarısız olunca shell yönlendirmesi dosyayı
 * ÖNCE sıfırlar, sonra hata JSON'unu içine yazar → 83KB'lık tip dosyası çöp olur;
 * ayrıca elle eklenen `Platform` tipi her başarılı üretimde de silinir.
 *
 * BU sarmalayıcı:
 *  1. Çıktıyı önce belleğe alır — hedef dosyaya komut BAŞARILI ve çıktı GEÇERLİ
 *     olmadan asla dokunmaz.
 *  2. Geçerlilik: exit 0 + çıktı yeterince büyük + beklenen TS imzaları var.
 *  3. Elle korunan `Platform` alias'ını üretilen içeriğe otomatik yeniden enjekte
 *     eder (Json bloğundan sonra) — elle onarım gerekmez.
 *  4. Yazma atomiktir: geçici dosyaya yaz + rename.
 */
import { execFileSync } from 'node:child_process'
import { writeFileSync, renameSync, existsSync, statSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJECT_ID = 'jcnkhyqxvufctjzvxrcp'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TARGET = resolve(ROOT, 'packages/shared-types/src/database.ts')
const TMP = TARGET + '.tmp'

const MANUAL_BLOCK = `
// GOTCHA: bu satır \`generate_typescript_types\` (MCP/CLI) her çalıştığında
// silinir — scripts/db-types-safe.mjs otomatik geri enjekte eder.
// ⚠ 2026-07-28: Rosso saf Spotify oldu — \`apple_music\`/\`yt_music\` KOD
// TARAFINDA artık kullanılmıyor (ölçüldü, logs/2026-08-04.md).
export type Platform = 'spotify'
`

function fail(msg) {
  console.error(`\n[db:types] DURDURULDU — ${msg}`)
  console.error('[db:types] Mevcut database.ts dosyasına DOKUNULMADI.')
  process.exit(1)
}

let out
try {
  // execFileSync + argüman dizisi (kabuk enjeksiyonu yüzeyi yok). Tüm argümanlar
  // sabit; Windows'ta npx bir .cmd olduğu için shell şart (Node .cmd'yi shell'siz
  // çalıştırmayı EINVAL ile engeller) — sabit argümanlarla bu güvenlidir.
  out = execFileSync(
    'npx',
    ['supabase', 'gen', 'types', 'typescript', '--project-id', PROJECT_ID],
    {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    }
  )
} catch (err) {
  // Hem stderr hem stdout kuyruğu — Supabase CLI gerçek hatayı bazen stdout'a,
  // WARN gürültüsünü stderr'e basar.
  const stderrTail = String(err?.stderr ?? '').trim().slice(-400)
  const stdoutTail = String(err?.stdout ?? '').trim().slice(-400)
  let hint = ''
  if (stdoutTail.includes('necessary privileges') || stdoutTail.includes('LegacyGenTypes')) {
    // 3 dosya bozulmasının kök nedeni buydu: CLI bu yetki hatasını stdout'a
    // JSON olarak basar, eski `>` yönlendirmesi onu tip dosyasına yazardı.
    hint =
      '\n  İPUCU: CLI hesabının tip-üretme yetkisi yok. Çözüm: `npx supabase login` ile' +
      '\n  yetkili hesaba gir YA DA tipleri Claude üzerinden MCP' +
      '\n  (mcp__supabase__generate_typescript_types) ile üretip elle yapıştır.'
  }
  fail(`supabase CLI hata verdi.\n  stderr: ${stderrTail || '(boş)'}\n  stdout: ${stdoutTail || '(boş)'}${hint}`)
}

// ── Geçerlilik kontrolleri ──────────────────────────────────────────────────
if (!out || out.length < 40_000) {
  fail(`çıktı şüpheli derecede küçük (${out?.length ?? 0} bayt; beklenen ≥40KB) — muhtemel hata çıktısı.`)
}
for (const signature of ['export type Json', 'export type Database', 'public: {', 'Functions: {']) {
  if (!out.includes(signature)) {
    fail(`çıktıda beklenen imza yok: "${signature}" — muhtemel hata JSON'u.`)
  }
}
if (out.trimStart().startsWith('{')) {
  fail('çıktı JSON ile başlıyor — CLI hata nesnesi döndürmüş.')
}

// ── Platform alias'ını yeniden enjekte et ──────────────────────────────────
let finalContent = out
if (!finalContent.includes('export type Platform')) {
  const anchor = 'export type Database'
  const idx = finalContent.indexOf(anchor)
  if (idx === -1) fail('enjeksiyon çapası bulunamadı (export type Database).')
  finalContent = finalContent.slice(0, idx) + MANUAL_BLOCK.trimStart() + '\n' + finalContent.slice(idx)
}

// ── Atomik yazım ────────────────────────────────────────────────────────────
writeFileSync(TMP, finalContent, 'utf8')
renameSync(TMP, TARGET)

const size = existsSync(TARGET) ? statSync(TARGET).size : 0
console.log(`[db:types] OK — ${TARGET} güncellendi (${(size / 1024).toFixed(1)} KB, Platform alias korundu).`)
