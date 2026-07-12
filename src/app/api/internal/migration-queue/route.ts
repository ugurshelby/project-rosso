import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { processNextBatch } from '@/lib/migration/queue'

/**
 * Kuyruk işleyici — WORKER cron'u çağırır, kullanıcı DEĞİL (FAZ YT-2).
 *
 * Neden burada: taşıma motoru (Spotify/Apple/YT istemcileri, token yönetimi,
 * eşleşme önbelleği) Next.js'te yaşıyor. Python'a kopyalamak İKİ KOD üretirdi —
 * biri düzeltilir, öteki eskir. Worker yalnızca ZAMANLAYICI: "sıradaki partiyi
 * işle" der, işi bu uç yapar.
 *
 * Güvenlik: paylaşılan sır (worker/app/routers/internal_router.py ile aynı
 * desen, ters yön). Sır tanımlı değilse uç KAPALI — "sır yoksa serbest geç"
 * demek, canlıda kimliksiz erişim demektir.
 */

function isAuthorizedWorker(req: Request): boolean {
  const expected = process.env.WORKER_SHARED_SECRET
  // ⚠ Sır yoksa AÇMA. Worker tarafında "sır yoksa kontrol yok" yerel dev içindi;
  //   burada aynısını yapmak ucu internete açık bırakır.
  if (!expected) return false

  const got = req.headers.get('x-worker-secret')
  if (!got) return false

  const a = Buffer.from(got)
  const b = Buffer.from(expected)
  // timingSafeEqual eşit uzunluk ister; farklıysa zaten eşleşmez.
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export async function POST(req: Request) {
  if (!isAuthorizedWorker(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const result = await processNextBatch()
    return NextResponse.json(result, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'queue batch failed'
    // Hata YUTULMAZ: worker outcome'ı 'error' görsün, "başarılı" yalanı olmasın.
    console.error('[migration-queue] parti işlenemedi', { error: message })
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
