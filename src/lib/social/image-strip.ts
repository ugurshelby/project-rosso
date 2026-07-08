/**
 * Fotoğraf metadata (EXIF / GPS) temizleyici — saf, bağımlılıksız (I/O yok).
 *
 * Güvenlik (spec §4, Modül 4.6): kullanıcı fotoğrafları GPS konumu, cihaz
 * kimliği, çekim zamanı gibi hassas EXIF verisi taşıyabilir. Bu veriyi başka
 * kullanıcılara sızdırmamak için, dosyayı depolamadan ÖNCE metadata segmentleri
 * ayıklanır.
 *
 * Bu modül `sharp` gibi bir native re-encode bağımlılığı GEREKTİRMEZ:
 * - JPEG: EXIF/GPS'i taşıyan APP1 (ve diğer APPn + COM) segmentleri atılır.
 * - PNG: kritik olmayan (ancillary) metadata chunk'ları (eXIf, tEXt, iTXt,
 *   zTXt, tIME) atılır.
 * - WebP: EXIF/XMP chunk'ları atılır (VP8X flag'leri temizlenir).
 *
 * Not: Bu piksel verisini yeniden kodlamaz; yalnız metadata bloklarını çıkarır.
 * Steganografik saldırıya karşı tam koruma için (launch öncesi) `sharp` ile
 * gerçek re-encode önerilir — bu modül o gelene dek güvenli varsayılan.
 */

export type StripResult =
  | { ok: true; bytes: Uint8Array; contentType: string; ext: 'jpg' | 'png' | 'webp' }
  | { ok: false; error: string }

const JPEG_SOI = 0xffd8
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** JPEG'ten EXIF/GPS taşıyan APPn (0xE0-0xEF) ve COM (0xFE) segmentlerini atar. */
function stripJpeg(src: Uint8Array): Uint8Array | null {
  if (src.length < 4 || ((src[0]! << 8) | src[1]!) !== JPEG_SOI) return null

  const out: number[] = [0xff, 0xd8] // SOI
  let i = 2

  while (i < src.length) {
    // Marker: 0xFF XX
    if (src[i] !== 0xff) return null // bozuk akış
    // Padding FF'leri atla
    let marker = src[i + 1]!
    let m = i + 1
    while (marker === 0xff && m + 1 < src.length) {
      m++
      marker = src[m]!
    }

    // SOS (0xDA): buradan sonrası sıkıştırılmış görüntü verisi — aynen kopyala.
    if (marker === 0xda) {
      for (let k = i; k < src.length; k++) out.push(src[k]!)
      break
    }

    // Standalone marker'lar (uzunluk yok): RSTn, TEM — beklenmez ama güvenli geç.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i = m + 1
      continue
    }

    const lenHi = src[m + 1]
    const lenLo = src[m + 2]
    if (lenHi === undefined || lenLo === undefined) return null
    const segLen = (lenHi << 8) | lenLo // uzunluk kendini içerir (2 bayt dahil)
    const segStart = m + 1
    const segEnd = segStart + segLen
    if (segEnd > src.length) return null

    // APPn (0xE0-0xEF) ve COM (0xFE) → metadata, ATLA.
    const isAppOrCom = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe
    if (!isAppOrCom) {
      // Segmenti aynen kopyala (marker dahil).
      out.push(0xff, marker)
      for (let k = segStart; k < segEnd; k++) out.push(src[k]!)
    }
    i = segEnd
  }

  return Uint8Array.from(out)
}

