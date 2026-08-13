'use server'

import { randomUUID } from 'node:crypto'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { validateAvatar } from '@/lib/profile/image-validate'
import { stripImageMetadata } from '@/lib/social/image-strip'
import {
  onboardingSchema,
  usernameSchema,
  displayNameSchema,
  CONSENT_TYPES,
  type OnboardingInput,
} from '@/lib/social/validation'

const PHOTO_BUCKET = 'profile-photos'
const MAX_PHOTOS = 3

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string }

/**
 * Username benzersizlik kontrolü — SECURITY DEFINER RPC üzerinden.
 * Yalnız boolean döner; kime ait olduğunu sızdırmaz.
 */
export async function checkUsernameAvailable(
  raw: string,
): Promise<ActionResult<{ available: boolean }>> {
  await requireAuth()

  const parsed = usernameSchema.safeParse(raw)
  if (!parsed.success) {
    return { ok: true, data: { available: false } }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('check_username_available', {
    p_username: parsed.data,
  })

  if (error) {
    return { ok: false, error: 'Kullanıcı adı kontrol edilemedi, tekrar dene.' }
  }
  return { ok: true, data: { available: data === true } }
}

/**
 * Tek bir profil fotoğrafını yükler:
 *   1. magic-byte + boyut doğrulaması
 *   2. EXIF/GPS metadata strip (server-side, sharp'sız)
 *   3. private bucket'a UUID path ile yaz: {user_id}/{uuid}.{ext}
 *   4. profile_photos tablosuna kayıt (≤3 guard)
 * `signedUrl` döner (önizleme için).
 */
export async function uploadProfilePhoto(
  formData: FormData,
): Promise<ActionResult<{ id: string; storagePath: string; signedUrl: string }>> {
  const user = await requireAuth()
  const supabase = await createClient()

  const file = formData.get('photo')
  if (!file || typeof file === 'string') {
    return { ok: false, error: 'Dosya bulunamadı.' }
  }

  // ── ≤3 guard (yüklemeden önce) ─────────────────────────────────────────────
  const { count, error: countErr } = await supabase
    .from('profile_photos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
  if (countErr) {
    return { ok: false, error: 'Mevcut fotoğraflar okunamadı.' }
  }
  if ((count ?? 0) >= MAX_PHOTOS) {
    return { ok: false, error: `En fazla ${MAX_PHOTOS} fotoğraf yükleyebilirsin.` }
  }

  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)

  // ── Doğrulama: boyut + gerçek içerik (magic-byte) ──────────────────────────
  const check = validateAvatar(file.type, bytes.byteLength, bytes.subarray(0, 12))
  if (!check.ok) {
    return { ok: false, error: check.error }
  }
  // GIF profil fotoğrafında istenmez (animasyon/steg riski) — yalnız statik.
  if (check.ext === 'gif') {
    return { ok: false, error: 'Profil fotoğrafı JPEG, PNG veya WebP olmalı.' }
  }

  // ── EXIF/GPS strip ─────────────────────────────────────────────────────────
  const stripped = stripImageMetadata(bytes, check.ext as 'jpg' | 'png' | 'webp')
  if (!stripped.ok) {
    return { ok: false, error: stripped.error }
  }

  // ── Yükle: {user_id}/{uuid}.{ext} (ilk segment = sahip → bucket RLS) ────────
  const storagePath = `${user.id}/${randomUUID()}.${stripped.ext}`
  const { error: uploadErr } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(storagePath, Buffer.from(stripped.bytes), {
      contentType: stripped.contentType,
      upsert: false,
    })
  if (uploadErr) {
    return { ok: false, error: 'Fotoğraf yüklenemedi, tekrar dene.' }
  }

  // ── İlk fotoğraf otomatik main ──────────────────────────────────────────────
  const isFirst = (count ?? 0) === 0
  const { data: inserted, error: insErr } = await supabase
    .from('profile_photos')
    .insert({
      user_id: user.id,
      storage_path: storagePath,
      position: count ?? 0,
      is_main: isFirst,
    })
    .select('id')
    .single()

  if (insErr || !inserted) {
    // Tabloya yazılamadıysa yüklenen dosyayı geri al (yetim kalmasın).
    await supabase.storage.from(PHOTO_BUCKET).remove([storagePath])
    return { ok: false, error: 'Fotoğraf kaydedilemedi.' }
  }

  const { data: signed } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(storagePath, 60 * 60)

  return {
    ok: true,
    data: {
      id: inserted.id,
      storagePath,
      signedUrl: signed?.signedUrl ?? '',
    },
  }
}

/** Bir fotoğrafı siler (onboarding sırasında geri alma). */
export async function deleteProfilePhoto(
  photoId: string,
): Promise<ActionResult> {
  const user = await requireAuth()
  const supabase = await createClient()

  const { data: photo, error: readErr } = await supabase
    .from('profile_photos')
    .select('id, storage_path, is_main')
    .eq('id', photoId)
    .eq('user_id', user.id)
    .single()
  if (readErr || !photo) {
    return { ok: false, error: 'Fotoğraf bulunamadı.' }
  }

  await supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path])
  const { error: delErr } = await supabase
    .from('profile_photos')
    .delete()
    .eq('id', photoId)
    .eq('user_id', user.id)
  if (delErr) {
    return { ok: false, error: 'Fotoğraf silinemedi.' }
  }

  // main silindiyse kalan ilk fotoğrafı main yap.
  if (photo.is_main) {
    const { data: next } = await supabase
      .from('profile_photos')
      .select('id')
      .eq('user_id', user.id)
      .order('position', { ascending: true })
      .limit(1)
      .maybeSingle()
    if (next) {
      await supabase
        .from('profile_photos')
        .update({ is_main: true })
        .eq('id', next.id)
        .eq('user_id', user.id)
    }
  }

  return { ok: true, data: undefined }
}

