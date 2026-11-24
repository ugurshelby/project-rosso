/**
 * Mood kürasyon kalitesi değerlendirme çerçevesi.
 *
 *   node scripts/mood-kalite-degerlendirme.mjs            # ölç ve yazdır
 *   node scripts/mood-kalite-degerlendirme.mjs --json      # makine okunur
 *   node scripts/mood-kalite-degerlendirme.mjs --anlik     # canlı mood_pkg'ı ölç
 *
 * 🔴 NEDEN VAR (2026-09-20 kalite denetimi): "bence daha iyi oldu" bir ölçüm
 * değildir. Efendim'in 2026-09-20'de 7 mood listesinden elle çıkardığı 193
 * parça (350'de) bu sistemin elindeki TEK gerçek insan etiketidir. Bu script
 * o etiketi kalıcı bir değerlendirme kümesine çevirir ve her değişiklikten
 * sonra aynı sayıları yeniden üretir.
 *
 * ⚠ ETİKETLER MÜKEMMEL DEĞİL (Efendim'in kendi uyarısı): bunlar "güçlü ama
 * kusurlu insan etiketi". Tek bir metriği maksimize etmek hedef DEĞİL:
 *   • `tutulan_geri_cagirma` %100'e çıkarılırsa liste DONAR (keşif ölür).
 *   • `cikarilan_tekrar` her zaman 0 olmalı — bu bir hard rule, metrik değil.
 *
 * ÖLÇÜLEN METRİKLER
 *   etiket_tutulan     Kullanıcının bıraktığı parça sayısı (pozitif etiket)
 *   etiket_cikarilan   Kullanıcının çıkardığı parça sayısı (negatif etiket)
 *   liste              Yeni listenin uzunluğu
 *   tutulan_geri_cagirma  Bırakılanların kaçı yeni listede (Retained Recall)
 *   cikarilan_tekrar   Çıkarılanların kaçı yeni listede (0 OLMALI)
 *   enerji_ihlali      Mood'un enerji bandı dışındaki parça sayısı
 *   negatif_eksen      Mood'un negatif eksenlerine düşen parça sayısı
 *   etiketsiz          Hiç enrichment'ı olmayan parça sayısı
 *   sanatci_yogunlugu  Tek sanatçıdan en fazla kaç parça
 *   havuz              Toplam aday havuzu (hedefin altındaysa sorun)
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const JSON_CIKTI = process.argv.includes('--json')
/** `--anlik`: yeni liste olarak canlı `mood_pkg.payload`ı kullan (cron sonrası). */
const ANLIK = process.argv.includes('--anlik')

const envRaw = readFileSync(join(ROOT, '.env.local'), 'utf8')
const env = {}
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}
const ref = (env.NEXT_PUBLIC_SUPABASE_URL ?? '').match(/https:\/\/([^.]+)\.supabase\.co/)?.[1]
if (!env.DATABASE_PASSWORD || !ref) {
  console.error('DATABASE_PASSWORD veya NEXT_PUBLIC_SUPABASE_URL eksik (.env.local).')
  process.exit(1)
}

const client = new pg.Client({
  connectionString: `postgresql://postgres.${ref}:${encodeURIComponent(env.DATABASE_PASSWORD)}@aws-1-eu-west-2.pooler.supabase.com:5432/postgres`,
  ssl: { rejectUnauthorized: false },
})

const HEDEF = 50

/*
 * Değerlendirme, ETİKETİ OLAN (kullanıcı temizliği görmüş) mood'lar üzerinde
 * yapılır. Etiketi olmayan mood'da "doğru" diye bir şey bilmiyoruz; onları
 * ölçmek gürültü üretir.
 */
