import { beforeEach, describe, it, expect, vi } from 'vitest'

vi.mock('server-only', () => ({}))

const systemLogMock = vi.fn()
vi.mock('@/lib/observability/logger', () => ({
  systemLog: (...args: unknown[]) => systemLogMock(...args),
}))

const maybeSingleMock = vi.fn()
const eqMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }))
const selectMock = vi.fn(() => ({ eq: eqMock }))
const fromMock = vi.fn(() => ({ select: selectMock }))

vi.mock('@/lib/supabase/server', () => ({
  createServiceClient: vi.fn(async () => ({ from: fromMock })),
}))

import { DavetEpostaSemasi, MAX_DAVET, paylasilanAppUyesiMi } from './davet'

beforeEach(() => {
  vi.clearAllMocks()
  maybeSingleMock.mockResolvedValue({ data: null, error: null })
})

describe('DavetEpostaSemasi', () => {
  it('e-postayı kırpar ve küçük harfe çevirir', () => {
    expect(DavetEpostaSemasi.parse('  Arkadas@Ornek.COM ')).toBe('arkadas@ornek.com')
  })
  it('geçersiz e-postayı reddeder', () => {
    expect(DavetEpostaSemasi.safeParse('arkadas').success).toBe(false)
    expect(DavetEpostaSemasi.safeParse('').success).toBe(false)
  })
  it('davet sınırı Spotify Development Mode sınırının altında tutulur', () => {
    expect(MAX_DAVET).toBe(4)
  })
})

describe('paylasilanAppUyesiMi', () => {
  it('izinli_eposta satırı bulunan sahip veya davetli için true döner', async () => {
    maybeSingleMock.mockResolvedValueOnce({ data: { email: 'sahip@ornek.com' }, error: null })
    expect(await paylasilanAppUyesiMi('sahip@ornek.com')).toBe(true)

    maybeSingleMock.mockResolvedValueOnce({ data: { email: 'davetli@ornek.com' }, error: null })
    expect(await paylasilanAppUyesiMi('davetli@ornek.com')).toBe(true)
  })

  it('karışık harfli ve boşluklu e-postayı normalize edip sorgular', async () => {
    maybeSingleMock.mockResolvedValueOnce({ data: { email: 'davetli@ornek.com' }, error: null })
    expect(await paylasilanAppUyesiMi('  Davetli@Ornek.COM  ')).toBe(true)
    expect(fromMock).toHaveBeenCalledWith('izinli_eposta')
    expect(eqMock).toHaveBeenCalledWith('email', 'davetli@ornek.com')
  })

  it('boş veya tanımsız e-posta için sorgu atmadan false döner', async () => {
    expect(await paylasilanAppUyesiMi('')).toBe(false)
    expect(await paylasilanAppUyesiMi('   ')).toBe(false)
    expect(await paylasilanAppUyesiMi(null)).toBe(false)
    expect(await paylasilanAppUyesiMi(undefined)).toBe(false)
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('listede olmayan dış hesap için false döner', async () => {
    maybeSingleMock.mockResolvedValueOnce({ data: null, error: null })
    expect(await paylasilanAppUyesiMi('dis@ornek.com')).toBe(false)
  })

  it('sorgu hatasında fail-closed false döner ve systemLog yazar', async () => {
    maybeSingleMock.mockResolvedValueOnce({
      data: null,
      error: { code: '57014', message: 'statement timeout' },
    })

    expect(await paylasilanAppUyesiMi('sahip@ornek.com')).toBe(false)
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'paylasilan_app_uyelik',
        severity: 'error',
        errorMessage: 'statement timeout',
      }),
    )
  })
})
