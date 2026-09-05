/**
 * Bağlantı durumu — tek kaynak (FAZ 9).
 *
 * 🔴 NEDEN HOOK: Durum eskiden yalnız `OfflineBanner` içindeydi; ekranlar
 *    çevrimdışı olup olmadığını BİLEMİYORDU. Efendim'in 9.5 kararı
 *    (*"sayfada bir tane bile online bağlı özellik varsa connection lost
 *    paneli çıkar"*) ekranların bunu sorabilmesini gerektiriyor.
 *
 * ⚠ `isInternetReachable` ayrı bir sinyal: cihaz Wi-Fi'ye BAĞLI olabilir
 *   ama internet çıkışı olmayabilir (otel portalı, kotası bitmiş hat).
 *   Yalnız `isConnected`'e bakmak bu durumu "çevrimiçi" sanardı.
 */

import { useEffect, useState } from 'react'
import NetInfo from '@react-native-community/netinfo'
// ⚠ Karar mantığı BURADA DEĞİL: bu dosya RN çekiyor, Node testi parse
//   edemiyor (§14). Saf mantık `lib/offline-policy.ts`'te ve test edilir.
import { isOffline } from '@/lib/offline-policy'
import { setOfflineChecker } from '@/lib/api-client'

let globalOffline = false
setOfflineChecker(() => globalOffline)

void NetInfo.fetch().then((state) => {
  globalOffline = isOffline(state.isConnected, state.isInternetReachable)
})

NetInfo.addEventListener((state) => {
  globalOffline = isOffline(state.isConnected, state.isInternetReachable)
})

/**
 * Çevrimdışı mı?
 *
 * @example
 * const offline = useOnlineStatus()
 * if (offline) return <ConnectionLost what="Keşif önerileri" />
 */
export function useOnlineStatus(): boolean {
  const [offline, setOffline] = useState(globalOffline)

  useEffect(() => {
    let alive = true

    void NetInfo.fetch().then((state) => {
      const off = isOffline(state.isConnected, state.isInternetReachable)
      globalOffline = off
      if (alive) setOffline(off)
    })

    const sub = NetInfo.addEventListener((state) => {
      const off = isOffline(state.isConnected, state.isInternetReachable)
      globalOffline = off
      if (alive) setOffline(off)
    })

    return () => {
      alive = false
      sub()
    }
  }, [])

  return offline
}

