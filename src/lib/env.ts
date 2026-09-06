import { z } from 'zod'

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
})

const serverOnlyEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SPOTIFY_CLIENT_ID: z.string().optional(),
  SPOTIFY_CLIENT_SECRET: z.string().optional(),
  SPOTIFY_REDIRECT_URI: z.string().url().optional(),
  APPLE_TEAM_ID: z.string().optional(),
  APPLE_KEY_ID: z.string().optional(),
  APPLE_PRIVATE_KEY: z.string().optional(),
  YOUTUBE_CLIENT_ID: z.string().optional(),
  YOUTUBE_CLIENT_SECRET: z.string().optional(),
  YOUTUBE_REDIRECT_URI: z.string().url().optional(),
  CRON_SECRET: z.string().optional(),
})

const serverEnvSchema = publicEnvSchema.merge(serverOnlyEnvSchema)

export type PublicEnv = z.infer<typeof publicEnvSchema>
export type ServerEnv = z.infer<typeof serverEnvSchema>

function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  })
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return serverEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: source.SUPABASE_SERVICE_ROLE_KEY,
    SPOTIFY_CLIENT_ID: source.SPOTIFY_CLIENT_ID || undefined,
    SPOTIFY_CLIENT_SECRET: source.SPOTIFY_CLIENT_SECRET || undefined,
    SPOTIFY_REDIRECT_URI: source.SPOTIFY_REDIRECT_URI || undefined,
    APPLE_TEAM_ID: source.APPLE_TEAM_ID || undefined,
    APPLE_KEY_ID: source.APPLE_KEY_ID || undefined,
    APPLE_PRIVATE_KEY: source.APPLE_PRIVATE_KEY || undefined,
    YOUTUBE_CLIENT_ID: source.YOUTUBE_CLIENT_ID || undefined,
    YOUTUBE_CLIENT_SECRET: source.YOUTUBE_CLIENT_SECRET || undefined,
    YOUTUBE_REDIRECT_URI: source.YOUTUBE_REDIRECT_URI || undefined,
    CRON_SECRET: source.CRON_SECRET || undefined,
  })
}

/** Client-safe environment variables (NEXT_PUBLIC_* only). */
export const publicEnv = parsePublicEnv(process.env)
