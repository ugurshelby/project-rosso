/**
 * Avatar görsel doğrulaması — saf, test-edilebilir (I/O yok).
 *
 * Güvenlik (Fable 5 denetimi 2026-07-04): tarayıcının bildirdiği MIME tipi
 * sahtelenebilir. Bu yüzden gerçek içerik ilk baytlarından (magic number)
 * doğrulanır. Kabul edilen tip, hem MIME hem magic-byte ile eşleşmelidir.
 */

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024 // 5 MB

/** Kabul edilen görsel tipleri → kanonik dosya uzantısı. */
export const AVATAR_TYPE_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

/** Avatar dosyalarının olası tüm uzantıları (silme temizliği için). */
export const AVATAR_ALL_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'] as const

export type AvatarValidation =
  | { ok: true; ext: string; contentType: string }
  | { ok: false; status: 400 | 413 | 415; error: string }

/**
 * İlk baytlardan gerçek görsel tipini tespit eder (magic number).
 * Tanınmayan/bozuk içerikte null döner.
 */
export function sniffImageType(bytes: Uint8Array): string | null {
  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  // GIF: "GIF87a" veya "GIF89a"
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
  ) {
    return 'image/gif'
  }
  // WebP: "RIFF"...."WEBP" (0-3 = RIFF, 8-11 = WEBP)
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

/**
 * Avatar dosyasını doğrular: boyut + MIME + magic-byte tutarlılığı.
 *
 * @param declaredType tarayıcının bildirdiği MIME (güvenilmez, ek sinyal)
 * @param size         bayt cinsinden boyut
 * @param head         dosyanın ilk baytları (magic number tespiti için, ≥12 bayt önerilir)
 */
export function validateAvatar(
  declaredType: string,
  size: number,
  head: Uint8Array,
): AvatarValidation {
  if (size <= 0) {
    return { ok: false, status: 400, error: 'Dosya boş görünüyor.' }
  }
  if (size > AVATAR_MAX_BYTES) {
    return { ok: false, status: 413, error: 'Dosya 5 MB sınırını aşıyor.' }
  }

  const sniffed = sniffImageType(head)
  if (!sniffed || !(sniffed in AVATAR_TYPE_TO_EXT)) {
    return {
      ok: false,
      status: 415,
      error: 'Yalnızca gerçek JPEG, PNG, WebP veya GIF görselleri yükleyebilirsin.',
    }
  }

  // MIME bildirimi varsa gerçek içerikle çelişmemeli (uzantı sahteciliği önlenir).
  if (declaredType && declaredType !== sniffed) {
    return {
      ok: false,
      status: 415,
      error: 'Dosya türü içeriğiyle uyuşmuyor.',
    }
  }

  return { ok: true, ext: AVATAR_TYPE_TO_EXT[sniffed]!, contentType: sniffed }
}
