/**
 * Resilient API Client Layer — interceptors, standardized error handling,
 * automatic exponential backoff retry for transient network failures, and
 * explicit offline boundaries.
 *
 * 🔴 MİMARİ İLKELERİ (mobil-design.md §8 · §10 · §14):
 *  1. Standart Hata Sözleşmesi: Ham Supabase/PostgREST/ağ hataları `ApiError`
 *     sınıfına normalize edilir. `isRetryable` bayrağı geçici hataları
 *     (5xx, 429, timeout) kalıcı hatalardan (401, 403, 404, doğrulama) ayırır.
 *  2. Çevrimdışı Sınırları (Offline Boundaries): Cihaz çevrimdışıyken boş yere
 *     10 saniye ağ zaman aşımı beklenmez; istek doğrudan 'OFFLINE' hatasıyla
 *     kesilir ve TanStack Query'nin `offlineFirst` önbelleğine düşer.
 *  3. Üstel Geri Çekilme & Jitter: Geçici hatalarda sunucuyu boğmamak için
 *     üstel geri çekilme + rastgele titreşim (jitter) ile yeniden denenir.
 *  4. Test Edilebilirlik: Saf mantık bağımsızdır; test ortamında çalışır.
 */

import type { SupabaseClient } from '@supabase/supabase-js'

let activeSupabaseClient: SupabaseClient | null = null

/**
 * Testler veya özel bağlamlar için Supabase istemcisini enjekte eder.
 */
export function setSupabaseClient(client: SupabaseClient | Record<string, unknown> | null): void {
  activeSupabaseClient = client as SupabaseClient | null
}

export function resolveSupabaseClient(): SupabaseClient {
  if (activeSupabaseClient) return activeSupabaseClient
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    activeSupabaseClient = require('./supabase').supabase as SupabaseClient
    return activeSupabaseClient
  } catch (e) {
    throw new Error('Supabase client could not be loaded: ' + String(e))
  }
}

export type ApiErrorCode =
  | 'OFFLINE'
  | 'NETWORK_TIMEOUT'
  | 'NETWORK_ERROR'
  | 'RATE_LIMITED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'SERVER_ERROR'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN'

export class ApiError extends Error {
  readonly name = 'ApiError'
  readonly code: ApiErrorCode
  readonly status?: number
  readonly isRetryable: boolean
  readonly retryAfterSeconds?: number
  readonly userMessage: string
  readonly originalError?: unknown

  constructor(options: {
    message: string
    code: ApiErrorCode
    status?: number
    isRetryable?: boolean
    retryAfterSeconds?: number
    userMessage?: string
    originalError?: unknown
  }) {
    super(options.message)
    this.code = options.code
    this.status = options.status
    this.isRetryable = options.isRetryable ?? isStatusRetryable(options.status)
    this.retryAfterSeconds = options.retryAfterSeconds
    this.userMessage = options.userMessage ?? defaultUserMessage(options.code)
    this.originalError = options.originalError

    // V8 hata yığını standardı
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError)
    }
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError || (typeof err === 'object' && err !== null && (err as { name?: string }).name === 'ApiError')
}

function isStatusRetryable(status?: number): boolean {
  if (!status) return false
  // 408 Request Timeout, 429 Too Many Requests, 500, 502, 503, 504
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504
}

function defaultUserMessage(code: ApiErrorCode): string {
  switch (code) {
    case 'OFFLINE':
      return 'You appear to be offline. Showing cached data.'
    case 'NETWORK_TIMEOUT':
      return 'The connection timed out. Please try again.'
    case 'NETWORK_ERROR':
      return 'Network connection lost. Please check your internet.'
    case 'RATE_LIMITED':
      return 'Too many requests. Please wait a moment.'
    case 'UNAUTHORIZED':
      return 'Session expired. Please sign in again.'
    case 'FORBIDDEN':
      return 'You do not have permission to perform this action.'
    case 'NOT_FOUND':
      return 'The requested resource was not found.'
    case 'SERVER_ERROR':
      return 'Rosso services are temporarily unavailable. Retrying...'
    case 'VALIDATION_ERROR':
      return 'Invalid request data. Please check and try again.'
    case 'UNKNOWN':
    default:
      return 'An unexpected error occurred. Please try again.'
  }
}

/**
 * Ham hataları (Supabase PostgREST, fetch TypeError, AbortError, vb.)
 * standart bir ApiError örneğine dönüştürür.
 */
