import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@rosso/shared-types'

// Browser (client component) tarafında kullanılır
// NEXT_PUBLIC_ prefix'li key'ler client'a açık
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
