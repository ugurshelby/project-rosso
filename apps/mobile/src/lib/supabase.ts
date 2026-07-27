import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

/**
 * Mobil Supabase istemcisi.
 *
 * design.md güvenlik önceliği: session token'ları AsyncStorage (düz metin)
 * yerine expo-secure-store'da (cihaz keychain/keystore) saklanır.
 *
 * Aynı backend (karar-8): web ile TEK veri kaynağı — anon key + RLS/SECURITY
 * DEFINER RPC'ler zaten koruyor, mobil için ayrı backend yazılmaz.
 *
 * Env: EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY
 * (web'in NEXT_PUBLIC_* değerleriyle AYNI proje).
 */

const extra = Constants.expoConfig?.extra ?? {}
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? (extra.supabaseUrl as string | undefined) ?? ''
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  (extra.supabaseAnonKey as string | undefined) ??
  ''

/**
 * ⚠ AÇILIŞTA ÇÖKME KÖK NEDENİ (2026-07-27): EAS build'i `.env`'i DAHİL ETMEZ
 * (git-ignore + EAS sunucusuna gitmez). Env EAS'a tanımlı değilse SUPABASE_URL=''
 * olur; `createClient('','')` import anında `supabaseUrl is required` fırlatır →
 * App bu modülü import ederken çöker → "girince atıyor" (beyaz ekran/kapanma).
 *
 * Bu guard sessiz kütüphane hatasını TEŞHİS EDİLEBİLİR mesaja çevirir: bir daha
 * env eksik olursa loglarda tam olarak bu satır görünür, gizemli değil.
 * (Asıl çözüm: env'i EAS build'e bağlamak — bkz. apps/mobile/EAS-ENV.md.)
 */
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Rosso mobil yapılandırma hatası: EXPO_PUBLIC_SUPABASE_URL / ' +
      'EXPO_PUBLIC_SUPABASE_ANON_KEY build sırasında tanımlı değil. ' +
      'EAS build ortamına env eklenmeli (apps/mobile/EAS-ENV.md).',
  )
}

/** SecureStore, 2KB üstü değerde uyarır; Supabase session ~1-2KB — güvenli aralık. */
const SecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: SecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    // Mobilde OAuth deep-link ile döner; URL'de session algılama gerekmez.
    detectSessionInUrl: false,
  },
})