/** Verilen fotoğrafı main yapar (diğerlerini main-değil). */
export async function setMainPhoto(photoId: string): Promise<ActionResult> {
  const user = await requireAuth()
  const supabase = await createClient()

  const { error: clearErr } = await supabase
    .from('profile_photos')
    .update({ is_main: false })
    .eq('user_id', user.id)
  if (clearErr) return { ok: false, error: 'Ana fotoğraf ayarlanamadı.' }

  const { error: setErr } = await supabase
    .from('profile_photos')
    .update({ is_main: true })
    .eq('id', photoId)
    .eq('user_id', user.id)
  if (setErr) return { ok: false, error: 'Ana fotoğraf ayarlanamadı.' }

  return { ok: true, data: undefined }
}

/**
 * Fotoğrafları yeniden sıralar (FAZ GÖRÜNMEYEN-KAHRAMANLAR, 2026-08-13).
 *
 * Efendim: *"fotoğrafın yerini değiştirme drag özelliği, silme, yeni
 * fotoğraf ekleme."* Sıralama için gereken `position` kolonu tabloda
 * ZATEN VARDI (`uploadProfilePhoto` yazıyor, silme sonrası main seçimi
 * onu okuyor) ama hiçbir yüzey onu DEĞİŞTİREMİYORDU — kullanıcı
 * fotoğraflarının sırasını belirleyemiyordu.
 *
 * ⚠ Sıra profilde görünen sıradır: galeri `position ASC` okur.
 * `is_main` AYRI bir kavram olarak korunur (ilk sıra ≠ ana fotoğraf
 * olmak zorunda değil; ana fotoğraf keşfet kartlarında kullanılıyor).
 *
 * Güvenlik: her `update` `user_id` ile sınırlı — başkasının fotoğrafının
 * sırası değiştirilemez. Gelen id listesi kullanıcının kendi
 * fotoğraflarıyla kesiştirilir (uydurma id sessizce düşer).
 */
export async function reorderProfilePhotos(
  orderedIds: string[],
): Promise<ActionResult> {
  const user = await requireAuth()
  const supabase = await createClient()

  if (orderedIds.length === 0) return { ok: true, data: undefined }

  // Yalnız kullanıcının GERÇEKTEN sahip olduğu id'ler işlenir.
  const { data: owned, error: ownErr } = await supabase
    .from('profile_photos')
    .select('id')
    .eq('user_id', user.id)
  if (ownErr) return { ok: false, error: 'Sıra güncellenemedi.' }

  const ownedSet = new Set((owned ?? []).map((p) => p.id))
  const safeIds = orderedIds.filter((id) => ownedSet.has(id))
  if (safeIds.length === 0) return { ok: false, error: 'Sıra güncellenemedi.' }

  for (let i = 0; i < safeIds.length; i++) {
    const { error } = await supabase
      .from('profile_photos')
      .update({ position: i })
      .eq('id', safeIds[i]!)
      .eq('user_id', user.id)
    if (error) return { ok: false, error: 'Sıra güncellenemedi.' }
  }

  return { ok: true, data: undefined }
}

/**
 * Onboarding'i tamamlar (tek işlem):
 *   - social_profiles upsert (gender_pref DAHİL — yalnız server; onboarded_at set)
 *   - user_consents upsert (3 tip)
 * En az 1 fotoğraf zorunlu. music_processing + taste_profile rızası zorunlu.
 */
