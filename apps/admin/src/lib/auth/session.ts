import 'server-only'
import { SignJWT, jwtVerify } from 'jose'

const ADMIN_TTL_HOURS = 8

function _getSecret(): Uint8Array {
  const s = process.env.ADMIN_SESSION_SECRET?.trim()
  if (!s || s.length < 32) throw new Error('ADMIN_SESSION_SECRET eksik veya çok kısa (min 32 karakter)')
  return new TextEncoder().encode(s)
}

export async function signAdminSession(): Promise<string> {
  return new SignJWT({ sub: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_TTL_HOURS}h`)
    .sign(_getSecret())
}

export async function verifyAdminSession(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, _getSecret())
    return true
  } catch {
    return false
  }
}
