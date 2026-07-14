import { describe, expect, it } from 'vitest'
import {
  assembleJourneyNarrative,
  NARRATIVE_MODULES,
  type CareerPreset,
  type JourneySelection,
  type LovePreset,
  type SocialPreset,
  type VibePreset,
} from './narratives'

/**
 * Anlatı motoru — YIL BAZLI + ÇOKLU SEÇİM (2026-07-12).
 *
 * Eski motor ÇAPRAZ ÇARPIM'dı: core[career_love] = 4×4 = 16 elle yazılmış metin.
 * Ölçeklenmiyordu — 6 seçenek + çoklu seçim yüzlerce kombinasyon ister.
 * Yeni motor eksen-bağımsız (6+6+6+6 = 24 metin) → harmanlayarak üretir.
 */

const base: JourneySelection = {
  career: ['focused'],
  love: ['peaceful'],
  social: ['crowded'],
  vibe: ['discovery'],
}

describe('assembleJourneyNarrative', () => {
  it('tek seçimde her eksenden bir modül kullanır', () => {
    const r = assembleJourneyNarrative(base)
    expect(r.parts.opening).toBe(NARRATIVE_MODULES.vibe.discovery)
    expect(r.parts.career).toBe(NARRATIVE_MODULES.career.focused)
    expect(r.parts.love).toBe(NARRATIVE_MODULES.love.peaceful)
    expect(r.parts.closing).toBe(NARRATIVE_MODULES.social.crowded)
  })

  it('sıra: vibe → career → love → social (yılın havası sahneyi kurar)', () => {
    const r = assembleJourneyNarrative(base)
    const n = r.narrative
    expect(n.indexOf(r.parts.opening)).toBeLessThan(n.indexOf(r.parts.career))
    expect(n.indexOf(r.parts.career)).toBeLessThan(n.indexOf(r.parts.love))
    expect(n.indexOf(r.parts.love)).toBeLessThan(n.indexOf(r.parts.closing))
  })

  /**
   * Çoklu seçimin ASIL SEBEBİ (Efendim: "kendime yakın tam cevabı bulamadım"):
   * "Kaotik AMA arayışta" diyebilmek. İki metni yan yana bırakmak yetmez —
   * okuyucu iki ayrı iddia görür. Bağlaç ikisinin AYNI ANDA doğru olduğunu söyler.
   *
   * 2026-07-14: bağlaç artık ÇEŞİTLENİYOR (BLEND_CONNECTORS havuzu, plan §0
   * Karar #2 — "Aynı zamanda" tek başına tekrar edip şablon hissi yaratıyordu).
   * Test artık tek bir bağlaç yerine havuzdaki dört olasılıktan birini arar.
   */
  const ANY_CONNECTOR = /Aynı zamanda,|Bununla birlikte,|Öte yandan,|Bir yandan da,/

  it('çift seçimde iki modülü BAĞLAÇLA harmanlar (yan yana bırakmaz)', () => {
    const r = assembleJourneyNarrative({ ...base, career: ['chaotic', 'searching'] })
    expect(r.parts.career).toMatch(ANY_CONNECTOR)
    // İki modülün de içeriği metinde olmalı (bağlaç ikisini birleştirir).
    // İkinci modül küçük harfe çevrilerek eklenir → karşılaştırma da öyle.
    const low = r.parts.career.toLowerCase()
    expect(low).toContain(NARRATIVE_MODULES.career.chaotic.toLowerCase().slice(0, 30))
    expect(low).toContain(NARRATIVE_MODULES.career.searching.toLowerCase().slice(0, 30))
  })

  it('harmanlama çift nokta üretmez', () => {
    const r = assembleJourneyNarrative({ ...base, love: ['stormy', 'healing'] })
    expect(r.parts.love).toMatch(new RegExp(`\\. (${ANY_CONNECTOR.source})`))
    expect(r.parts.love).not.toMatch(/\.\s*\.\s*(Aynı|Bununla|Öte|Bir yandan)/)
  })

  it('aynı eksende farklı yıllar farklı bağlaç seçebilir (blendSeed çeşitliliği)', () => {
    const connectors = new Set<string>()
    for (let year = 0; year < 8; year++) {
      const r = assembleJourneyNarrative({ ...base, career: ['chaotic', 'searching'] }, year)
      const match = r.parts.career.match(ANY_CONNECTOR)
      if (match) connectors.add(match[0])
    }
    // 4 bağlaçlık havuzdan 8 farklı seed denendi — en az 2 farklı bağlaç çıkmalı
    // (tek bağlaca sabitlenmiş olmamalı).
    expect(connectors.size).toBeGreaterThan(1)
  })

  it('aynı değer iki kez seçilirse tekrar etmez', () => {
    const r = assembleJourneyNarrative({ ...base, vibe: ['pause', 'pause'] })
    expect(r.parts.opening).toBe(NARRATIVE_MODULES.vibe.pause)
    expect(r.parts.opening).not.toContain('Aynı zamanda')
  })

  it('boş seçim SESSİZCE geçmez — hata atar', () => {
    expect(() => assembleJourneyNarrative({ ...base, career: [] })).toThrow(
      /Empty selection/,
    )
  })

  /**
   * Eski test 256 benzersiz kombinasyon koruyordu — fikir değerli, korunuyor.
   * Yeni mimaride tek seçimle bile 6⁴ = 1296; çoklu seçim bunu katbekat aşar.
   */
  it('tek seçimle 1296 benzersiz anlatı üretir (eski: 256)', () => {
    const careers: CareerPreset[] = [
      'focused', 'chaotic', 'static', 'searching', 'new_start', 'burnt_out',
    ]
    const loves: LovePreset[] = [
      'stormy', 'peaceful', 'lone_wolf', 'complicated', 'new_love', 'healing',
    ]
    const socials: SocialPreset[] = [
      'lone_ranger', 'crowded', 'safe_harbor', 'selective', 'drifting', 'rebuilding',
    ]
    const vibes: VibePreset[] = [
      'transformation', 'struggle', 'pause', 'discovery', 'momentum', 'reckoning',
    ]

    const texts = new Set<string>()
    for (const career of careers)
      for (const love of loves)
        for (const social of socials)
          for (const vibe of vibes)
            texts.add(
              assembleJourneyNarrative({
                career: [career], love: [love], social: [social], vibe: [vibe],
              }).narrative,
            )

    expect(texts.size).toBe(6 * 6 * 6 * 6)
  })

  /**
   * DB CHECK'i (migration 0069) ile motorun bildiği değerler BİREBİR aynı olmalı.
   * Ayrışırlarsa kullanıcı DB'ye yazabildiği bir cevabı anlatıda göremez ve motor
   * "Missing narrative module" ile çöker. Bu test o sözleşmeyi kilitler.
   */
  it('4 eksenin de 6 modülü tam (DB CHECK sözleşmesi)', () => {
    expect(Object.keys(NARRATIVE_MODULES.vibe)).toHaveLength(6)
    expect(Object.keys(NARRATIVE_MODULES.career)).toHaveLength(6)
    expect(Object.keys(NARRATIVE_MODULES.love)).toHaveLength(6)
    expect(Object.keys(NARRATIVE_MODULES.social)).toHaveLength(6)
  })

  it('hiçbir modül boş değil', () => {
    for (const axis of Object.values(NARRATIVE_MODULES)) {
      for (const [key, text] of Object.entries(axis as Record<string, string>)) {
        expect(text.length, `${key} çok kısa`).toBeGreaterThan(25)
      }
    }
  })

  /**
   * Efendim: "bir paragraf yazı fazla uzun, daha anlam odaklı daha kısa ve
   * etkili olsun" (2026-07-12).
   *
   * Eski modüller 144–291 karakterdi (3-5 cümle) → çift seçimde bir eksen 500+
   * karaktere çıkıyor, dört eksen çarpınca ekranda DUVAR oluyordu.
   * Yeni hedef: modül başına ≤100 karakter → tam anlatı ~400 (okunabilir).
   *
   * Bu test uzunluk disiplinini kilitler: biri "bir cümle daha ekleyeyim" derse
   * patlar. Anlatının gücü uzunluğunda değil, vuruşunda.
   */
  it('modüller KISA kalır (≤100 karakter — paragraf yazmayız)', () => {
    for (const axis of Object.values(NARRATIVE_MODULES)) {
      for (const [key, text] of Object.entries(axis as Record<string, string>)) {
        expect(text.length, `${key} çok uzun: "${text}"`).toBeLessThanOrEqual(100)
      }
    }
  })

  it('çift seçimli tam anlatı bile 600 karakteri aşmaz', () => {
    const worst = assembleJourneyNarrative({
      vibe: ['transformation', 'reckoning'],
      career: ['chaotic', 'burnt_out'],
      love: ['stormy', 'complicated'],
      social: ['lone_ranger', 'rebuilding'],
    })
    expect(worst.narrative.length).toBeLessThanOrEqual(600)
  })
})
