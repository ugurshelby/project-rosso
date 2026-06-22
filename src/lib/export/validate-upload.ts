/** Spotify export ZIP upload doğrulaması — saf, test-edilebilir. */

export const MAX_ZIP_BYTES = 500 * 1024 * 1024 // 500MB (bucket policy ile uyumlu)

const ALLOWED_MIME = new Set([
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream', // bazı tarayıcılar .zip'i böyle gönderir
])

export type UploadValidation =
  | { ok: true }
  | { ok: false; status: 415 | 413 | 400; error: string }

/** Dosya tipi/boyutunu doğrula (mantık; I/O yok). */
export function validateUpload(file: {
  name: string
  type: string
  size: number
}): UploadValidation {
  if (!file.name.toLowerCase().endsWith('.zip')) {
    return { ok: false, status: 400, error: 'Yalnızca .zip dosyası yükleyebilirsin.' }
  }
  if (file.type && !ALLOWED_MIME.has(file.type)) {
    return { ok: false, status: 415, error: 'Geçersiz dosya türü — Spotify export ZIP’i yükle.' }
  }
  if (file.size <= 0) {
    return { ok: false, status: 400, error: 'Dosya boş görünüyor.' }
  }
  if (file.size > MAX_ZIP_BYTES) {
    return { ok: false, status: 413, error: 'Dosya 500 MB sınırını aşıyor.' }
  }
  return { ok: true }
}
