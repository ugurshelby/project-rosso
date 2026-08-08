// Route parametre doğrulama yardımcıları (FAZ PROFİL P4 — URL güvenliği).
// Dinamik route parametreleri DB'ye/RPC'ye gitmeden en erken noktada doğrulanır:
// geçersiz/aşırı uzun/tuhaf karakterli girdi reddedilir (URL-hack savunması).
// RLS + parametrize sorgu zaten kök koruma; bu ek savunma katmanı + gürültü azaltır.

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Username kuralı: harf/rakam/alt-çizgi, 3-30. (social_profiles.username CITEXT.)
const USERNAME_RE = /^[a-z0-9_]{3,30}$/

/** UUID biçimi doğru mu? */
export function isUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

/** Username biçimi geçerli mi? (küçük harfe normalize edilmiş halde test edilir) */
export function isValidUsername(value: string | null | undefined): value is string {
  return typeof value === 'string' && USERNAME_RE.test(value.trim().toLowerCase())
}
