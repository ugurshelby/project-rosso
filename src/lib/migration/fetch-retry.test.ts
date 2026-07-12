import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { fetchWithRetry, RateLimitedError } from './fetch-retry'

/**
 * 429 dayanıklılığı (NotebookLM raporu §2).
 *
 * Rapor: *"Failure to respect this window will lead to the application being
 * banned."* Denetim: `engine.ts` Spotify'a ÇIPLAK fetch atıyordu — 429 geldiğinde
 * şarkı sessizce "bulunamadı" sayılıyordu (yalan) ve Retry-After yok sayılıyordu.
 */

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/**
 * Sahte zamanlayıcıyla bekleyen fetch'i ilerlet.
 *
 * ⚠ Reddi ÖNCE yakala, sonra zamanlayıcıları ilerlet. Aksi hâlde `runAllTimersAsync`
 * beklenirken promise reddedilir ve Vitest bunu "unhandled rejection" sayar —
 * testler geçse bile gürültü üretir (ve "false positive" uyarısı basar).
 */
async function runWithTimers<T>(p: Promise<T>): Promise<T> {
  const settled = p.then(
    (v) => ({ ok: true as const, v }),
    (e) => ({ ok: false as const, e }),
  )
  await vi.runAllTimersAsync()
  const r = await settled
  if (r.ok) return r.v
  throw r.e
}

describe('fetchWithRetry', () => {
  it('başarılı yanıtı doğrudan döner (gereksiz retry yok)', async () => {
    const f = vi.fn(async () => new Response('ok', { status: 200 }))
    vi.stubGlobal('fetch', f)

    const res = await runWithTimers(fetchWithRetry('https://x'))

    expect(res.status).toBe(200)
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('429 sonrası Retry-After kadar BEKLER ve tekrar dener', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { 'Retry-After': '2' } }),
      )
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
    vi.stubGlobal('fetch', f)

    const res = await runWithTimers(fetchWithRetry('https://x'))

    expect(res.status).toBe(200)
    expect(f).toHaveBeenCalledTimes(2)
  })

  /**
   * Spotify absürt Retry-After döndürebiliyor (canlı olay: 70.771 saniye ≈ 19,6 saat).
   * Beklemek kullanıcıyı sonsuz spinner'da bırakırdı. Dürüstçe hata fırlat.
   */
  it('cap"i aşan Retry-After"da BEKLEMEZ — dürüstçe hata fırlatır', async () => {
    const f = vi.fn(
      async () => new Response(null, { status: 429, headers: { 'Retry-After': '99999' } }),
    )
    vi.stubGlobal('fetch', f)

    await expect(runWithTimers(fetchWithRetry('https://x'))).rejects.toBeInstanceOf(
      RateLimitedError,
    )
    expect(f).toHaveBeenCalledTimes(1) // beklemedi, ilk turda pes etti
  })

  it('ısrarlı 429"da RateLimitedError fırlatır (sessizce "bulunamadı" DEMEZ)', async () => {
    const f = vi.fn(
      async () => new Response(null, { status: 429, headers: { 'Retry-After': '1' } }),
    )
    vi.stubGlobal('fetch', f)

    await expect(runWithTimers(fetchWithRetry('https://x'))).rejects.toBeInstanceOf(
      RateLimitedError,
    )
  })

  it('5xx"te üstel geri çekilir ve tekrar dener', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
    vi.stubGlobal('fetch', f)

    const res = await runWithTimers(fetchWithRetry('https://x'))

    expect(res.status).toBe(200)
    expect(f).toHaveBeenCalledTimes(3)
  })

  /** 404/401 retry"lemek anlamsız — kota ve zaman israfı. */
  it('4xx (429 hariç) retry EDİLMEZ', async () => {
    const f = vi.fn(async () => new Response(null, { status: 404 }))
    vi.stubGlobal('fetch', f)

    const res = await runWithTimers(fetchWithRetry('https://x'))

    expect(res.status).toBe(404)
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('Retry-After yoksa taban gecikmeye düşer (çökmez)', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 })) // başlık YOK
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
    vi.stubGlobal('fetch', f)

    const res = await runWithTimers(fetchWithRetry('https://x'))
    expect(res.status).toBe(200)
  })

  it('tüm 5xx denemeleri tükenirse son yanıtı döner (patlamaz)', async () => {
    const f = vi.fn(async () => new Response(null, { status: 500 }))
    vi.stubGlobal('fetch', f)

    const res = await runWithTimers(fetchWithRetry('https://x'))

    expect(res.status).toBe(500)
    expect(f).toHaveBeenCalledTimes(3)
  })
})
