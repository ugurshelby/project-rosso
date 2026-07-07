import 'server-only'
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const TAG_LENGTH = 16

function getKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY
  if (!raw || raw.length < 32) {
    throw new Error('TOKEN_ENCRYPTION_KEY must be at least 32 chars')
  }
  // Güvenlik guard'ı (Fable 5 #1): 64 karakterlik anahtar Python worker'da
  // `bytes.fromhex` ile yorumlanma eğilimindeydi; TS ise ilk 32 karakteri UTF-8
  // alır → iki taraf FARKLI anahtar türetir, token'lar çözülemez (sessiz 401).
  // Bu tuzağı önlemek için 64-karakter anahtar açıkça reddedilir.
  if (raw.length === 64) {
    throw new Error(
      'TOKEN_ENCRYPTION_KEY tam 64 karakter olmamalı (TS/Python uyumsuzluğu) — ' +
        '32 veya 44 karakterlik (base64) anahtar kullanın.',
    )
  }
  return Buffer.from(raw.slice(0, 32), 'utf8')
}

/**
 * Encrypts plaintext with AES-256-GCM.
 * Returns base64-encoded `iv:tag:ciphertext`.
 */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(IV_LENGTH)
  const key = getKey()
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv.toString('base64'), tag.toString('base64'), encrypted.toString('base64')].join(':')
}

/**
 * Decrypts a value produced by `encrypt`.
 * Throws if tampered or wrong key.
 */
export function decrypt(ciphertext: string): string {
  const parts = ciphertext.split(':')
  if (parts.length !== 3) throw new Error('Invalid ciphertext format')
  const [ivB64, tagB64, dataB64] = parts
  const iv = Buffer.from(ivB64, 'base64')
  const tag = Buffer.from(tagB64, 'base64')
  const data = Buffer.from(dataB64, 'base64')
  // IV/tag uzunluğunu erken doğrula: bozuk/oynanmış girdide OpenSSL seviyesinden
  // gelen anlamsız hata yerine net bir mesaj ver (teşhis kolaylığı).
  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new Error('Invalid ciphertext format')
  }
  const key = getKey()
  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(tag)
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()])
  return decrypted.toString('utf8')
}