export async function saveOnboarding(
  input: OnboardingInput,
): Promise<ActionResult<{ username: string }>> {
  const user = await requireAuth()
  const supabase = await createClient()

  const parsed = onboardingSchema.safeParse(input)
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? 'Bilgiler geçersiz.'
    return { ok: false, error: first }
  }
  const d = parsed.data

  // ── Zorunlu rıza kapıları (Modül 4.3) ──────────────────────────────────────
  if (!d.consents.music_processing || !d.consents.taste_profile) {
    return {
      ok: false,
      error: 'Devam etmek için müzik işleme ve zevk profili rızaları gerekli.',
    }
  }

  // ── En az 1 fotoğraf zorunlu ────────────────────────────────────────────────
  const { count: photoCount } = await supabase
    .from('profile_photos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
  if ((photoCount ?? 0) < 1) {
    return { ok: false, error: 'En az bir profil fotoğrafı ekle.' }
  }

  // ── Username son kontrol (yarış durumu için DB unique zaten korur) ──────────
  const { data: available, error: uErr } = await supabase.rpc(
    'check_username_available',
    { p_username: d.username },
  )
  if (uErr) {
    return { ok: false, error: 'Kullanıcı adı doğrulanamadı, tekrar dene.' }
  }
  if (available !== true) {
    return { ok: false, error: 'Bu kullanıcı adı alınmış, başka bir tane seç.' }
  }

  // ── social_profiles upsert ──────────────────────────────────────────────────
  const { error: upErr } = await supabase.from('social_profiles').upsert(
    {
      user_id: user.id,
      username: d.username,
      display_name: d.displayName,
      bio: d.bio ? d.bio : null,
      gender: d.gender,
      gender_pref: d.genderPref,
      birth_date: d.birthDate,
      is_discoverable: d.isDiscoverable,
      onboarded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )
  if (upErr) {
    // unique username çakışması (23505) → dostça mesaj.
    if (upErr.code === '23505') {
      return { ok: false, error: 'Bu kullanıcı adı alınmış, başka bir tane seç.' }
    }
    // adult_only / username_format CHECK ihlali (23514).
    if (upErr.code === '23514') {
      return { ok: false, error: 'Bilgiler kurallara uymuyor (yaş veya kullanıcı adı).' }
    }
    return { ok: false, error: 'Profil kaydedilemedi, tekrar dene.' }
  }

  // ── user_consents upsert (her tip için ayrı satır) ──────────────────────────
  const consentRows = CONSENT_TYPES.map((type) => ({
    user_id: user.id,
    consent_type: type,
    granted: d.consents[type],
    granted_at: new Date().toISOString(),
  }))
  const { error: cErr } = await supabase
    .from('user_consents')
    .upsert(consentRows, { onConflict: 'user_id,consent_type' })
  if (cErr) {
    return { ok: false, error: 'Rıza tercihleri kaydedilemedi.' }
  }

  return { ok: true, data: { username: d.username } }
}

/**
 * Yalnız görünen adı günceller — D-FAZ 1 (2026-08-02), ayarlar hesap kartı.
 *
 * `saveOnboarding` TÜM profili yazar (username, rızalar, fotoğraf zorunluluğu)
 * — tek bir alan için onu çağırmak yanlış olurdu. Bu action `display_name`
 * dışında hiçbir alana dokunmaz.
 *
 * Kayıt yoksa güncelleme sessizce 0 satır etkiler; bu durumda hata döner —
 * onboarding'i bitirmemiş bir kullanıcının ayarlar kartından ad değiştirmesi
 * beklenen akış değil.
 */
export async function updateDisplayName(
  raw: string,
): Promise<ActionResult<{ displayName: string }>> {
  const user = await requireAuth()

  const parsed = displayNameSchema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ad geçersiz.' }
  }
  const displayName = parsed.data

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('social_profiles')
    .update({ display_name: displayName, updated_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .select('user_id')

  if (error) return { ok: false, error: 'Ad kaydedilemedi, tekrar dene.' }
  if (!data || data.length === 0) {
    return { ok: false, error: 'Profilin henüz oluşturulmamış.' }
  }

  return { ok: true, data: { displayName } }
}

/**
 * Kullanıcı onboarding'i tamamlamış mı? (social_profiles.onboarded_at dolu mu)
 * Server Component'lerde yönlendirme kararı için.
 */
export async function hasOnboarded(userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('social_profiles')
    .select('onboarded_at')
    .eq('user_id', userId)
    .maybeSingle()
  return Boolean(data?.onboarded_at)
}
