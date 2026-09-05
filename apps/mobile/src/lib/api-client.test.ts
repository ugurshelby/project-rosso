import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiClient,
  ApiError,
  isApiError,
  normalizeError,
  setOfflineChecker,
  withRetry,
} from './api-client'

describe('ApiError & normalizeError', () => {
  it('identifies ApiError instances', () => {
    const err = new ApiError({
      message: 'Test failure',
      code: 'SERVER_ERROR',
      status: 500,
      isRetryable: true,
    })
    expect(isApiError(err)).toBe(true)
    expect(err.code).toBe('SERVER_ERROR')
    expect(err.isRetryable).toBe(true)
  })

  it('normalizes PostgREST PGRST116 as NOT_FOUND (non-retryable)', () => {
    const raw = { code: 'PGRST116', message: 'Row not found' }
    const err = normalizeError(raw)
    expect(err.code).toBe('NOT_FOUND')
    expect(err.status).toBe(404)
    expect(err.isRetryable).toBe(false)
  })

  it('normalizes 401/JWT expired as UNAUTHORIZED (non-retryable)', () => {
    const raw = { status: 401, message: 'JWT expired' }
    const err = normalizeError(raw)
    expect(err.code).toBe('UNAUTHORIZED')
    expect(err.isRetryable).toBe(false)
  })

  it('normalizes 403/42501 as FORBIDDEN (non-retryable)', () => {
    const raw = { code: '42501', message: 'permission denied for table tracks' }
    const err = normalizeError(raw)
    expect(err.code).toBe('FORBIDDEN')
    expect(err.isRetryable).toBe(false)
  })

  it('normalizes 429 as RATE_LIMITED (retryable)', () => {
    const raw = { status: 429, message: 'Too many requests' }
    const err = normalizeError(raw)
    expect(err.code).toBe('RATE_LIMITED')
    expect(err.isRetryable).toBe(true)
  })

  it('normalizes 500/503 as SERVER_ERROR (retryable)', () => {
    const raw = { status: 503, message: 'Service unavailable' }
    const err = normalizeError(raw)
    expect(err.code).toBe('SERVER_ERROR')
    expect(err.isRetryable).toBe(true)
  })

  it('normalizes network connection errors as NETWORK_ERROR (retryable)', () => {
    const raw = new TypeError('Network request failed')
    const err = normalizeError(raw)
    expect(err.code).toBe('NETWORK_ERROR')
    expect(err.isRetryable).toBe(true)
  })

  it('passes through existing ApiError unmodified', () => {
    const original = new ApiError({
      message: 'Custom error',
      code: 'OFFLINE',
      isRetryable: false,
    })
    const normalized = normalizeError(original)
    expect(normalized).toBe(original)
  })
})

describe('withRetry', () => {
  it('returns value immediately on success without retries', async () => {
    const fn = vi.fn().mockResolvedValue('success')
    const result = await withRetry(fn, { maxRetries: 2, initialDelayMs: 5 })
    expect(result).toBe('success')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('retries on transient failure and succeeds', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce({ status: 500, message: 'Internal error' })
      .mockResolvedValueOnce('recovered')

    const result = await withRetry(fn, { maxRetries: 2, initialDelayMs: 5 })
    expect(result).toBe('recovered')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does NOT retry non-retryable errors (e.g. 404)', async () => {
    const fn = vi.fn().mockRejectedValue({ code: 'PGRST116', message: 'Not found' })
    await expect(withRetry(fn, { maxRetries: 3, initialDelayMs: 5 })).rejects.toThrow()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('stops after maxRetries exceeded', async () => {
    const fn = vi.fn().mockRejectedValue({ status: 503, message: 'Overloaded' })
    await expect(withRetry(fn, { maxRetries: 2, initialDelayMs: 5 })).rejects.toThrow()
    expect(fn).toHaveBeenCalledTimes(3) // initial attempt + 2 retries
  })
})

describe('ApiClient offline boundary & interceptors', () => {
  beforeEach(() => {
    setOfflineChecker(() => false)
  })

  it('short-circuits with OFFLINE error when device is offline', async () => {
    setOfflineChecker(() => true)
    const client = new ApiClient()
    const action = vi.fn().mockResolvedValue('should not run')

    await expect(client.execute('test-endpoint', action)).rejects.toMatchObject({
      code: 'OFFLINE',
      isRetryable: false,
    })
    expect(action).not.toHaveBeenCalled()
  })

  it('allows bypassing offline check when skipOfflineCheck is true', async () => {
    setOfflineChecker(() => true)
    const client = new ApiClient()
    const action = vi.fn().mockResolvedValue('ping ok')

    const res = await client.execute('ping', action, { skipOfflineCheck: true })
    expect(res).toBe('ping ok')
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('runs request and response interceptors', async () => {
    const client = new ApiClient()
    const reqInterceptor = vi.fn((meta) => ({ ...meta, enriched: true }))
    const resInterceptor = vi.fn((meta) => meta)

    client.useRequest(reqInterceptor)
    client.useResponse(resInterceptor)

    const res = await client.execute('endpoint', async () => ({ value: 42 }))
    expect(res).toEqual({ value: 42 })
    expect(reqInterceptor).toHaveBeenCalled()
    expect(resInterceptor).toHaveBeenCalled()
  })

  it('runs error interceptors on failure', async () => {
    const client = new ApiClient()
    const errInterceptor = vi.fn()
    client.useError(errInterceptor)

    await expect(
      client.execute('fail-endpoint', async () => {
        throw new Error('Test error')
      }, { maxRetries: 0 }),
    ).rejects.toThrow()

    expect(errInterceptor).toHaveBeenCalled()
  })

  it('safely executes rpc with mock Supabase client', async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: [{ id: 'recap-1' }], error: null })
    const { setSupabaseClient } = await import('./api-client')
    setSupabaseClient({ rpc: mockRpc })

    const client = new ApiClient()
    const res = await client.rpc<Array<{ id: string }>>('list_recaps', { p_period: 'month' })
    expect(res).toEqual([{ id: 'recap-1' }])
    expect(mockRpc).toHaveBeenCalledWith('list_recaps', { p_period: 'month' })
  })

  it('safely executes query and normalizes PostgREST error', async () => {
    const client = new ApiClient()
    const queryFn = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '42501', message: 'permission denied' },
    })

    await expect(client.query('forbidden_table', queryFn, { maxRetries: 0 })).rejects.toMatchObject({
      code: 'FORBIDDEN',
      isRetryable: false,
    })
  })
})