export function normalizeError(err: unknown): ApiError {
  if (isApiError(err)) {
    return err
  }

  if (typeof err === 'object' && err !== null) {
    const errorObj = err as Record<string, unknown>
    const msg = String(errorObj.message ?? errorObj.error_description ?? 'Unknown API error')
    const code = String(errorObj.code ?? '')
    const status = typeof errorObj.status === 'number' ? errorObj.status : undefined

    // PostgREST kodları:
    // PGRST116: 0 rows returned for maybeSingle
    // 42501: RLS policy violation
    // 42883: function does not exist
    // 23505: unique violation
    if (code === 'PGRST116') {
      return new ApiError({
        message: msg,
        code: 'NOT_FOUND',
        status: 404,
        isRetryable: false,
        userMessage: 'Record not found.',
        originalError: err,
      })
    }

    if (code === '42501' || status === 403) {
      return new ApiError({
        message: msg,
        code: 'FORBIDDEN',
        status: 403,
        isRetryable: false,
        userMessage: 'Permission denied.',
        originalError: err,
      })
    }

    if (status === 401 || msg.toLowerCase().includes('jwt') || msg.toLowerCase().includes('unauthorized')) {
      return new ApiError({
        message: msg,
        code: 'UNAUTHORIZED',
        status: 401,
        isRetryable: false,
        userMessage: 'Session expired. Please sign in again.',
        originalError: err,
      })
    }

    if (status === 429 || msg.toLowerCase().includes('rate limit')) {
      return new ApiError({
        message: msg,
        code: 'RATE_LIMITED',
        status: 429,
        isRetryable: true,
        userMessage: 'Rate limit reached. Please wait a moment.',
        originalError: err,
      })
    }

    if (status && status >= 500) {
      return new ApiError({
        message: msg,
        code: 'SERVER_ERROR',
        status,
        isRetryable: true,
        userMessage: 'Server is temporarily unavailable.',
        originalError: err,
      })
    }

    // Ağ / Abort hataları
    if (errorObj.name === 'AbortError' || msg.toLowerCase().includes('timeout') || msg.toLowerCase().includes('aborted')) {
      return new ApiError({
        message: msg,
        code: 'NETWORK_TIMEOUT',
        isRetryable: true,
        userMessage: 'The connection timed out. Please try again.',
        originalError: err,
      })
    }

    if (
      msg.toLowerCase().includes('network request failed') ||
      msg.toLowerCase().includes('failed to fetch') ||
      msg.toLowerCase().includes('networkerror')
    ) {
      return new ApiError({
        message: msg,
        code: 'NETWORK_ERROR',
        isRetryable: true,
        userMessage: 'Network connection lost. Please check your internet.',
        originalError: err,
      })
    }
  }

  const rawMsg = err instanceof Error ? err.message : String(err)
  return new ApiError({
    message: rawMsg,
    code: 'UNKNOWN',
    isRetryable: false,
    originalError: err,
  })
}

// ── Interceptor & Retry Tipleri ─────────────────────────────────────────────

export interface RequestMeta {
  endpoint: string
  params?: Record<string, unknown>
  timestamp: number
}

export interface ResponseMeta<T = unknown> {
  endpoint: string
  data: T
  durationMs: number
  cached?: boolean
}

export type RequestInterceptor = (meta: RequestMeta) => Promise<RequestMeta> | RequestMeta
export type ResponseInterceptor = (meta: ResponseMeta) => Promise<ResponseMeta> | ResponseMeta
export type ErrorInterceptor = (err: ApiError, meta?: RequestMeta) => Promise<void> | void

export interface RetryOptions {
  /** Maksimum deneme sayısı (varsayılan: 2; toplam 3 deneme). */
  maxRetries?: number
  /** İlk bekleme süresi ms (varsayılan: 600). */
  initialDelayMs?: number
  /** Maksimum bekleme süresi ms (varsayılan: 4000). */
  maxDelayMs?: number
  /** Üstel çarpan (varsayılan: 2). */
  backoffMultiplier?: number
  /** Jitter uygula (±20% rastlantısallık, varsayılan: true). */
  jitter?: boolean
  /** Özel tekrar deneme koşulu. */
  shouldRetry?: (error: ApiError, attempt: number) => boolean
}

