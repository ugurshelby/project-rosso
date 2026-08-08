import AsyncStorage from '@react-native-async-storage/async-storage'
import { QueryClient } from '@tanstack/react-query'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import {
  QUERY_PERSIST_KEY,
  QUERY_PERSIST_MAX_AGE_MS,
  QUERY_PERSIST_THROTTLE_MS,
  shouldPersistQueryKey,
  shouldPersistQueryState,
} from './query-persist-policy'
import { cacheFor } from './cache-policy'

/**
 * ⚠ Varsayılanlar TABANDır — her sorgu kendi katmanını `cacheFor(tier)` ile
 *   verir (`lib/cache-policy.ts`). Elle `staleTime` yazımı YASAK (M4).
 *
 * Varsayılan `gcTime` en uzun ömre eşit: kısa olsaydı 30 günlük recap
 * önbelleği erken silinir, çevrimdışı kullanıcı boş ekran görürdü.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: QUERY_PERSIST_MAX_AGE_MS,
      staleTime: cacheFor('daily').staleTime,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      /** Offline'da cache'ten göster; ağ yoksa çökme yerine son veri. */
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: 0,
    },
  },
})

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: QUERY_PERSIST_KEY,
  throttleTime: QUERY_PERSIST_THROTTLE_MS,
})

/** Çıkış / hesap değişiminde — önceki kullanıcı verisi cihazda kalmasın. */
export async function clearPersistedQueryCache(): Promise<void> {
  queryClient.clear()
  await asyncStoragePersister.removeClient()
}

export const queryPersistOptions = {
  persister: asyncStoragePersister,
  maxAge: QUERY_PERSIST_MAX_AGE_MS,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: {
      state: { status: string }
      queryKey: readonly unknown[]
    }) =>
      shouldPersistQueryState(query.state.status as 'pending' | 'error' | 'success') &&
      shouldPersistQueryKey(query.queryKey),
  },
}
