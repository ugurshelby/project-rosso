import { describe, it, expect } from 'vitest'

import {
  USERNAME_RE,
  usernameSchema,
  displayNameSchema,
  bioSchema,
  genderSchema,
  genderPrefSchema,
  isAdult,
  birthDateSchema,
  onboardingSchema,
} from './validation'

/**
 * Plan 10 FAZ 7 — `lib/social` altında 19 kaynak dosya vardı, SIFIR test
 * (ölçüldü 2026-08-06). Bu dosya sözleşmenin DB CHECK'leriyle uyumunu korur:
 * kural burada gevşerse DB 400 döner ve kullanıcı sebebi göremez.
 */

describe('usernameSchema — DB `username_format` CHECK ile aynı olmalı', () => {
  it('harf/rakam/alt çizgi, 3-30 karakter kabul edilir', () => {
    for (const ok of ['ugur', 'a_b_c', 'Test123', 'x'.repeat(30)]) {
      expect(usernameSchema.safeParse(ok).success).toBe(true)
    }
  })

  it('3 karakterden kısa reddedilir', () => {
    expect(usernameSchema.safeParse('ab').success).toBe(false)
  })

  it('30 karakterden uzun reddedilir', () => {
    expect(usernameSchema.safeParse('x'.repeat(31)).success).toBe(false)
  })

  it('Türkçe karakter ve boşluk reddedilir (DB regex ASCII)', () => {
    // ⚠ DB CHECK'i `^[a-zA-Z0-9_]{3,30}$` — client burada gevşerse
    // kullanıcı formu doldurur, DB reddeder, sebep ekranda görünmez.
    for (const kotu of ['uğur', 'iki kelime', 'nokta.li', 'tire-li', 'emoji😀x']) {
      expect(usernameSchema.safeParse(kotu).success).toBe(false)
    }
  })

  it('regex sabiti şemayla aynı davranır', () => {
    expect(USERNAME_RE.test('ugur')).toBe(true)
    expect(USERNAME_RE.test('uğur')).toBe(false)
  })
})

describe('bio ve görünen ad sınırları', () => {
  it('bio 300 karaktere kadar kabul edilir (DB CHECK ile aynı)', () => {
    expect(bioSchema.safeParse('x'.repeat(300)).success).toBe(true)
    expect(bioSchema.safeParse('x'.repeat(301)).success).toBe(false)
  })

  it('görünen ad boş olamaz, 60 karakteri aşamaz', () => {
    expect(displayNameSchema.safeParse('').success).toBe(false)
    expect(displayNameSchema.safeParse('   ').success).toBe(false)
    expect(displayNameSchema.safeParse('x'.repeat(60)).success).toBe(true)
    expect(displayNameSchema.safeParse('x'.repeat(61)).success).toBe(false)
  })
})

describe('cinsiyet ve tercih', () => {
  it('dört kanonik değer kabul edilir', () => {
    for (const g of ['female', 'male', 'non-binary', 'unspecified']) {
      expect(genderSchema.safeParse(g).success).toBe(true)
    }
  })

  it('serbest metin reddedilir', () => {
    // 2026-07-13 dersi: serbest metin, eşleşme motorunun tam-string
    // karşılaştırmasıyla çelişiyordu.
    expect(genderSchema.safeParse('erkek').success).toBe(false)
    expect(genderSchema.safeParse('').success).toBe(false)
  })

  it('tercih dizisi `unspecified` içeremez', () => {
    // `unspecified` bir KİMLİK, tercih değil — hiçbir pref listesinde olmamalı.
    expect(genderPrefSchema.safeParse(['unspecified']).success).toBe(false)
    expect(genderPrefSchema.safeParse(['female', 'male']).success).toBe(true)
  })

  it('boş tercih dizisi geçerli (herkes)', () => {
    expect(genderPrefSchema.safeParse([]).success).toBe(true)
  })
})

describe('isAdult — DB `adult_only` CHECK ile aynı gün sınırı', () => {
  const bugun = new Date('2026-08-06T12:00:00Z')

  it('18. doğum gününde geçerli (sınır dahil)', () => {
    expect(isAdult('2008-08-06', bugun)).toBe(true)
  })

  it('18. doğum gününden bir gün önce reddedilir', () => {
    expect(isAdult('2008-08-07', bugun)).toBe(false)
  })

  it('açıkça yetişkin kabul edilir', () => {
    expect(isAdult('2005-05-30', bugun)).toBe(true)
  })

  it('geçersiz tarih false döner (patlamaz)', () => {
    expect(isAdult('abc', bugun)).toBe(false)
    expect(isAdult('', bugun)).toBe(false)
  })

  it('birthDateSchema biçim ve yaş kuralını birlikte uygular', () => {
    expect(birthDateSchema.safeParse('30.05.2005').success).toBe(false)
    expect(birthDateSchema.safeParse('2020-01-01').success).toBe(false)
  })
})

describe('onboardingSchema — bütün akış', () => {
  const gecerli = {
    username: 'ugur',
    displayName: 'Uğur',
    gender: 'male' as const,
    birthDate: '2005-05-30',
    consents: {
      music_processing: true,
      taste_profile: true,
      gender_pref_matching: true,
    },
  }

  it('geçerli girdi kabul edilir ve varsayılanlar dolar', () => {
    const r = onboardingSchema.safeParse(gecerli)
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.bio).toBe('')
      expect(r.data.genderPref).toEqual([])
      expect(r.data.isDiscoverable).toBe(true)
    }
  })

  it('tek bir alan bozuksa tüm girdi reddedilir', () => {
    expect(onboardingSchema.safeParse({ ...gecerli, username: 'ab' }).success).toBe(false)
    expect(onboardingSchema.safeParse({ ...gecerli, birthDate: '2020-01-01' }).success).toBe(false)
  })

  it('rıza alanları eksikse reddedilir', () => {
    const rizasiz: Record<string, unknown> = { ...gecerli }
    delete rizasiz.consents
    expect(onboardingSchema.safeParse(rizasiz).success).toBe(false)
  })
})
