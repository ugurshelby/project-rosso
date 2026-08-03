import 'server-only'

/**
 * Rosetta beta erişim kilidi.
 *
 * ⚠ KAYNAK-FARKINDALIKLI OLMALI (öğrenilen ders): kilit "hangi sayfadayım"a
 * değil, "KİMİN verisine dokunuyorum"a bakar. Aynı sınıf hata üç turda üç kez
 * yapıldı ve üçünü de Efendim yakaladı.
 *
 * Bu yüzden `canUseRosetta` tek doğruluk kaynağıdır ve HEM sayfa HEM her API
 * rotası aynı fonksiyonu çağırır. Sayfayı kilitleyip API'yi açık bırakmak,
 * kilidi hiç koymamakla aynıdır.
 *
 * Allowlist e-posta üzerinden: beta yalnız Efendim'in hesabında açık.
 * Genel açılışta bu dosya tek yerden gevşetilir.
 */

const ROSETTA_BETA_EMAILS = new Set(['holocraftai@gmail.com'])

/**
 * Bu kullanıcı Rosetta'yı kullanabilir mi?
 *
 * @param email Oturum kullanıcısının e-postası (`user.email`)
 */
export function canUseRosetta(email: string | null | undefined): boolean {
  if (!email) return false
  return ROSETTA_BETA_EMAILS.has(email.toLowerCase())
}

/**
 * API rotaları için: erişim yoksa 404 döner.
 *
 * ⚠ 403 DEĞİL 404: beta özelliğin varlığını sızdırmamak için. 403 "burada bir
 * şey var ama giremezsin" der; 404 hiçbir şey söylemez.
 */
export function rosettaForbidden(): Response {
  return new Response(JSON.stringify({ error: 'not_found' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })
}
