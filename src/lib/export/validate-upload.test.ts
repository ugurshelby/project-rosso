import { describe, expect, it } from 'vitest'
import { validateUpload, MAX_ZIP_BYTES } from './validate-upload'

describe('validateUpload', () => {
  it('geçerli zip kabul eder', () => {
    expect(validateUpload({ name: 'export.zip', type: 'application/zip', size: 1000 })).toEqual({
      ok: true,
    })
  })

  it('.zip olmayan uzantıyı reddeder (400)', () => {
    const r = validateUpload({ name: 'data.json', type: 'application/json', size: 1000 })
    expect(r).toMatchObject({ ok: false, status: 400 })
  })

  it('geçersiz mime reddeder (415)', () => {
    const r = validateUpload({ name: 'x.zip', type: 'image/png', size: 1000 })
    expect(r).toMatchObject({ ok: false, status: 415 })
  })

  it('boş dosya reddeder (400)', () => {
    const r = validateUpload({ name: 'x.zip', type: 'application/zip', size: 0 })
    expect(r).toMatchObject({ ok: false, status: 400 })
  })

  it('500MB üstünü reddeder (413)', () => {
    const r = validateUpload({ name: 'x.zip', type: 'application/zip', size: MAX_ZIP_BYTES + 1 })
    expect(r).toMatchObject({ ok: false, status: 413 })
  })

  it('octet-stream mime kabul eder (tarayıcı varyasyonu)', () => {
    expect(
      validateUpload({ name: 'export.zip', type: 'application/octet-stream', size: 1000 }).ok
    ).toBe(true)
  })
})