const SORGU = `
WITH etiketli AS (
  SELECT w.user_id, w.mood_key,
         coalesce(w.hidden_track_ids, '{}'::uuid[])   AS cikarilan,
         coalesce(w.approved_track_ids, '{}'::uuid[]) AS tutulan
  FROM public.mood_workspace w
  WHERE array_length(w.hidden_track_ids, 1) > 0
    AND array_length(w.approved_track_ids, 1) > 0
),
yeni AS (
  SELECT e.user_id, e.mood_key,
    CASE WHEN $1::boolean THEN
      ARRAY(SELECT (x->>'track_id')::uuid
            FROM public.mood_pkg p, jsonb_array_elements(p.payload) x
            WHERE p.user_id = e.user_id AND p.mood_key = e.mood_key)
    ELSE
      ARRAY(SELECT m.track_id FROM public.mood_playlist(e.user_id, e.mood_key, ${HEDEF}) m)
    END AS liste,
    (SELECT count(*) FROM public.mood_playlist(e.user_id, e.mood_key, 100000)) AS havuz
  FROM etiketli e
)
SELECT
  y.mood_key,
  array_length(e.tutulan, 1)   AS etiket_tutulan,
  array_length(e.cikarilan, 1) AS etiket_cikarilan,
  coalesce(array_length(y.liste, 1), 0) AS liste,
  y.havuz,
  (SELECT count(*) FROM unnest(y.liste) t WHERE t = ANY(e.tutulan))   AS tutulan_geri_cagirma,
  (SELECT count(*) FROM unnest(y.liste) t WHERE t = ANY(e.cikarilan)) AS cikarilan_tekrar,
  /*
   * ⚠ İhlal sayımları ONAYLANAN parçaları DIŞLAR, bilinçli. Kullanıcının
   * açıkça bıraktığı bir parça bizim etiketimizle çelişiyorsa yanlış olan
   * ETİKETTİR, parça değil (migration 0326 onları enerji kapısından muaf
   * tutuyor). Onları ihlal saymak, metriği kendi kendisiyle kavga ettirirdi:
   * kullanıcıyı memnun etmek metriği bozar görünürdü.
   */
  (SELECT count(*) FROM unnest(y.liste) t
     LEFT JOIN LATERAL public.catalog_enrichment_for_tracks(ARRAY[t]) c ON true
   WHERE NOT (t = ANY(e.tutulan))
     AND c.energy_character IS NOT NULL
     AND array_length(d.energy_allow, 1) > 0
     AND NOT (c.energy_character = ANY(d.energy_allow))) AS enerji_ihlali,
  (SELECT count(*) FROM unnest(y.liste) t
     LEFT JOIN LATERAL public.catalog_enrichment_for_tracks(ARRAY[t]) c ON true
   WHERE NOT (t = ANY(e.tutulan)) AND c.kanonik && d.negatif_tags) AS negatif_eksen,
  (SELECT count(*) FROM unnest(y.liste) t
     LEFT JOIN LATERAL public.catalog_enrichment_for_tracks(ARRAY[t]) c ON true
   WHERE NOT (t = ANY(e.tutulan)) AND c.track_id IS NULL) AS etiketsiz,
  (SELECT coalesce(max(n), 0) FROM (
     SELECT count(*) n FROM unnest(y.liste) t
     JOIN public.tracks tr ON tr.id = t
     WHERE array_length(tr.artists, 1) > 0
     GROUP BY tr.artists[1]) q) AS sanatci_yogunlugu
FROM yeni y
JOIN etiketli e ON e.user_id = y.user_id AND e.mood_key = y.mood_key
LEFT JOIN public.mood_definitions d ON d.mood_key = y.mood_key
ORDER BY (array_length(e.cikarilan, 1))::numeric
       / greatest(array_length(e.cikarilan, 1) + array_length(e.tutulan, 1), 1) DESC;
`

function yuzde(a, b) {
  if (!b) return '—'
  return `${Math.round((100 * a) / b)}%`
}

/*
 * 🔴 TAZELİK UYARISI (2026-09-23, canlı yaşandı): `--anlik`, `mood_pkg`
 * TABLOSUNU okur — cron'un en son ne zaman ürettiğiyse odur, ŞU AN DEĞİL.
 * Efendim bir mood'u elle temizleyip HEMEN `--anlik` çalıştırırsa (cron
 * henüz yeniden üretmeden), ölçüm bugünkü etiketleme ÖNCESİ pakete bakar —
 * "çıkardığım parça geri geldi" gibi sahte hard-rule ihlalleri üretir.
 * Bu, tam olarak canlıda ölçülen bir durumdu (76 sahte "tekrar").
 *
 * Kontrol: etiketlenen her (kullanıcı, mood) için mood_pkg.generated_at,
 * mood_workspace.updated_at'ten ESKİYSE paket bayat demektir.
 */
async function anlikTazelikUyarisiVer() {
  const { rows } = await client.query(`
    SELECT w.mood_key, p.generated_at, w.updated_at
    FROM public.mood_workspace w
    JOIN public.mood_pkg p ON p.user_id = w.user_id AND p.mood_key = w.mood_key
    WHERE array_length(w.hidden_track_ids, 1) > 0 AND array_length(w.approved_track_ids, 1) > 0
      AND p.generated_at < w.updated_at
  `)
  if (rows.length > 0) {
    console.log('')
    console.log(`⚠ BAYAT PAKET: ${rows.length} mood, en son cron paketinden SONRA etiketlenmiş`)
    console.log('  (' + rows.map((r) => r.mood_key).join(', ') + ')')
    console.log('  Bu ölçüm bugünkü etiketlemeyi YANSITMIYOR OLABİLİR — cron\'u zorla')
    console.log('  yeniden çalıştır (POST /api/cron/mood-pkg?force=1) ya da bir sonraki')
    console.log('  günlük turu bekle, sonra tekrar ölç.')
    console.log('')
  }
}

