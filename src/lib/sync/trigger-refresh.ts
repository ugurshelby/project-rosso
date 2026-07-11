import 'server-only'

/**
 * Anlık tazeleme tetikleyici (FAZ 2) — kullanıcı siteye girince worker'ın
 * korumalı /internal/refresh ucunu çağırır. Worker o kullanıcının recently-played
 * ve/veya playlist verisini HEMEN tazeler; debounce worker tarafında.
 *
 * İlke: FIRE-AND-FORGET. Sayfayı ASLA bloklamaz, hata fırlatmaz. Worker down
 * olsa bile sorun değil — cron'lar sessiz güvenlik ağı olarak veriyi zaten akıtır.
 * Bu yüzden dönüş değeri void; çağıran `await` etmese de olur (etmemeli).
 */

const WORKER_URL = process.env.WORKER_URL ?? process.env.YT_WORKER_URL ?? 'http://localhost:8000'

type RefreshKind = 'recently_played' | 'playlists' | 'both'

function workerSecretHeaders(): Record<string, string> {
  const secret = process.env.WORKER_SHARED_SECRET
  return secret ? { 'X-Worker-Secret': secret } : {}
}

/**
 * Worker'a tek kullanıcı için tazeleme isteği atar. Yanıtı beklemez sayılır:
 * kısa timeout, tüm hatalar yutulur (yalnız dev'de console'a düşer).
 */
export async function triggerUserRefresh(
  userId: string,
  kind: RefreshKind = 'both',
): Promise<void> {
  try {
    await fetch(`${WORKER_URL}/internal/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...workerSecretHeaders(),
      },
      body: JSON.stringify({ user_id: userId, kind }),
      // Anlık tetik sayfayı bloklamasın: kısa timeout. Debounce zaten worker'da.
      signal: AbortSignal.timeout(8_000),
    })
  } catch (err) {
    // Worker down / timeout / ağ — sessiz. Cron güvenlik ağı devrede.
    // Görünürlük için loglanır ama kullanıcıya HİÇBİR etki yok.
    console.error('[trigger-refresh] worker tazeleme tetiklenemedi (cron yedekte):', err)
  }
}
