import 'server-only'
import { createHash } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

/**
 * Görsel kalıcı altyapısı — "lazy cache on view" (2026-07-14).
 * Otorite: docs/plans/active/gorsel-kalici-altyapi-oneri.md
 *
 * İlk görüntülemede Spotify'dan indirilen kapak görselini `catalog-images`
 * bucket'ına yükler ve verilen tabloda `image_url`'i günceller. Fire-and-forget:
 * çağıran `await` etmeden (veya edip sonucu yok sayarak) tetikler, hata olursa
 * yalnızca loglanır — kullanıcının response'unu asla bloklamaz/bozmaz.
 */

const BUCKET = 'catalog-images'

interface CacheParams {
  table: 'tracks' | 'artists' | 'playlists'
  rowId: string
  sourceUrl: string
}

/** Görseli indirir, Storage'a yükler, tabloyu günceller. Hatada sessizce loglar. */
export async function cacheImageInBackground({
  table,
  rowId,
  sourceUrl,
}: CacheParams): Promise<void> {
  try {
    const { supabase, publicUrl } = await downloadAndUpload(table, rowId, sourceUrl)

    const { error: updateErr } = await supabase
      .from(table)
      .update({ image_url: publicUrl })
      .eq('id', rowId)
    if (updateErr) {
      throw new Error(`${table} güncellenemedi: ${updateErr.message}`)
    }
  } catch (err) {
    await systemLog({
      operation: 'catalog_image_cache',
      severity: 'warn',
      relatedId: rowId,
      errorMessage: err instanceof Error ? err.message : String(err),
      metadata: { table, sourceUrl },
    })
  }
}

interface ArtistCacheParams {
  nameNormalized: string
  name: string
  sourceUrl: string
}

/**
 * `artists` tablosunda satır garanti yok (genre pipeline'ı yalnız DNA
 * hesaplanan sanatçılar için satır açar) — bu yüzden ayrı bir upsert-by-name
 * yolu: satır yoksa image_url ile oluşturulur, varsa güncellenir.
 */
export async function cacheArtistImageInBackground({
  nameNormalized,
  name,
  sourceUrl,
}: ArtistCacheParams): Promise<void> {
  try {
    const supabase = await createServiceClient()
    const res = await fetch(sourceUrl)
    if (!res.ok) {
      throw new Error(`Görsel indirilemedi: HTTP ${res.status}`)
    }
    const contentType = res.headers.get('content-type') ?? 'image/jpeg'
    const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg'
    const bytes = new Uint8Array(await res.arrayBuffer())
    // Storage path'i kullanıcı girdisinden (name/nameNormalized) tamamen
    // bağımsız tutmak için hash — path traversal (../, /) riskini kökten kapatır.
    const safeKey = createHash('sha256').update(nameNormalized).digest('hex')
    const storagePath = `artists/${safeKey}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, Buffer.from(bytes), { contentType, upsert: true })
    if (uploadErr) {
      throw new Error(`Storage yükleme hatası: ${uploadErr.message}`)
    }

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(storagePath)

    const { error: upsertErr } = await supabase
      .from('artists')
      .upsert(
        { name, name_normalized: nameNormalized, image_url: pub.publicUrl },
        { onConflict: 'name_normalized', ignoreDuplicates: false },
      )
    if (upsertErr) {
      throw new Error(`artists upsert hatası: ${upsertErr.message}`)
    }
  } catch (err) {
    await systemLog({
      operation: 'catalog_image_cache',
      severity: 'warn',
      relatedId: nameNormalized,
      errorMessage: err instanceof Error ? err.message : String(err),
      metadata: { table: 'artists', sourceUrl },
    })
  }
}

async function downloadAndUpload(table: string, rowId: string, sourceUrl: string) {
  const res = await fetch(sourceUrl)
  if (!res.ok) {
    throw new Error(`Görsel indirilemedi: HTTP ${res.status}`)
  }
  const contentType = res.headers.get('content-type') ?? 'image/jpeg'
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg'
  const bytes = new Uint8Array(await res.arrayBuffer())

  const supabase = await createServiceClient()
  // rowId Postgres UUID PK (route'ta .eq('id', ...) ile doğrulanmış), yine de
  // storage path'i path-traversal karakterlerine karşı savunma derinliği için
  // whitelist ile temizlenir.
  const safeRowId = rowId.replace(/[^a-zA-Z0-9_-]/g, '')
  const storagePath = `${table}/${safeRowId}.${ext}`

  const { error: uploadErr } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, Buffer.from(bytes), { contentType, upsert: true })
  if (uploadErr) {
    throw new Error(`Storage yükleme hatası: ${uploadErr.message}`)
  }

  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(storagePath)
  return { supabase, publicUrl: pub.publicUrl }
}
