import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

/**
 * S5 — SQL enjeksiyon / joker karakter regresyon testi (2026-08-10).
 *
 * 🔴 NEDEN: Güvenlik denetimi (`decisions/sql-injection-denetimi-2026-08-10.md`)
 *    `getPublicProfile`'ın `.ilike('username', …)` kullandığını buldu.
 *    Canlıda ölçüldü:
 *
 *      `' OR '1'='1`  →  0 satır   ✅ enjeksiyon YOK
 *      `%`            →  34 satır  ⚠ TÜM PROFİLLER
 *
 *    `%` SQL'de jokerdir; `.ilike()` onu desen olarak yorumluyordu.
 *    Sızıntı üretmiyordu çünkü `.maybeSingle()` çoklu satırda hata
 *    veriyor — ama bu **kazara koruma**. Tek eşleşme üreten bir desen
 *    (`a%`) bulunsaydı, saldırgan kullanıcı adını bilmeden profil
 *    okurdu.
 *
 * ⚠ Bu test S2 düzeltmesinden SONRA yazıldı (planın şartı). Önce
 *   yazılsaydı bugünkü kazara korumayı "doğru davranış" diye
 *   donduracaktı.
 *
 * Test ettiği şey: sorgu kurucusuna giden değerin **olduğu gibi**
 * `.eq()`'e verilmesi — yani girdinin SQL yapısına değil, VERİ olarak
 * geçmesi. Kolon `citext` olduğu için `.eq()` yine büyük/küçük harf
 * duyarsızdır (canlıda ölçüldü).
 */

const eq = vi.fn()
const maybeSingle = vi.fn(async () => ({ data: null, error: null }))
const ilike = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({ eq, ilike }),
    }),
    rpc: vi.fn(async () => ({ data: null, error: null })),
  })),
  createServiceClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({ eq, ilike }),
    }),
    rpc: vi.fn(async () => ({ data: null, error: null })),
  })),
}))

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(async () => null),
}))

import { getPublicProfile } from './profile'

beforeEach(() => {
  vi.clearAllMocks()
  eq.mockReturnValue({ maybeSingle })
  ilike.mockReturnValue({ maybeSingle })
})

describe('getPublicProfile — enjeksiyon ve joker güvenliği', () => {
  it('🔴 `.ilike()` KULLANMAZ — joker karakter yorumlanmamalı', async () => {
    await getPublicProfile('ugur')
    expect(ilike).not.toHaveBeenCalled()
    expect(eq).toHaveBeenCalledWith('username', 'ugur')
  })

  it('`%` joker DEĞİL, düz metin olarak sorgulanır', async () => {
    await getPublicProfile('%')
    // `.eq()` ile '%' bir desen değil, aranan literal değerdir →
    // canlıda 0 satır döner (ölçüldü).
    expect(eq).toHaveBeenCalledWith('username', '%')
    expect(ilike).not.toHaveBeenCalled()
  })

  it('`_` tek-karakter jokeri de düz metin', async () => {
    await getPublicProfile('_')
    expect(eq).toHaveBeenCalledWith('username', '_')
  })

  it("klasik `' OR '1'='1` yükü VERİ olarak geçer", async () => {
    await getPublicProfile("' OR '1'='1")
    // Değer parametre olarak gider; PostgREST onu SQL metnine gömmez.
    // Normalize edilmiş hâli beklenir (trim + lowercase).
    expect(eq).toHaveBeenCalledWith('username', "' or '1'='1")
  })

  it('`; DROP TABLE` yükü de veri — hiçbir yapı bozulmaz', async () => {
    await getPublicProfile("x'; DROP TABLE social_profiles; --")
    expect(eq).toHaveBeenCalledWith(
      'username',
      "x'; drop table social_profiles; --",
    )
  })

  it('boş / yalnız boşluk girdi sorguya HİÇ gitmez', async () => {
    const r = await getPublicProfile('   ')
    expect(eq).not.toHaveBeenCalled()
    // ⚠ Alan adı `available` (sözleşme okundu, tahmin edilmedi).
    expect(r.available).toBe(false)
  })
})
