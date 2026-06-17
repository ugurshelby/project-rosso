import 'server-only'
import { createPrivateKey } from 'crypto'
import { SignJWT } from 'jose'

const CACHE_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours
const JWT_EXP_SECONDS = 6 * 30 * 24 * 60 * 60 // ~6 months (Apple max)

interface CachedToken {
  token: string
  expiresAt: number
}

let cache: CachedToken | null = null

/**
 * Returns a signed Apple Music developer token.
 * Stateless — signed on-demand with the .p8 private key via Node crypto.
 * Cached in-memory for 12 hours; re-signed on expiry.
 * The private key NEVER leaves the server.
 */
export async function getAppleDeveloperToken(): Promise<string> {
  const now = Date.now()
  if (cache && cache.expiresAt > now + 60_000) {
    return cache.token
  }

  const teamId = process.env.APPLE_TEAM_ID
  const keyId = process.env.APPLE_KEY_ID
  const privateKey = process.env.APPLE_PRIVATE_KEY

  if (!teamId || !keyId || !privateKey) {
    throw new Error('Apple Music env vars missing: APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY')
  }

  // APPLE_PRIVATE_KEY may use literal \n in env — normalise
  const pemKey = privateKey.replace(/\\n/g, '\n')
  // Use Node.js KeyObject — compatible with jose in Node environments
  const ecKey = createPrivateKey({ key: pemKey, format: 'pem' })

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: keyId })
    .setIssuer(teamId)
    .setIssuedAt()
    .setExpirationTime(`${JWT_EXP_SECONDS}s`)
    .sign(ecKey)

  cache = { token, expiresAt: now + CACHE_TTL_MS }
  return token
}

/** Clears the in-memory cache (useful in tests). */
export function clearTokenCache(): void {
  cache = null
}
