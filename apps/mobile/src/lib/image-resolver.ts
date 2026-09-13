import { useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { fetchWeb } from './api-client'

const CACHE_KEY = 'rosso_resolved_images'

const memCache = new Map<string, string | null>()
let storageLoaded = false

async function initStorage() {
  if (storageLoaded) return
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      for (const [k, v] of Object.entries(parsed)) {
        memCache.set(k, v as string | null)
      }
    }
  } catch (e) {
    // Ignore
  }
  storageLoaded = true
}

function persistCache() {
  const obj = Object.fromEntries(memCache.entries())
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(obj)).catch(() => {})
}

// ── Batch Queues ──
const trackQueue = new Set<string>()
const artistQueue = new Set<string>()

let trackTimer: NodeJS.Timeout | null = null
let artistTimer: NodeJS.Timeout | null = null

const listeners = new Map<string, Array<(url: string | null) => void>>()

function emit(key: string, url: string | null) {
  memCache.set(key, url)
  persistCache()

  const callbacks = listeners.get(key)
  if (callbacks) {
    callbacks.forEach((cb) => cb(url))
    listeners.delete(key)
  }
}

async function flushTrackQueue() {
  if (trackQueue.size === 0) return
  const ids = Array.from(trackQueue).slice(0, 50)
  ids.forEach((id) => trackQueue.delete(id))

  try {
    const res = await fetchWeb<Record<string, string>>(`/api/images/tracks?ids=${ids.join(',')}`)
    for (const id of ids) {
      emit(`track:${id}`, res[id] ?? null)
    }
  } catch (e) {
    for (const id of ids) {
      emit(`track:${id}`, null)
    }
  }

  if (trackQueue.size > 0) {
    trackTimer = setTimeout(flushTrackQueue, 50)
  }
}

async function flushArtistQueue() {
  if (artistQueue.size === 0) return
  const names = Array.from(artistQueue).slice(0, 10)
  names.forEach((name) => artistQueue.delete(name))

  try {
    for (const name of names) {
      const res = await fetchWeb<{ url: string | null }>(`/api/images/artist?name=${encodeURIComponent(name)}`)
      emit(`artist:${name}`, res.url ?? null)
    }
  } catch (e) {
    for (const name of names) {
      emit(`artist:${name}`, null)
    }
  }

  if (artistQueue.size > 0) {
    artistTimer = setTimeout(flushArtistQueue, 50)
  }
}

export function requestTrackImage(trackId: string, onResolve: (url: string | null) => void) {
  const key = `track:${trackId}`
  if (memCache.has(key)) {
    onResolve(memCache.get(key) ?? null)
    return
  }

  if (!listeners.has(key)) {
    listeners.set(key, [])
  }
  listeners.get(key)!.push(onResolve)

  trackQueue.add(trackId)
  if (!trackTimer) {
    trackTimer = setTimeout(() => {
      trackTimer = null
      void flushTrackQueue()
    }, 50)
  }
}

export function requestArtistImage(artistName: string, onResolve: (url: string | null) => void) {
  const key = `artist:${artistName}`
  if (memCache.has(key)) {
    onResolve(memCache.get(key) ?? null)
    return
  }

  if (!listeners.has(key)) {
    listeners.set(key, [])
  }
  listeners.get(key)!.push(onResolve)

  artistQueue.add(artistName)
  if (!artistTimer) {
    artistTimer = setTimeout(() => {
      artistTimer = null
      void flushArtistQueue()
    }, 50)
  }
}

/**
 * Hook to asynchronously resolve a missing image URL from the web API.
 */
export function useImageResolver(trackId?: string, artistName?: string, isArtistCard?: boolean) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null)
  const [isResolving, setIsResolving] = useState(false)

  useEffect(() => {
    void initStorage()
  }, [])

  useEffect(() => {
    // If it's explicitly an artist card (or we only have artistName and no trackId)
    if (isArtistCard || (!trackId && artistName)) {
      if (!artistName) return
      
      const key = `artist:${artistName}`
      if (memCache.has(key)) {
        setResolvedUrl(memCache.get(key) ?? null)
        setIsResolving(false)
        return
      }

      setIsResolving(true)
      requestArtistImage(artistName, (url) => {
        setResolvedUrl(url)
        setIsResolving(false)
      })
    } else if (trackId) {
      // It's a track
      const key = `track:${trackId}`
      if (memCache.has(key)) {
        setResolvedUrl(memCache.get(key) ?? null)
        setIsResolving(false)
        return
      }

      setIsResolving(true)
      requestTrackImage(trackId, (url) => {
        setResolvedUrl(url)
        setIsResolving(false)
      })
    }
  }, [trackId, artistName, isArtistCard])

  return { resolvedUrl, isResolving }
}
