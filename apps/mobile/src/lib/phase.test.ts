import { describe, expect, it } from 'vitest'
import { parsePhaseState, type UserPhaseRow } from './phase'

/**
 * Faz kilidi testleri — 2026-08-10.
 *
 * 🔴 NEDEN: Hafızadaki boşluk kaydı *"mobil veri katmanı tamamen testsiz"*
 *    diyordu ve `phase.ts` o listenin en riskli üyesiydi: **hangi kullanıcının
 *    neyi göreceğine** karar veriyor. Sessizce saparsa iki yönde de kötü —
 *    ya kullanıcı hak ettiği içeriği göremez, ya da görmemesi gerekeni görür.
 *
 * ⚠ Kurallar web `src/lib/phase/read.ts` ile **birebir** aynı olmalı
 *   (ölçüldü: dördü de `phase >= 3`). Bu testler o eşitliği dondurur;
 *   biri değişirse diğeri de değişmeli.
 *
 * ⚠ `phase.ts` saf mantık — RN'e bağımlı değil, bu yüzden Node'da koşuyor
 *   (§14 test kuralı, `chronotype.ts` deseni).
 */

/** Varsayılan satır — testler yalnız ilgilendikleri alanı ezer. */
function row(over: Partial<UserPhaseRow> = {}): UserPhaseRow {
  return {
    phase: 1,
    is_override: false,
    natural_phase: 1,
    has_spotify: false,
    has_history: false,
    has_account_data: false,
    has_technical_log: false,
    processing: false,
    ...over,
  }
}

describe('parsePhaseState — faz sınırlandırma', () => {
  it('4 üstü değerler 4e KIRPILIR (üst sınır)', () => {
    expect(parsePhaseState(row({ phase: 9 })).phase).toBe(4)
  })

  it('0 ve altı 1e yükseltilir (alt sınır)', () => {
    expect(parsePhaseState(row({ phase: 0 })).phase).toBe(1)
    expect(parsePhaseState(row({ phase: -3 })).phase).toBe(1)
  })

  it('ara değerler aşağı yuvarlanır', () => {
    // DB `numeric` döndürebilir; 2.9 "henüz 3 değil" demektir.
    expect(parsePhaseState(row({ phase: 2.9 })).phase).toBe(2)
    expect(parsePhaseState(row({ phase: 3.1 })).phase).toBe(3)
  })
})

describe('parsePhaseState — yetenekler', () => {
  it('faz 1-2: hiçbir analiz yüzeyi açık değil', () => {
    for (const p of [1, 2]) {
      const c = parsePhaseState(row({ phase: p })).capabilities
      expect(c).toEqual({
        canSeeRecap: false,
        canSeeTaste: false,
        canSeeHistory: false,
        canSeeJourney: false,
      })
    }
  })

  it('faz 3: dördü birden açılır (web ile aynı eşik)', () => {
    const c = parsePhaseState(row({ phase: 3 })).capabilities
    expect(c).toEqual({
      canSeeRecap: true,
      canSeeTaste: true,
      canSeeHistory: true,
      canSeeJourney: true,
    })
  })

  it('yetenekler DOĞAL faza değil, ETKİN faza bakar', () => {
    // Override ile faz 2'ye indirilmiş bir kullanıcı: doğal fazı 4 olsa bile
    // yüzeyler KAPALI olmalı (test matrisi kararı: "Ferzan override ile
    // Faz 2'ye inecek, veri SİLİNMEZ").
    const s = parsePhaseState(row({ phase: 2, natural_phase: 4, is_override: true }))
    expect(s.capabilities.canSeeRecap).toBe(false)
    expect(s.naturalPhase).toBe(4)
    expect(s.isOverride).toBe(true)
  })
})

describe('parsePhaseState — partialPhase4', () => {
  it('doğal faz 3+ ve İKİ dosyadan yalnız biri varsa TRUE', () => {
    const a = parsePhaseState(row({ natural_phase: 3, has_account_data: true }))
    const b = parsePhaseState(row({ natural_phase: 3, has_technical_log: true }))
    expect(a.partialPhase4).toBe(true)
    expect(b.partialPhase4).toBe(true)
  })

  it('iki dosya da varsa FALSE (artık kısmi değil, tam)', () => {
    const s = parsePhaseState(
      row({ natural_phase: 4, has_account_data: true, has_technical_log: true }),
    )
    expect(s.partialPhase4).toBe(false)
  })

  it('hiç dosya yoksa FALSE', () => {
    expect(parsePhaseState(row({ natural_phase: 3 })).partialPhase4).toBe(false)
  })

  it('doğal faz 3ün ALTINDAysa dosya durumu ne olursa olsun FALSE', () => {
    // Faz 2'deki kullanıcıya "neredeyse tamam" demek yanlış olurdu —
    // henüz o aşamaya gelmemiş.
    const s = parsePhaseState(row({ natural_phase: 2, has_account_data: true }))
    expect(s.partialPhase4).toBe(false)
  })
})

describe('parsePhaseState — processing', () => {
  it('processing bayrağı olduğu gibi taşınır', () => {
    expect(parsePhaseState(row({ processing: true })).processing).toBe(true)
    expect(parsePhaseState(row({ processing: false })).processing).toBe(false)
  })
})
