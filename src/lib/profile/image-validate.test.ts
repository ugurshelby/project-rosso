import { describe, it, expect } from 'vitest'
import { sniffImageType, validateAvatar, AVATAR_MAX_BYTES } from './image-validate'

const JPEG_HEAD = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
const PNG_HEAD = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const GIF_HEAD = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0])
const WEBP_HEAD = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
const HTML_HEAD = new Uint8Array([0x3c, 0x21, 0x44, 0x4f, 0x43, 0x54, 0x59, 0x50, 0x45, 0, 0, 0])

describe('sniffImageType', () => {
  it('JPEG magic byte tanır', () => expect(sniffImageType(JPEG_HEAD)).toBe('image/jpeg'))
  it('PNG magic byte tanır', () => expect(sniffImageType(PNG_HEAD)).toBe('image/png'))
  it('GIF magic byte tanır', () => expect(sniffImageType(GIF_HEAD)).toBe('image/gif'))
  it('WebP magic byte tanır', () => expect(sniffImageType(WEBP_HEAD)).toBe('image/webp'))
  it('görsel olmayan içerik → null', () => expect(sniffImageType(HTML_HEAD)).toBeNull())
})

describe('validateAvatar', () => {
  it('geçerli PNG kabul edilir', () => {
    const r = validateAvatar('image/png', 1000, PNG_HEAD)
    expect(r).toEqual({ ok: true, ext: 'png', contentType: 'image/png' })
  })

  it('JPEG → .jpg uzantısı', () => {
    const r = validateAvatar('image/jpeg', 1000, JPEG_HEAD)
    expect(r.ok && r.ext).toBe('jpg')
  })

  it('boş dosya reddedilir', () => {
    const r = validateAvatar('image/png', 0, PNG_HEAD)
    expect(r).toMatchObject({ ok: false, status: 400 })
  })

  it('5 MB üstü reddedilir', () => {
    const r = validateAvatar('image/png', AVATAR_MAX_BYTES + 1, PNG_HEAD)
    expect(r).toMatchObject({ ok: false, status: 413 })
  })

  it('görsel olmayan içerik reddedilir (magic-byte)', () => {
    const r = validateAvatar('image/png', 1000, HTML_HEAD)
    expect(r).toMatchObject({ ok: false, status: 415 })
  })

  it('MIME ile gerçek içerik çelişirse reddedilir (uzantı sahteciliği)', () => {
    // Tarayıcı "png" diyor ama içerik gerçekte JPEG
    const r = validateAvatar('image/png', 1000, JPEG_HEAD)
    expect(r).toMatchObject({ ok: false, status: 415 })
  })

  it('MIME boşsa yalnız içerik yeterli', () => {
    const r = validateAvatar('', 1000, WEBP_HEAD)
    expect(r).toEqual({ ok: true, ext: 'webp', contentType: 'image/webp' })
  })
})