/** PNG'den kritik olmayan metadata chunk'larını (eXIf/tEXt/iTXt/zTXt/tIME) atar. */
function stripPng(src: Uint8Array): Uint8Array | null {
  if (src.length < 8) return null
  for (let k = 0; k < 8; k++) if (src[k] !== PNG_SIG[k]) return null

  const DROP = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'])
  const out: number[] = [...PNG_SIG]
  let i = 8

  while (i + 8 <= src.length) {
    const len =
      (src[i]! << 24) | (src[i + 1]! << 16) | (src[i + 2]! << 8) | src[i + 3]!
    const type = String.fromCharCode(
      src[i + 4]!, src[i + 5]!, src[i + 6]!, src[i + 7]!,
    )
    const chunkEnd = i + 12 + len // len + type(4) + data + crc(4)
    if (len < 0 || chunkEnd > src.length) return null

    if (!DROP.has(type)) {
      for (let k = i; k < chunkEnd; k++) out.push(src[k]!)
    }

    i = chunkEnd
    if (type === 'IEND') break
  }

  return Uint8Array.from(out)
}

/** WebP'den EXIF/XMP chunk'larını atar (RIFF container). */
function stripWebp(src: Uint8Array): Uint8Array | null {
  if (src.length < 12) return null
  const riff = String.fromCharCode(src[0]!, src[1]!, src[2]!, src[3]!)
  const webp = String.fromCharCode(src[8]!, src[9]!, src[10]!, src[11]!)
  if (riff !== 'RIFF' || webp !== 'WEBP') return null

  const header = Array.from(src.slice(0, 12))
  const body: number[] = []
  let i = 12

  while (i + 8 <= src.length) {
    const fourcc = String.fromCharCode(src[i]!, src[i + 1]!, src[i + 2]!, src[i + 3]!)
    const size =
      src[i + 4]! | (src[i + 5]! << 8) | (src[i + 6]! << 16) | (src[i + 7]! << 24)
    const padded = size + (size % 2) // chunk'lar çift-hizalı
    const dataStart = i + 8
    const chunkEnd = dataStart + padded
    if (size < 0 || chunkEnd > src.length) break

    const isMeta = fourcc === 'EXIF' || fourcc === 'XMP '
    if (!isMeta) {
      for (let k = i; k < chunkEnd; k++) body.push(src[k]!)
    }
    i = chunkEnd
  }

  // VP8X chunk'ında EXIF/XMP flag bitlerini temizle (offset: dataStart+0).
  // Basitlik için body içindeki ilk VP8X'i bul ve flag baytını maskele.
  for (let k = 0; k + 8 < body.length; k++) {
    if (
      body[k] === 0x56 && body[k + 1] === 0x50 && // 'VP'
      body[k + 2] === 0x38 && body[k + 3] === 0x58 // '8X'
    ) {
      // flags baytı chunk data'sının ilk baytı (k+8). EXIF(bit3)+XMP(bit2) sıfırla.
      body[k + 8] = body[k + 8]! & ~0b00001100
      break
    }
  }

  const merged = [...header, ...body]
  // RIFF boyutunu güncelle (dosya - 8).
  const newSize = merged.length - 8
  merged[4] = newSize & 0xff
  merged[5] = (newSize >> 8) & 0xff
  merged[6] = (newSize >> 16) & 0xff
  merged[7] = (newSize >> 24) & 0xff

  return Uint8Array.from(merged)
}

/**
 * Doğrulanmış görselden metadata'yı ayıklar. Format `ext` ile verilir
 * (çağıran taraf magic-byte doğrulamasını `validateAvatar` ile yapmış olmalı).
 */
export function stripImageMetadata(
  bytes: Uint8Array,
  ext: 'jpg' | 'png' | 'webp',
): StripResult {
  let cleaned: Uint8Array | null
  let contentType: string

  switch (ext) {
    case 'jpg':
      cleaned = stripJpeg(bytes)
      contentType = 'image/jpeg'
      break
    case 'png':
      cleaned = stripPng(bytes)
      contentType = 'image/png'
      break
    case 'webp':
      cleaned = stripWebp(bytes)
      contentType = 'image/webp'
      break
  }

  if (!cleaned) {
    return { ok: false, error: 'Görsel işlenemedi — dosya bozuk olabilir.' }
  }
  return { ok: true, bytes: cleaned, contentType, ext }
}