export interface RequestOptions extends RetryOptions {
  /** Çevrimdışı kontrolünü atla (ör. bağlantı testi yaparken). */
  skipOfflineCheck?: boolean
  /** İstek zaman aşımı ms (varsayılan: 12000). */
  timeoutMs?: number
}

// ── Çevrimdışı Sağlayıcı (Offline Provider) ──────────────────────────────────

let offlineChecker: () => boolean = () => false

/**
 * NetInfo veya çevre durumundan gelen offline sinyalini API katmanına bağlar.
 */
export function setOfflineChecker(fn: () => boolean): void {
  offlineChecker = fn
}

export function isDeviceOffline(): boolean {
  return offlineChecker()
}

// ── Üstel Geri Çekilme & Retry Uygulaması ─────────────────────────────────────

function calculateDelay(attempt: number, options: RetryOptions): number {
  const initial = options.initialDelayMs ?? 600
  const max = options.maxDelayMs ?? 4000
  const multiplier = options.backoffMultiplier ?? 2
  const useJitter = options.jitter ?? true

  let delay = Math.min(initial * Math.pow(multiplier, attempt), max)

  if (useJitter) {
    const jitterDelta = delay * 0.2 * (Math.random() * 2 - 1)
    delay = Math.max(0, Math.round(delay + jitterDelta))
  }

  return delay
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2
  let attempt = 0

  while (true) {
    try {
      return await fn(attempt)
    } catch (rawError) {
      const apiError = normalizeError(rawError)

      const customShouldRetry = options.shouldRetry
        ? options.shouldRetry(apiError, attempt)
        : apiError.isRetryable

      const canRetry = customShouldRetry && attempt < maxRetries

      if (!canRetry) {
        throw apiError
      }

      attempt++
      const delayMs = apiError.retryAfterSeconds
        ? Math.min(apiError.retryAfterSeconds * 1000, options.maxDelayMs ?? 4000)
        : calculateDelay(attempt, options)

      await sleep(delayMs)
    }
  }
}

// ── ApiClient Sınıfı ─────────────────────────────────────────────────────────

export class ApiClient {
  private requestInterceptors: RequestInterceptor[] = []
  private responseInterceptors: ResponseInterceptor[] = []
  private errorInterceptors: ErrorInterceptor[] = []

  useRequest(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.push(interceptor)
    return () => {
      this.requestInterceptors = this.requestInterceptors.filter((i) => i !== interceptor)
    }
  }

  useResponse(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.push(interceptor)
    return () => {
      this.responseInterceptors = this.responseInterceptors.filter((i) => i !== interceptor)
    }
  }

  useError(interceptor: ErrorInterceptor): () => void {
    this.errorInterceptors.push(interceptor)
    return () => {
      this.errorInterceptors = this.errorInterceptors.filter((i) => i !== interceptor)
    }
  }

  /**
   * İstek yürütme: Çevrimdışı sınırı kontrolü + Interceptor'lar + Retry + Normalizasyon.
   */
  async execute<T>(
    endpoint: string,
    action: () => Promise<T>,
    options: RequestOptions = {},
  ): Promise<T> {
    if (!options.skipOfflineCheck && isDeviceOffline()) {
      const offlineErr = new ApiError({
        message: 'Device is offline.',
        code: 'OFFLINE',
        isRetryable: false,
        userMessage: 'You are currently offline. Showing cached data.',
      })
      for (const errInterceptor of this.errorInterceptors) {
        try {
          await errInterceptor(offlineErr, { endpoint, timestamp: Date.now() })
        } catch {
          // Interceptor hataları akışı bozmaz
        }
      }
      throw offlineErr
    }

    let meta: RequestMeta = {
      endpoint,
      params: options as Record<string, unknown>,
      timestamp: Date.now(),
    }

    for (const reqInterceptor of this.requestInterceptors) {
      meta = await reqInterceptor(meta)
    }

    const startTime = Date.now()

    try {
      const result = await withRetry(async () => {
        return await action()
      }, options)

      const responseMeta: ResponseMeta<T> = {
        endpoint,
        data: result,
        durationMs: Date.now() - startTime,
      }

      for (const resInterceptor of this.responseInterceptors) {
        await resInterceptor(responseMeta)
      }

      return result
    } catch (rawError) {
      const apiError = normalizeError(rawError)
      for (const errInterceptor of this.errorInterceptors) {
        try {
          await errInterceptor(apiError, meta)
        } catch {
          // Interceptor hatası akışı bozmaz
        }
      }
      throw apiError
    }
  }