try {
  await client.connect()
  if (ANLIK) await anlikTazelikUyarisiVer()
  const { rows } = await client.query(SORGU, [ANLIK])

  if (rows.length === 0) {
    console.log('Etiketli mood yok (kullanıcı henüz elle temizlik yapmamış) — ölçülecek bir şey yok.')
    process.exit(0)
  }

  if (JSON_CIKTI) {
    console.log(JSON.stringify({ kaynak: ANLIK ? 'mood_pkg' : 'mood_playlist', moodlar: rows }, null, 2))
    process.exit(0)
  }

  const n = (v) => Number(v ?? 0)
  const toplam = rows.reduce(
    (acc, r) => ({
      tutulan: acc.tutulan + n(r.etiket_tutulan),
      cikarilan: acc.cikarilan + n(r.etiket_cikarilan),
      liste: acc.liste + n(r.liste),
      recall: acc.recall + n(r.tutulan_geri_cagirma),
      tekrar: acc.tekrar + n(r.cikarilan_tekrar),
      enerji: acc.enerji + n(r.enerji_ihlali),
      negatif: acc.negatif + n(r.negatif_eksen),
      etiketsiz: acc.etiketsiz + n(r.etiketsiz),
    }),
    { tutulan: 0, cikarilan: 0, liste: 0, recall: 0, tekrar: 0, enerji: 0, negatif: 0, etiketsiz: 0 },
  )

  console.log(`\nMOOD KALİTE DEĞERLENDİRMESİ — kaynak: ${ANLIK ? 'canlı mood_pkg' : 'mood_playlist (deterministik havuz)'}\n`)
  console.log(
    'mood            etiket(tut/çık)  liste  havuz  recall  tekrar  enerji  negatif  etiketsiz  sanatçı',
  )
  console.log('─'.repeat(104))
  for (const r of rows) {
    console.log(
      [
        r.mood_key.padEnd(15),
        `${String(n(r.etiket_tutulan)).padStart(3)}/${String(n(r.etiket_cikarilan)).padEnd(3)}`.padEnd(16),
        String(n(r.liste)).padStart(5),
        String(n(r.havuz)).padStart(6),
        yuzde(n(r.tutulan_geri_cagirma), n(r.etiket_tutulan)).padStart(7),
        String(n(r.cikarilan_tekrar)).padStart(7),
        String(n(r.enerji_ihlali)).padStart(7),
        String(n(r.negatif_eksen)).padStart(8),
        String(n(r.etiketsiz)).padStart(10),
        String(n(r.sanatci_yogunlugu)).padStart(8),
      ].join(' '),
    )
  }
  console.log('─'.repeat(104))
  console.log(
    [
      'TOPLAM'.padEnd(15),
      `${String(toplam.tutulan).padStart(3)}/${String(toplam.cikarilan).padEnd(3)}`.padEnd(16),
      String(toplam.liste).padStart(5),
      ''.padStart(6),
      yuzde(toplam.recall, toplam.tutulan).padStart(7),
      String(toplam.tekrar).padStart(7),
      String(toplam.enerji).padStart(7),
      String(toplam.negatif).padStart(8),
      String(toplam.etiketsiz).padStart(10),
    ].join(' '),
  )

  const uyarilar = []
  if (toplam.tekrar > 0) {
    uyarilar.push(`🔴 HARD RULE İHLALİ: kullanıcının çıkardığı ${toplam.tekrar} parça listeye geri gelmiş.`)
  }
  if (toplam.enerji > 0) {
    uyarilar.push(`⚠ ${toplam.enerji} parça mood'un enerji bandının dışında.`)
  }
  for (const r of rows) {
    if (n(r.havuz) < HEDEF) {
      uyarilar.push(`⚠ ${r.mood_key}: havuz ${n(r.havuz)} < hedef ${HEDEF} — liste dibi kazımak zorunda.`)
    }
  }
  if (uyarilar.length) {
    console.log('')
    for (const u of uyarilar) console.log(u)
  }
  console.log('')
} catch (err) {
  console.error(`✗ Ölçüm başarısız: ${err?.message ?? err}`)
  process.exitCode = 1
} finally {
  try {
    await client.end()
  } catch {
    /* */
  }
}
