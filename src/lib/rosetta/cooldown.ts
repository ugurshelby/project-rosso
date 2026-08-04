import 'server-only'

import { createServiceClient } from '@/lib/supabase/server'

/**
 * DB tabanlı API cooldown — TypeScript tarafı.
 *
 * ⚠ Python worker'da bu KORUMA VARDI (`worker/app/services/cooldown.py`),
 * TypeScript tarafı yoktu. Rosetta Last.fm'e istek atan ilk TS kodu olduğu
 * için burada kapatılıyor. Aynı sözleşme, aynı RPC'ler.
 *
 * Felsefe (Python modülünden birebir): 429 yiyince `blocked_until` damgası
 * vurulur ve ÇIKILIR. **SLEEP YOK** — bir sonraki tur `isBlocked()` ile kapıyı
 * kontrol eder. Bekleyerek "bir daha deneyeyim" demek cezayı uzatır.
 *
 * ⚠ İki RPC de yalnız `service_role`'a açık (ölçüldü) — `authenticated` YOK.
 * Bu yüzden `createServiceClient()` kullanılır. Normal istemciyle çağrılırsa
 * `permission denied` alınır.
 */

/** Retry-After ne derse desin üst sınır — Python tarafıyla aynı (6 saat). */
const MAX_COOLDOWN_MS = 6 * 60 * 60 * 1000

/**
 * Sağlayıcı bloklu mu? Bloklu ise bitiş zamanını (ISO) döndürür, değilse null.
 *
 * ⚠ RPC hata verirse **bloklu değil** varsayılır (Python tarafıyla aynı
 * karar). Aksi hâlde cooldown tablosundaki geçici bir arıza tüm öneri akışını
 * kalıcı olarak kapatırdı. Risk kabul edilebilir: gerçekten bloklu isek bir
 * sonraki 429 damgayı yeniden vurur.
 */
export async function isBlocked(provider: string): Promise<string | null> {
  try {
    const supabase = await createServiceClient()
    const { data, error } = await supabase.rpc('cooldown_get', { p_provider: provider })
    if (error || !data) return null

    const rows = data as unknown as { blocked_until: string | null }[]
    const until = rows[0]?.blocked_until
    if (!until) return null

    return new Date(until).getTime() > Date.now() ? until : null
  } catch {
    return null
  }
}

/**
 * Cooldown damgası vurur. `ms` üst sınırla kırpılır.
 *
 * ⚠ `ms` sıfır ya da negatifse üst sınır uygulanır — sıfır cooldown devre
 * kesiciyi öldürür (project rules §4.2: "Retry-After okunamazsa 1 saat varsay").
 */
export async function setCooldown(
  provider: string,
  ms: number,
  reason: string,
): Promise<void> {
  const safe = ms > 0 ? Math.min(ms, MAX_COOLDOWN_MS) : MAX_COOLDOWN_MS
  const until = new Date(Date.now() + safe).toISOString()
  try {
    const supabase = await createServiceClient()
    await supabase.rpc('cooldown_set', {
      p_provider: provider,
      p_blocked_until: until,
      p_reason: reason,
    })
  } catch {
    // Damga vurulamadıysa sessiz kal: çağıran zaten hata fırlatacak ve tur
    // duracak. Burada throw etmek asıl hatayı (429) gizlerdi.
  }
}