  /**
   * Supabase RPC çağrısını güvenli, dayanıklı ve hatası standartlaştırılmış
   * şekilde yürütür.
   */
  async rpc<T>(
    fnName: string,
    params?: Record<string, unknown>,
    options: RequestOptions = {},
  ): Promise<T> {
    return this.execute<T>(
      `rpc:${fnName}`,
      async () => {
        const sb = resolveSupabaseClient()
        const { data, error } = await sb.rpc(fnName, params)
        if (error) throw error
        return data as T
      },
      options,
    )
  }

  /**
   * Supabase PostgREST sorgularını (select/insert/update/delete) güvenli ve
   * otomatik retry ile yürütür.
   */
  async query<T>(
    description: string,
    queryFn: () => Promise<{ data: T | null; error: unknown }>,
    options: RequestOptions = {},
  ): Promise<T> {
    return this.execute<T>(
      `query:${description}`,
      async () => {
        const { data, error } = await queryFn()
        if (error) throw error
        return (data ?? []) as T
      },
      options,
    )
  }
}

/** Varsayılan singleton apiClient */
export const apiClient = new ApiClient()

const WEB_BASE_URL = process.env.EXPO_PUBLIC_APP_URL || 'https://project-rosso.vercel.app'

/**
 * Web backend'e (Next.js Route Handlers) yetkilendirilmiş istek atar.
 */
export async function fetchWeb<T>(path: string, options?: RequestInit): Promise<T> {
  const sb = resolveSupabaseClient()
  const { data } = await sb.auth.getSession()
  const token = data?.session?.access_token
  const url = `${WEB_BASE_URL}${path}`

  const res = await fetch(url, {
    ...options,
    headers: {
      ...options?.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!res.ok) {
    throw new Error(`Web API failed: ${res.status} ${res.statusText}`)
  }

  return res.json() as Promise<T>
}

/**
 * Kullanıcının Spotify hesabını senkronize eder. (Web'deki POST /api/spotify/sync)
 */
export async function syncSpotifyNow(): Promise<void> {
  await fetchWeb('/api/spotify/sync', { method: 'POST' })
}

export interface GeneratePlaylistParams {
  from: string
  to: string
  count: number
  platforms?: ('spotify')[]
  name?: string
  description?: string
  genres?: string[]
  artists?: string[]
  sortBy?: 'plays' | 'duration'
  coverImage?: string
}

export interface GeneratePlaylistResult {
  result?: {
    ok?: boolean
    playlistId?: string
    playlistUrl?: string
    trackCount?: number
    outcomes?: Array<{
      platform: string
      status: string
      playlistId?: string
      trackCount?: number
    }>
  }
  error?: string
}

/**
 * Kullanıcı parametrelerine göre tek seferlik playlist oluşturur ve Spotify'a senkronize eder.
 */
export async function generateManualPlaylist(
  params: GeneratePlaylistParams,
): Promise<GeneratePlaylistResult> {
  return fetchWeb<GeneratePlaylistResult>('/api/playlists/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      platforms: params.platforms ?? ['spotify'],
    }),
  })
}

export interface UpsertPlaylistRuleParams {
  rule_type?: 'top_month' | 'top_year' | 'morning_routine' | 'nostalgia' | 'most_skipped' | 'obsession'
  track_count?: 20 | 50 | 100
  target_platforms?: ('spotify')[]
  enabled?: boolean
  sort_by?: 'plays' | 'duration'
}

/**
 * Otomatik çalma listesi kuralı kaydeder veya günceller.
 */
export async function upsertPlaylistRule(
  params: UpsertPlaylistRuleParams,
): Promise<{ rule: unknown }> {
  return fetchWeb<{ rule: unknown }>('/api/automations/playlist-rule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      rule_type: params.rule_type ?? 'top_month',
      track_count: params.track_count ?? 50,
      target_platforms: params.target_platforms ?? ['spotify'],
      enabled: params.enabled ?? true,
      sort_by: params.sort_by ?? 'plays',
    }),
  })
}

/**
 * Anlar (Mood) çalma listesini kullanıcının Spotify hesabına ekler.
 */
export async function createMoodPlaylist(
  moodKey: string,
): Promise<{ ok?: boolean; result?: { outcomes?: Array<{ trackCount?: number; playlistId?: string }> }; error?: string }> {
  return fetchWeb('/api/mood/create-playlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ moodKey, platforms: ['spotify'] }),
  })
}
