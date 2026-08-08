import type { NextRequest } from 'next/server'
import { applyAuthRateLimit } from './auth-rate-limit'
import { updateSession } from '@/lib/supabase/middleware'

/**
 * Middleware pipeline — teknik-mimari-referansi.md §10 sırası:
 * 1. Rate limit (auth uçları)
 * 2. Oturum doğrulama (Supabase SSR)
 */
export async function runMiddlewarePipeline(request: NextRequest) {
  const rateLimited = applyAuthRateLimit(request)
  if (rateLimited) return rateLimited
  return updateSession(request)
}
